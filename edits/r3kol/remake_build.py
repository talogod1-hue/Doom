"""r3kol Sasuke remake: beat-cut, 600-40-600 speed ramps, frame blending, eased face zoom, 1080x1080 60fps."""
import subprocess, sys, numpy as np
from PIL import Image

W = sys.argv[1]                       # work dir with src120.mp4, song.wav
SRC, FPS_IN, FPS, OUT, RES = W + '/src120.mp4', 120, 60, 1080, 480
# scene boundaries in the clip pack (seconds)
CUTS = [0, 2.85, 4.38, 5.88, 7.35, 9.75, 11.28, 12.92, 14.42, 15.75, 17.25, 20.15, 22.02, 23.98, 26.52, 28.55, 30.32, 32.32, 34.12, 35.58, 37.18, 38.68, 40.12, 42.62, 44.18, 45.98, 49.35]
# slot start, slot end (song beats), scene index, face centre (x, y as fraction of frame)
SLOTS = [
    (0.00, 2.45, 2, (.50, .45)),   # intro: face close-up
    (2.45, 3.85, 5, (.50, .32)),   # low angle against the sky
    (3.85, 5.10, 6, (.50, .40)),
    (5.10, 5.70, 3, (.50, .55)),   # fist / leaf
    (5.70, 6.35, 4, (.45, .55)),
    (6.35, 7.20, 7, (.45, .45)),   # hand over eye
    (7.20, 7.75, 8, (.50, .40)),
    (7.75, 8.80, 10, (.50, .45)),  # orange, Sharingan opens
    (8.80, 9.45, 12, (.50, .45)),  # scarred smirk
    (9.45, 10.05, 14, (.45, .32)), # arms crossed, Sharingan
    (10.05, 10.70, 16, (.50, .45)),# curse marks
    (10.70, 11.50, 17, (.40, .45)),# eye close-up
    (11.50, 13.70, 19, (.50, .40)),# shushing, glowing eye (long hold)
    (13.70, 14.30, 21, (.40, .40)),# red eye streak
    (14.30, 15.55, 22, (.50, .45)),# Indra / Rinnegan
    (15.55, 16.10, 18, (.50, .40)),
    (16.10, 16.75, 13, (.50, .45)),
    (16.75, 17.70, 11, (.45, .28)),
    (17.70, 18.50, 25, (.50, .40)),# rain, ending
]
FLASH = {2.45: .9, 7.75: 1.0, 11.50: .8, 14.30: .9}

# speed shape: 600% at both ends, 40% in the middle; F is its normalised integral
u = np.linspace(0, 1, 2001); shape = .4 + 5.6 * (2 * u - 1) ** 4
F = np.concatenate([[0], np.cumsum((shape[1:] + shape[:-1]) / 2)]); F /= F[-1]
def remap(x): return np.interp(x, u, F)
def ease(x): return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2

def read_frames(t0, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t0:.4f}', '-i', SRC, '-t', f'{dur:.4f}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, RES, RES, 3)

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OUT}x{OUT}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', W + '/body_raw.mp4'], stdin=subprocess.PIPE)
total = 0
for (s0, s1, seg, (cx, cy)) in SLOTS:
    D = s1 - s0; a, b = CUTS[seg] + .05, CUTS[seg + 1] - .05
    L = min(b - a, D * 2.0)                     # source seconds this slot consumes
    fr = read_frames(a, L + .05).astype(np.float32); n = len(fr)
    nout = round(s1 * FPS) - round(s0 * FPS)
    for i in range(nout):
        x = (i + .5) / nout
        st = remap(x) * L; spd = L * np.interp(x, u, shape) / (D * np.trapezoid(shape, u))
        idx = min(n - 1, int(st * FPS_IN)); k = int(np.clip(round(spd * FPS_IN / FPS), 1, 8))
        img = fr[max(0, idx - k + 1): idx + 1].mean(axis=0)          # frame blending = motion blur
        z = 1 + .4 * ease(x); win = RES / z
        x0 = np.clip(cx * RES - win / 2, 0, RES - win); y0 = np.clip(cy * RES - win / 2, 0, RES - win)
        im = Image.fromarray(img.clip(0, 255).astype(np.uint8)).resize((OUT, OUT), Image.LANCZOS, box=(x0, y0, x0 + win, y0 + win))
        arr = np.asarray(im).astype(np.float32)
        t = s0 + i / FPS; f = FLASH.get(s0, 0)
        if f and t - s0 < .15: arr = arr + (255 - arr) * f * (1 - (t - s0) / .15)
        elif i < 2: arr *= 1.12                                        # small exposure pump on every cut
        enc.stdin.write(arr.clip(0, 255).astype(np.uint8).tobytes()); total += 1
    print(f'slot {s0:5.2f}-{s1:5.2f} scene {seg:2d}: {nout} frames from {L:.2f}s source', flush=True)
enc.stdin.close(); enc.wait(); print('frames', total)
