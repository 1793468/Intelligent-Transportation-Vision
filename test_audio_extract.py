import importlib
import numpy as np

SAMPLE_RATE = 44100
VIDEO_PATH = r"C:\Users\Mohamed\Downloads\istockphoto-2217588825-640_adpp_is.mp4"

VideoFileClip = None
for _mod in ("moviepy", "moviepy.editor"):
    try:
        _m = importlib.import_module(_mod)
        VideoFileClip = _m.VideoFileClip
        print(f"Imported VideoFileClip from: {_mod}")
        break
    except Exception as e:
        print(f"  {_mod} failed: {e}")

if VideoFileClip is None:
    print("ERROR: moviepy not available")
    exit(1)

clip = VideoFileClip(VIDEO_PATH)
print(f"Duration : {clip.duration:.2f} s")
print(f"Video FPS: {clip.fps}")
print(f"Audio    : {clip.audio}")

if clip.audio is None:
    print("ERROR: No audio track in video!")
    clip.close()
    exit(1)

try:
    arr = clip.audio.to_soundarray(fps=SAMPLE_RATE).astype(np.float32)
except TypeError:
    arr = clip.audio.to_soundarray().astype(np.float32)

clip.close()

channels = "stereo" if arr.ndim == 2 and arr.shape[1] == 2 else "mono"
print(f"Array shape : {arr.shape}  dtype: {arr.dtype}")
print(f"Audio length: {arr.shape[0] / SAMPLE_RATE:.2f} s")
print(f"Channels    : {channels}")
print(f"Peak amplitude: {np.abs(arr).max():.4f}")
print("SUCCESS - audio extraction working!")
