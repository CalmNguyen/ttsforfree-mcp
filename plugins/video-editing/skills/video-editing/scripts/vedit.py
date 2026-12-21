#!/usr/bin/env python3
"""vedit.py - small ffmpeg helpers for the video-editing skill (Python 3.8+ stdlib, ffmpeg + ffprobe on PATH).

  probe     VIDEO                                   duration, size, fps, audio yes/no (JSON)
  scenes    VIDEO [--threshold 0.3] [--min-len 2]   scene list -> scenes.json + one still per scene + sheet.jpg
  silences  MEDIA [--noise -35] [--min 0.6]         silent ranges (JSON)
  cut       VIDEO --out OUT [--noise -35] [--min 0.6] [--pad 0.15]
                                                    jump-cut long pauses out of a talking video
  check-srt SRT                                     flags cues too short for their text (needs >= chars/15 s)
  narrate   VIDEO --beats beats.json --out OUT [--max-speed 1.6] [--gap 0.25] [--burn]
                                                    narration drives the edit: each beat's video is sped up / held
                                                    to fit its voice clip; writes OUT, OUT.srt and OUT.voice.m4a
  mux       --video V --audio A --out OUT [--keep-original 0.2]
  burn      --video V --srt S --out OUT             burn captions (size follows the frame)

beats.json for `narrate` (one beat = one scene = one voice clip, in order):
  [{"start": 0, "end": 6.2, "text": "Open the API page.", "audio": "beat01.mp3 or https://..."}, ...]
"""
import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

FONT = "Inter"


def run(cmd, capture=False):
    if capture:
        return subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    subprocess.run(cmd, check=True)


def ffmpeg(*args):
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args])


def probe(path):
    out = run(["ffprobe", "-v", "error", "-show_entries",
               "format=duration:stream=codec_type,width,height,r_frame_rate",
               "-of", "json", path], capture=True).stdout
    data = json.loads(out)
    info = {"duration": float(data["format"]["duration"]), "has_audio": False}
    for s in data.get("streams", []):
        if s["codec_type"] == "video" and "width" not in info:
            num, den = s.get("r_frame_rate", "30/1").split("/")
            info.update(width=s["width"], height=s["height"],
                        fps=round(float(num) / float(den or 1), 3))
        if s["codec_type"] == "audio":
            info["has_audio"] = True
    return info


def duration(path):
    return probe(path)["duration"]


def fetch(src, folder, name):
    if re.match(r"^https?://", src):
        dst = os.path.join(folder, name)
        req = urllib.request.Request(src, headers={"User-Agent": "vedit/1.0 (ttsforfree video-editing skill)"})
        with urllib.request.urlopen(req, timeout=60) as r, open(dst, "wb") as f:
            shutil.copyfileobj(r, f)
        return dst
    return src


# ---------- scenes ----------

def cmd_scenes(a):
    info = probe(a.video)
    res = subprocess.run(["ffmpeg", "-hide_banner", "-i", a.video, "-filter:v",
                          f"select='gt(scene,{a.threshold})',showinfo", "-an", "-f", "null", "-"],
                         stderr=subprocess.PIPE, text=True)
    cuts = [float(m) for m in re.findall(r"pts_time:([0-9.]+)", res.stderr)]
    bounds = [0.0]
    for c in cuts:
        if c - bounds[-1] >= a.min_len and info["duration"] - c >= a.min_len:
            bounds.append(c)
    bounds.append(info["duration"])
    scenes = [{"i": i + 1, "start": round(bounds[i], 2), "end": round(bounds[i + 1], 2)} for i in range(len(bounds) - 1)]
    folder = a.out_dir or os.path.splitext(a.video)[0] + "_scenes"
    os.makedirs(folder, exist_ok=True)
    for s in scenes:
        t = s["start"] + (s["end"] - s["start"]) * 0.6
        s["still"] = os.path.join(folder, f"scene_{s['i']:03d}.jpg")
        ffmpeg("-ss", f"{t:.2f}", "-i", a.video, "-frames:v", "1", "-vf", "scale=640:-2", s["still"])
    cols = 4 if len(scenes) > 4 else len(scenes)
    rows = math.ceil(len(scenes) / cols)
    ffmpeg("-framerate", "1", "-start_number", "1", "-i", os.path.join(folder, "scene_%03d.jpg"),
           "-vf", f"scale=480:-2,tile={cols}x{rows}:padding=6:color=white", "-frames:v", "1",
           os.path.join(folder, "sheet.jpg"))
    with open(os.path.join(folder, "scenes.json"), "w") as f:
        json.dump(scenes, f, indent=1)
    print(json.dumps({"video": info, "scenes": scenes, "sheet": os.path.join(folder, "sheet.jpg")}, indent=1))


