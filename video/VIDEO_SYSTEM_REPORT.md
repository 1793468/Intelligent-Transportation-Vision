# System A — Real-Time Video Detection System

## Full Technical Report

---

## 1. Overview

System A is a **real-time vehicle detection and tracking pipeline** built on computer vision. It captures video frames (from a simulated 2.5D road or a live camera), detects every vehicle using YOLOv8, extracts Arabic license plates via OCR, and maintains persistent per-vehicle tracks across frames. Every frame, the system outputs a complete data table to the terminal showing all active vehicles with their full metadata.

**This system contains no acoustic or sound logic.** It is a purely visual detection pipeline.

---

## 2. How to Run

```bash
# Default: simulated road + OpenCV window
python video/run_video.py

# Use a real webcam
python video/run_video.py --camera

# Terminal output only (no window)
python video/run_video.py --no-window

# Custom settings
python video/run_video.py --max-cars 5 --fps 30 --threshold 80
```

### Command-Line Arguments

| Argument      | Default | Description                              |
|---------------|---------|------------------------------------------|
| `--camera`    | Off     | Use webcam (index 0) instead of sim      |
| `--no-window` | Off     | Suppress OpenCV window                   |
| `--fps`       | 20      | Simulation frame rate                    |
| `--max-cars`  | 4       | Maximum simultaneous vehicles on road    |
| `--threshold` | 85.0    | Noise violation threshold in dB          |

---

## 3. System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        run_video.py                          │
├──────────┬───────────┬──────────┬──────────┬────────────────┤
│ Vehicle  │   Road    │  YOLO    │  OCR     │   Tracker      │
│ Manager  │ Renderer  │Detection │ Pipeline │  (Persistence) │
│          │  (2.5D)   │(YOLOv8)  │(Tesseract│                │
│vehicle.py│road_ren..│  YOLO    │ocr_mod..)│  tracker.py    │
└─────┬────┴─────┬────┴────┬─────┴────┬─────┴───────┬────────┘
      │          │         │          │             │
      ▼          ▼         ▼          ▼             ▼
  Spawn &    Render     Bounding   Arabic       Persistent
  Simulate   2.5D       Boxes &    Plate Text   Track IDs &
  Traffic    Road       Class      Extraction   Frame Counts
             Frame      Labels
