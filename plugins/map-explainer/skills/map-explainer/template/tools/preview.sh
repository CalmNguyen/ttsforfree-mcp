#!/bin/bash
# Client preview: 720p copy of the final render with a big "PREVIEW" watermark.
#   tools/preview.sh out/<slug>.mp4 ["BẢN XEM TRƯỚC"]
IN="$1"; TEXT="${2:-PREVIEW}"; OUT="${IN%.mp4}-PREVIEW-720p.mp4"
FONT=$(fc-match -f '%{file}' 'sans-serif:weight=900')
ffmpeg -v error -y -i "$IN" -vf "scale=1280:720,drawtext=fontfile=$FONT:text='$TEXT':fontsize=110:fontcolor=white@0.22:borderw=2:bordercolor=black@0.15:x=(w-text_w)/2:y=(h-text_h)/2-160" -c:v libx264 -crf 26 -preset veryfast -c:a aac -b:a 128k "$OUT" && echo "$OUT"
