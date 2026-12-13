# Sasuke edit remake: r3kol

Source analysed: the 18.5 s, 576x576, 30 fps edit you sent (original creator's watermark appears at about 16 s).
The remake is rebuilt from the anime footage itself, so the watermark is r3kol only.

## Target
- 1080x1080, 60 fps, same song, same length (about 18.5 s plus the 2 s r3kol outro).
- Face centred in every clip, intro included.
- Twixtor 600% / 40% / 600% ramps, face zoom 1 to 0.7 (Sapphire Z distance), motion blur and frame blending on.
- Grade: steel/cyan with crimson accents (the second half uses a red/cyan split look).

## Beat markers (bass onsets, seconds)
0.15, 2.45, 3.00, 3.85, 4.50, 5.10, 5.40, 5.70, 6.00, 6.35, 6.65, 7.20, 7.75, 8.80, 9.45, 10.05, 10.70, 11.10, 11.50, 13.70, 14.05, 14.30, 15.55, 16.10, 16.40, 16.75, 17.10, 17.70, 18.00

## Cut points in the original (seconds)
1.17, 2.27, 4.17, 5.00, 5.73, 6.43, 8.07-8.17 (flash), 8.73, 9.93, 10.07, 10.53, 11.17, 11.43, 12.10, 13.00, 14.83, 15.43, 16.07, 17.90 (cut to black)

## Shot list (Naruto Shippuden, Sasuke vs Yamato / Kage Summit and later arcs)
| # | Time | Shot | Notes |
|---|------|------|-------|
| 1 | 0.00-1.17 | Sasuke lunges with Chidori blade, canyon | Intro, centre on face, 600-40-600 ramp |
| 2 | 1.17-2.27 | Chidori blade extended toward Yamato | |
| 3 | 2.27-4.17 | Low-angle Sasuke, Chidori stream down the blade | Long hold, slow middle of the ramp |
| 4 | 4.17-5.00 | Sakura shocked close-up | Quick reaction cut |
| 5 | 5.00-6.43 | White impact flash, blood, Chidori slash | Flash transition on 5.10 and 5.70 beats |
| 6 | 6.43-8.07 | Yamato close-ups, pained then gritting teeth | |
| 7 | 8.07-8.73 | White flash | |
| 8 | 8.73-9.93 | Sasuke face close-up, canyon sky behind | Face zoom 1 to 0.7 |
| 9 | 9.93-10.53 | Sasuke crouched, purple tint | |
| 10 | 10.53-11.17 | Cursed-mark face close-up, blue grade | |
| 11 | 11.17-12.10 | Sasuke raising sword against the sky | |
| 12 | 12.10-13.00 | Sasuke shouting, glitch bar across eyes, purple | Glitch/RGB split effect |
| 13 | 13.00-14.83 | Hand over eye (Mangekyo awakening) | |
| 14 | 14.83-15.43 | Smirking close-up with glitch bar | |
| 15 | 15.43-16.07 | Chidori pose in the dark, red/cyan lightning | |
| 16 | 16.07-17.90 | Second pass, faster: sky sword (blurred), shout, hand over eye, red/cyan split face, red/cyan Chidori | Heavier blur and chromatic split |
| 17 | 17.90-18.50 | Dark eye close-up, glowing Sharingan, fade to black | Then the r3kol outro |

## Files in this folder
- `r3kol_watermark_1080.png`: transparent 1080x1080 overlay, glowing r3kol at the bottom centre.
- `r3kol_outro_1080x1080_60fps.mp4`: 2 s black outro, r3kol blurs in with a cyan glow and fades out.

## Finishing commands (after the remake is rendered as remake.mov / remake.mp4)
```bash
# watermark the remake
ffmpeg -i remake.mp4 -i r3kol_watermark_1080.png -filter_complex "[0:v]scale=1080:1080,fps=60[v];[v][1:v]overlay=0:0" -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a copy remake_wm.mp4
# add the outro
ffmpeg -i remake_wm.mp4 -i r3kol_outro_1080x1080_60fps.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 16 -pix_fmt yuv420p r3kol_final.mp4
```
