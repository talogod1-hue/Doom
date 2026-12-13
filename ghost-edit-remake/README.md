# Ghost edit remake

A copy of the uploaded Ghost (MW2) edit, frame for frame: same 1080x1080 canvas, now 60fps (sources motion-interpolated up), same cut times, same flashes and grade, and the original song. The original intro is kept, and your 5 clips fill the other slots. The whole 5.73s sequence plays twice, just like the original. The black tail at the end now holds a glowing **r3kol** outro, and r3kol is watermarked on every clip of yours.

## Timeline (one loop; it repeats from 5.73s)

| Slot | Time | Look |
|---|---|---|
| Intro | 0.00–0.77 | original footage, kept as is |
| A | 0.77–1.47 | near B&W, slow push, mirror + high-contrast flash at 1.00s |
| B | 1.47–2.93 | teal grade, zoom-blur punch-in, shake, motion smear |
| C | 2.93–3.57 | white whip flash in, dark warm grade, push-in |
| D | 3.57–4.20 | dark cold grade, push-in |
| E | 4.20–5.73 | inverted frame for 0.1s, then teal zoom-blur punch like B |
| Outro | 11.47–13.47 | black, glowing r3kol |

## Run

```
python3 remake.py ORIGINAL.mp4 clipA clipB clipC clipD clipE -o ghost_remake.mp4
# or 10 clips: A-E for loop 1, then A-E for loop 2
```

Each clip can be `path`, `path@start` (start time in seconds) or `path@start@x`, where `x` (0–1) is where the face sits across the frame, so the crop keeps the face centred. Example: `ghost3.mp4@12.4@0.62`.

Pick clips that match the slot: close face/mask shots for A, C and D, action (a breach, kick or sprint) for B and E. Needs ffmpeg and Python 3.

Clips shorter than their slot are slowed down with motion interpolation (Twixtor-style) to fill it.

## Itachi version (`itachi_remake_60fps.mp4`)

| Slot | Loop 1 | Loop 2 |
|---|---|---|
| A | f16b8684 (Sharingan close-up) | 901f1786 (hand over face) |
| B | 4a52e5f5 (action, red) | 7ee211e2 (hand sign) |
| C | 1bd793b6 (finger to lips) | b7aaa55b (hair in the wind) |
| D | c4852c6b (young Itachi) | a9b8fc4a (kneeling) |
| E | 9fa5e95a (blue light) | f16b8684 (Sharingan, reused) |