# ---------- silences / cut ----------

def find_silences(path, noise, min_len):
    res = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af",
                          f"silencedetect=n={noise}dB:d={min_len}", "-f", "null", "-"],
                         stderr=subprocess.PIPE, text=True)
    starts = [float(x) for x in re.findall(r"silence_start: (-?[0-9.]+)", res.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", res.stderr)]
    total = duration(path)
    out = []
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else total
        out.append({"start": round(max(0, s), 2), "end": round(e, 2), "len": round(e - max(0, s), 2)})
    return out


def cmd_silences(a):
    print(json.dumps(find_silences(a.media, a.noise, a.min), indent=1))


def cmd_cut(a):
    info = probe(a.video)
    if not info["has_audio"]:
        sys.exit("cut: the video has no audio track; nothing to detect pauses in")
    sil = find_silences(a.video, a.noise, a.min)
    keep, t = [], 0.0
    for s in sil:
        a_end = s["start"] + a.pad
        if a_end > t:
            keep.append((t, a_end))
        t = max(t, s["end"] - a.pad)
    if info["duration"] > t:
        keep.append((t, info["duration"]))
    keep = [(round(x, 3), round(y, 3)) for x, y in keep if y - x > 0.05]
    expr = "+".join(f"between(t,{x},{y})" for x, y in keep)
    ffmpeg("-i", a.video, "-vf", f"select='{expr}',setpts=N/FRAME_RATE/TB",
           "-af", f"aselect='{expr}',asetpts=N/SR/TB", "-c:v", "libx264", "-crf", "20",
           "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", a.out)
    removed = info["duration"] - sum(y - x for x, y in keep)
    print(json.dumps({"out": a.out, "kept": keep, "removed_sec": round(removed, 2),
                      "new_duration": round(duration(a.out), 2)}, indent=1))


# ---------- captions ----------

def ts(t):
    t = max(0.0, t)
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}"


def parse_ts(s):
    h, m, rest = s.strip().replace(".", ",").split(":")
    sec, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000


def chunk_text(text, max_chars):
    """Split into balanced caption chunks (no 1-word orphans). Text without spaces is split by characters."""
    words = text.split()
    if len(words) <= 1:
        return [text[i:i + max_chars] for i in range(0, len(text), max_chars)] or [text]
    n = max(1, math.ceil(len(text) / max_chars))
    target = len(text) / n
    chunks, cur = [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if cur and len(cand) > target * 1.15 and len(chunks) < n - 1:
            chunks.append(cur)
            cur = w
        else:
            cur = cand
    chunks.append(cur)
    if len(chunks) > 1 and len(chunks[-1].split()) == 1:
        chunks[-2] += " " + chunks.pop()
    return chunks


def write_srt(entries, path):
    with open(path, "w", encoding="utf-8") as f:
        for i, (s, e, text) in enumerate(entries, 1):
            f.write(f"{i}\n{ts(s)} --> {ts(e)}\n{text}\n\n")


def burn(video, srt, out, width, height):
    vertical = height > width
    size = round(height * (0.034 if vertical else 0.042))
    margin = round(height * (0.2 if vertical else 0.06))
    # libass works in a 384x288 script space unless PlayRes is set; scale the numbers to it
    fs = round(size * 288 / height)
    mv = round(margin * 288 / height)
    style = (f"FontName={FONT},Bold=1,FontSize={fs},PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,"
             f"BackColour=&H66000000,BorderStyle=3,Outline=1,Shadow=0,Alignment=2,MarginV={mv}")
    esc = srt.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
    ffmpeg("-i", video, "-vf", f"subtitles='{esc}':force_style='{style}'", "-c:v", "libx264", "-crf", "20",
           "-preset", "veryfast", "-c:a", "copy", out)


def cmd_burn(a):
    info = probe(a.video)
    burn(a.video, a.srt, a.out, info["width"], info["height"])
    print(a.out)


def cmd_check_srt(a):
    text = open(a.srt, encoding="utf-8-sig").read()
    bad = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = block.strip().splitlines()
        if len(lines) < 3 or "-->" not in lines[1]:
            continue
        s, e = [parse_ts(x) for x in lines[1].split("-->")]
        body = " ".join(lines[2:])
        need = len(body) / 15
        if e - s < need:
            bad.append({"cue": lines[0], "has_sec": round(e - s, 2), "needs_sec": round(need, 2), "text": body})
    print(json.dumps({"too_short": bad, "ok": not bad}, indent=1, ensure_ascii=False))


# ---------- narrate ----------

def cmd_narrate(a):
    info = probe(a.video)
    beats = json.load(open(a.beats, encoding="utf-8"))
    work = tempfile.mkdtemp(prefix="vedit_")
    fps = info["fps"] or 30
    vparts, aparts, captions, plan = [], [], [], []
    t_out = 0.0
    max_chars = 28 if info["height"] > info["width"] else 42
    for i, b in enumerate(beats):
        src = fetch(b["audio"], work, f"src_{i:03d}.mp3")
        clip = os.path.join(work, f"voice_{i:03d}.wav")
        # trim leading/trailing silence of the TTS clip
        trim = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,"
                "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse")
        ffmpeg("-i", src, "-af", trim, "-ar", "48000", "-ac", "2", clip)
        vlen = duration(clip)
        gap = a.gap if i < len(beats) - 1 else a.tail
        target = vlen + gap
        start, end = float(b["start"]), float(b["end"])
        length = end - start
        speed = length / target
        hold = 0.0
        if speed > a.max_speed:      # too much footage: keep the END of the scene (where the result shows)
            start = end - target * a.max_speed
            speed = a.max_speed
        elif speed < 1.0:            # too little footage: play at 1x and hold the last frame
            hold = target - length
            speed = 1.0
        part = os.path.join(work, f"v_{i:03d}.mp4")
        vf = f"setpts=(PTS-STARTPTS)/{speed:.5f},fps={fps}"
        if hold > 0:
            vf += f",tpad=stop_mode=clone:stop_duration={hold:.3f}"
        ffmpeg("-ss", f"{start:.3f}", "-to", f"{end:.3f}", "-i", a.video, "-an", "-vf", vf,
               "-t", f"{target:.3f}", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast",
               "-pix_fmt", "yuv420p", part)
        vparts.append(part)
        padded = os.path.join(work, f"a_{i:03d}.wav")
        ffmpeg("-i", clip, "-af", f"apad=whole_dur={target:.3f}", "-t", f"{target:.3f}", padded)
        aparts.append(padded)
        chunks = chunk_text(b["text"].strip(), max_chars)
        total_chars = sum(len(c) for c in chunks) or 1
        ct = t_out
        for c in chunks:
            d = vlen * len(c) / total_chars
            captions.append((ct, ct + d, c))
            ct += d
        plan.append({"beat": i + 1, "voice_sec": round(vlen, 2), "scene_sec": round(length, 2),
                     "speed": round(speed, 2), "hold_sec": round(hold, 2), "out_start": round(t_out, 2)})
        t_out += target

    def concat(parts, out, extra):
        lst = os.path.join(work, os.path.basename(out) + ".txt")
        with open(lst, "w") as f:
            f.writelines(f"file '{p}'\n" for p in parts)
        ffmpeg("-f", "concat", "-safe", "0", "-i", lst, *extra, out)

    video_only = os.path.join(work, "video.mp4")
    concat(vparts, video_only, ["-c", "copy"])
    voice_wav = os.path.join(work, "voice.wav")
    concat(aparts, voice_wav, ["-c", "copy"])
    base = os.path.splitext(a.out)[0]
    voice = base + ".voice.m4a"
    ffmpeg("-i", voice_wav, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", voice)
    srt = base + ".srt"
    write_srt(captions, srt)
    muxed = os.path.join(work, "muxed.mp4") if a.burn else a.out
    ffmpeg("-i", video_only, "-i", voice, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "copy",
           "-shortest", muxed)
    if a.burn:
        burn(muxed, srt, a.out, info["width"], info["height"])
    shutil.rmtree(work, ignore_errors=True)
    print(json.dumps({"out": a.out, "srt": srt, "voice": voice, "duration": round(duration(a.out), 2),
                      "beats": plan}, indent=1))


# ---------- mux ----------

def cmd_mux(a):
    if a.keep_original and probe(a.video)["has_audio"]:
        ffmpeg("-i", a.video, "-i", a.audio, "-filter_complex",
               f"[0:a]volume={a.keep_original}[bg];[1:a]volume=1.0[vo];[bg][vo]amix=inputs=2:duration=first:dropout_transition=0[a]",
               "-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", a.out)
    else:
        ffmpeg("-i", a.video, "-i", a.audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
               "-c:a", "aac", "-b:a", "192k", "-af", "apad", "-shortest", a.out)
    print(a.out)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("probe"); s.add_argument("video")
    s = sub.add_parser("scenes"); s.add_argument("video"); s.add_argument("--threshold", type=float, default=0.3)
    s.add_argument("--min-len", type=float, default=2.0); s.add_argument("--out-dir")
    s = sub.add_parser("silences"); s.add_argument("media"); s.add_argument("--noise", type=float, default=-35)
    s.add_argument("--min", type=float, default=0.6)
    s = sub.add_parser("cut"); s.add_argument("video"); s.add_argument("--out", required=True)
    s.add_argument("--noise", type=float, default=-35); s.add_argument("--min", type=float, default=0.6)
    s.add_argument("--pad", type=float, default=0.15)
    s = sub.add_parser("check-srt"); s.add_argument("srt")
    s = sub.add_parser("narrate"); s.add_argument("video"); s.add_argument("--beats", required=True)
    s.add_argument("--out", required=True); s.add_argument("--max-speed", type=float, default=1.6)
    s.add_argument("--gap", type=float, default=0.25); s.add_argument("--tail", type=float, default=0.8)
    s.add_argument("--burn", action="store_true")
    s = sub.add_parser("mux"); s.add_argument("--video", required=True); s.add_argument("--audio", required=True)
    s.add_argument("--out", required=True); s.add_argument("--keep-original", type=float, default=0)
    s = sub.add_parser("burn"); s.add_argument("--video", required=True); s.add_argument("--srt", required=True)
    s.add_argument("--out", required=True)
    a = p.parse_args()
    if a.cmd == "probe":
        print(json.dumps(probe(a.video), indent=1))
    else:
        {"scenes": cmd_scenes, "silences": cmd_silences, "cut": cmd_cut, "check-srt": cmd_check_srt,
         "narrate": cmd_narrate, "mux": cmd_mux, "burn": cmd_burn}[a.cmd](a)


if __name__ == "__main__":
    main()
