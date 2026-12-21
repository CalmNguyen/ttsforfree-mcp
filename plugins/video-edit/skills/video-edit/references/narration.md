# Writing narration for a silent video

## The first 3 seconds

- Second 0 shows the result, not a logo or a greeting.
- The first line has a number or a contradiction and is 12 words or fewer:
  "Seventy seconds of silent screen recording. Now it explains itself."
- By second 5 the first real step is on screen.

## One beat per scene

- Describe what the viewer sees now: "Open your profile and copy your API key." Not "Next we will look at...".
- One idea per beat. Two short sentences are fine; a list of five is not.
- Name the button or field exactly as it is written on screen.
- Pace: 2.5-3 words per second of final video (Vietnamese ~3.5 syllables per second).
- Long scene, little to say: say it once and let `narrate.mjs` speed the scene up (max 1.6x, the end of the scene is kept).
- Short scene, a lot to say: merge it with the next scene into one beat, or accept a held last frame of up to ~1.5 s.
- The last beat is the payoff or the next step, then stop. No "thanks for watching".

## Tutorials from screen recordings

- Merge the clicks that lead to one result into a single beat; narrate the result, not every click.
- Read numbers the way people say them ("fifty thousand credits", not "five zero zero zero zero").
- Spell out code names once if they are hard to read aloud (CreateSrt → "Create S R T").

## Other languages

- Write each language natively; do not translate word by word. Keep the same beats so the cut is the same.
- Vietnamese and German run 10-25 % longer than English: shorten the line, not the scene.
