#!/usr/bin/env python3
"""Remake of the uploaded Ghost edit: same timeline, cuts, flashes and grade,
original intro kept, every other slot filled with your clips.

Usage:
  python3 remake.py ORIGINAL.mp4 clipA clipB clipC clipD clipE [-o out.mp4]
  Each clip arg may be  path            (starts at 0s, crop centred)
                   or  path@start       (start time in seconds)
                   or  path@start@x     (x = face centre 0..1 across the frame, default 0.5)

Slots (copied from the original, 1080x1080 @ 60fps (motion-interpolated up from the sources), 5.73s loop played twice):
  INTRO 0.00-0.77  original footage kept
  A     0.77-1.47  dark B&W-ish grade, mirror/contrast flash at +0.23s
  B     1.47-2.93  teal grade, zoom-blur punch in, shake
  flash 2.93-3.03  white whip flash (on the start of C)
  C     2.93-3.57  dark warm grade, slow push
  D     3.57-4.20  dark cold grade, slow push
  inv   4.20-4.30  inverted frame (start of E)
  E     4.20-5.73  teal grade, zoom-blur punch in, shake
  then the whole thing again 5.73-11.46, then black outro with glowing r3kol.
"""
import argparse, os, subprocess, tempfile

FPS = 60
LOOP = 5.733333
SLOTS = [  # name, start, end
    ("A", 0.766667, 1.466667),
    ("B", 1.466667, 2.933333),
    ("C", 2.933333, 3.566667),
    ("D", 3.566667, 4.200000),
    ("E", 4.200000, 5.733333),
]
INTRO_END = 0.766667
TOTAL = 13.466667
MI = "minterpolate=fps=%d:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" % FPS
FONT = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"

TEAL = ("eq=saturation=0.2:contrast=1.3,colorchannelmixer=rr=0.45:gg=0.95:bb=1.05,"
        "curves=all='0/0 0.25/0.12 0.75/0.85 1/1',unsharp=5:5:0.8")
DARK_COLD = "eq=contrast=1.2:brightness=-0.06:saturation=0.45,colorbalance=bs=0.08:bm=0.04"
DARK_WARM = "eq=contrast=1.25:brightness=-0.05:saturation=0.7,colorbalance=rm=0.06:bs=-0.04"
MONO = "eq=contrast=1.3:brightness=-0.03:saturation=0.15"


def run(cmd):
    subprocess.run(cmd, check=True, stderr=subprocess.DEVNULL if os.environ.get("QUIET") else None)


def parse(spec):
    p = spec.split("@")
    return p[0], float(p[1]) if len(p) > 1 else 0.0, float(p[2]) if len(p) > 2 else 0.5


def base(x, push, dur=1.0):
    # square crop around the face, 1080x1080, gentle push-in (zoom 1 -> push over the clip)
    return (f"scale=-2:1188,crop=1188:1188:'max(0,min(iw-1188,iw*{x}-594))':0,"
            f"fps={FPS},scale=w='trunc(1080*(1+{push}*(1-pow(1-min(t/{dur},1),3)))/2)*2':h=-2:eval=frame,"
            f"crop=1080:1080:'(iw-1080)/2':'(ih-1080)/2',setsar=1")


def punch(dur):
    # zoom-blur punch: hard zoom at the cut that eases out over 0.25s + motion smear + shake
    return ("scale=w='trunc(1080*(1+0.35*max(0,1-t/0.32)^3)/2)*2':h=-2:eval=frame,"
            "crop=1080:1080:'(iw-1080)/2+10*sin(t*30)*max(0,1-t/0.6)^2':'(ih-1080)/2+8*cos(t*26)*max(0,1-t/0.6)^2',"
            "tmix=frames=3:weights='1 2 1'")


def src_fps(path):
    n, d = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
                                    "stream=r_frame_rate", "-of", "csv=p=0", path]).decode().strip().split("/")
    return float(n) / float(d)