```

### 3.1 Pipeline Stages

**Stage 1 — Frame Acquisition**
- In simulation mode: `VehicleManager` spawns vehicles with randomized speeds, noise levels, lanes, and Arabic plates. `RoadRenderer` draws a realistic 2.5D top-down road with dashed centre lines, microphone markers, and 3D-shaded cars including headlights, taillights, windscreens, and licence plates.
- In camera mode: frames are captured from OpenCV's `VideoCapture(0)`.

**Stage 2 — YOLOv8 Detection**
- For simulated frames: bounding boxes are computed from the known vehicle positions in the renderer's coordinate space (pixel-accurate).
- For camera frames: the real YOLOv8 nano model (`yolov8n.pt`) runs inference to detect `car` class objects.
- Each detection yields: `track_id`, `plate`, `bbox [x1, y1, x2, y2]`, `confidence`, `class`, `position_y`.

**Stage 3 — OCR Pipeline**
- Runs every 15 frames (≈0.75 seconds at 20 FPS) to control CPU usage.
- Uses `plate_gen.py` to render a high-resolution Arabic plate image (120×50 px with proper reshaping via `arabic_reshaper` and BiDi via `python-bidi`).
- Preprocesses: Grayscale → 3× Cubic Upscale → Gaussian Blur → OTSU Thresholding.
- Feeds into Tesseract LSTM (`--oem 1 --psm 7 -l ara`) for Arabic text extraction.
- Cleans output: keeps only Arabic characters (`\u0600-\u06FF`), digits, and spaces.

**Stage 4 — Vehicle Tracking**
- `VehicleTracker` maintains a dictionary of `track_id → state`, including:
  - `frames_tracked`: how many frames this vehicle has been visible.
  - `first_seen`: timestamp of first detection.
  - `last_position`: latest Y-position in metres.
  - `lost_frames`: consecutive frames where this ID was not seen.
- Tracks are removed after `max_lost_frames=10` consecutive misses.

**Stage 5 — Terminal Output**
- Every frame, a formatted table is printed with ANSI colour codes:
  - Track ID, Plate, Lane, Position Y (m), Speed (m/s), Noise (dB), Frames Tracked, Status.
- A footer shows the OCR ground truth vs. extracted text.
- The full JSON-like dict for each vehicle is also printed for inspection.

**Stage 6 — OpenCV Visualisation**
- YOLO-style bounding boxes with corner accents (green for OK, red for violation).
- Floating labels with track ID, dB level, and plate text.
- Violation pulse rings around violating vehicles.
- HUD overlay with timestamp and vehicle count.

---

## 4. Data Output per Vehicle

Each frame, every detected vehicle emits the following data:

```python
{
    "track_id"       : 4521,           # Unique persistent track ID
    "plate"          : "هجع 7221",      # Arabic licence plate text
    "position_y"     : 45.3,           # Position along road (metres)
    "pixel_x"        : 75,             # Approximate pixel X on frame
    "speed"          : 12.4,           # Speed in m/s
    "timestamp"      : 1745456789.12,  # Unix timestamp
    "noise_db"       : 91.2,           # Simulated noise level (dB)
    "violation"      : True,           # True if noise_db > threshold
    "frames_tracked" : 87,             # Number of frames this vehicle has been tracked
    "first_seen"     : 1745456701.00   # When this vehicle first appeared
}
```

---

## 5. Modules Used

| Module            | Purpose                                          |
|-------------------|--------------------------------------------------|
| `vehicle.py`      | Vehicle model (position, speed, noise, plate)    |
| `road_renderer.py`| 2.5D road rendering with cars, mics, plates      |
| `ocr_module.py`   | Tesseract-based Arabic plate OCR                 |
| `plate_gen.py`    | PIL-based Arabic plate image generator           |
| `tracker.py`      | Persistent cross-frame vehicle tracking          |
| `yolov8n.pt`      | YOLOv8 nano weights (pre-trained)                |

---

## 6. Key Design Decisions

1. **Simulation-first, camera-ready**: The system defaults to a fully self-contained simulation that requires no external hardware. The `--camera` flag switches to live video with zero code changes.

2. **Every vehicle, every frame**: Unlike the GUI dashboard that focuses on one "primary" vehicle, System A outputs all vehicles simultaneously — crucial for demonstrating full-road coverage.

3. **Structured terminal output**: The data is printed in both a human-readable table and as raw Python dicts, so it can be redirected to a file or parsed by downstream systems.

4. **Modular pipeline**: Each stage (detection, OCR, tracking) operates independently. Disabling any stage (e.g., OCR) does not break the rest.

---

## 7. Limitations

- In simulation mode, YOLO is not actually run (bounding boxes come from ground-truth positions). This is intentional — YOLO cannot detect 2.5D-rendered cars. In camera mode, real YOLO inference is used.
- OCR accuracy depends on Tesseract's Arabic LSTM model being installed on the system.
- The noise dB value is simulated per-vehicle; in a real deployment it would come from the audio subsystem (System B).

---

## 8. Example Terminal Output

```
════════════════════════════════════════════════════════════════════════════════
  REAL-TIME VIDEO DETECTION │  Frame #1247  │  FPS: 28.3  │  06:30:12.447
════════════════════════════════════════════════════════════════════════════════
  Active Vehicles: 3  │  Total Detected: 4821  │  Violations: 312
────────────────────────────────────────────────────────────────────────────────
  Track ID  Plate         Lane   Pos Y (m)   Speed (m/s)  Noise (dB)  Frames    Status
────────────────────────────────────────────────────────────────────────────────
  #4521     هجع 7221      Right    45.3 m       12.40 m/s     91.2 dB  87        ⚠ VIOLATION
  #8832     صبن 3019      Left     22.1 m       18.72 m/s     72.4 dB  142       ✓ OK
  #1190     دعف 5544      Right    78.9 m        9.10 m/s     68.0 dB  34        ✓ OK
────────────────────────────────────────────────────────────────────────────────
  dB Threshold: 85 dB  │  OCR Ground Truth: هجع 7221  │  OCR Extracted: هجع 7221
════════════════════════════════════════════════════════════════════════════════
```