def probe_dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", path]).decode().strip())


def stretch(path, start, dur):
    # clip shorter than the slot: slow it down with motion interpolation (Twixtor-style)
    avail = probe_dur(path) - start
    if avail >= dur:
        return f"{MI}," if src_fps(path) < FPS - 1 else ""
    k = dur / avail * 1.02
    return f"setpts=PTS*{k:.4f},{MI},"


def slot_filter(name, x, dur):
    if name == "A":
        f = base(x, 0.10, dur) + "," + MONO
        # mirror + crushed contrast flash, like the original's flip at 1.0-1.15s
        return (f"{f},split[a][b];[b]hflip,eq=contrast=1.8:brightness=-0.1[f];"
                f"[a][f]overlay=enable='between(t,0.23,0.40)'")
    if name in ("B", "E"):
        f = base(x, 0.06, dur) + "," + punch(dur) + "," + TEAL
        if name == "E":
            f += ",negate=enable='lt(t,0.1)'"
        return f
    if name == "C":
        return base(x, 0.12, dur) + "," + DARK_WARM + ",fade=in:st=0:d=0.12:color=white"
    if name == "D":
        return base(x, 0.12, dur) + "," + DARK_COLD
    raise ValueError(name)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("original")
    ap.add_argument("clips", nargs="+", help="5 clips (reused in both loops) or 10 (A-E loop 1, then A-E loop 2)")
    ap.add_argument("-o", "--out", default="ghost_remake.mp4")
    a = ap.parse_args()
    if len(a.clips) not in (5, 10):
        ap.error("give 5 or 10 clips")
    tmp = tempfile.mkdtemp(prefix="remake_")
    enc = ["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-an"]

    parts = []
    for loop in range(2):
        off = loop * LOOP
        intro = os.path.join(tmp, f"intro{loop}.mp4")
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{off:.6f}", "-i", a.original,
             "-t", f"{INTRO_END:.6f}", "-vf", MI, *enc, intro])
        parts.append(intro)
        for (name, s, e), spec in zip(SLOTS, a.clips[5 * loop:5 * loop + 5] if len(a.clips) == 10 else a.clips):
            path, start, x = parse(spec)
            dur = e - s
            out = os.path.join(tmp, f"{name}{loop}.mp4")
            vf = stretch(path, start, dur) + slot_filter(name, x, dur)
            vf += (",drawtext=fontfile=%s:text='r3kol':fontsize=30:fontcolor=white@0.55:"
                   "x=(w-tw)/2:y=h*0.80" % FONT)
            run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", path, "-t", f"{dur:.6f}",
                 "-filter_complex", f"[0:v]setpts=PTS-STARTPTS,{vf},trim=duration={dur:.6f}[v]", "-map", "[v]",
                 *enc, out])
            parts.append(out)

    outro_d = TOTAL - 2 * LOOP
    outro = os.path.join(tmp, "outro.mp4")
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"color=black:s=1080x1080:r={FPS}:d={outro_d:.6f}",
         "-vf",
         f"drawtext=fontfile={FONT}:text='r3kol':fontsize=110:fontcolor=0x5fe0ff:x=(w-tw)/2:y=(h-th)/2,"
         f"gblur=sigma=22,eq=brightness=0.05:contrast=2,"
         f"drawtext=fontfile={FONT}:text='r3kol':fontsize=110:fontcolor=white:x=(w-tw)/2:y=(h-th)/2,"
         f"fade=in:st=0:d=0.3,fade=out:st={outro_d-0.4:.3f}:d=0.4",
         *enc, outro])
    parts.append(outro)

    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as fh:
        fh.writelines(f"file '{p}'\n" for p in parts)
    # original song, untouched, laid back over the new picture
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-i", a.original,
         "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "16", "-r", str(FPS),
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.6f}",
         "-movflags", "+faststart", a.out])
    print("wrote", a.out)


if __name__ == "__main__":
    main()
