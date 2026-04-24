# Intelligent Transportation System — Full System Report

## Audio-Visual Vehicle Noise Detection & Localization

---

## 1. Project Overview

This project implements an **intelligent traffic noise enforcement system** that detects noisy vehicles on a road and identifies the offending car by fusing two independent sensing modalities:

1. **Video Detection (System A)** — A camera-based pipeline that detects all vehicles, reads their licence plates, and tracks their positions in real-time.
2. **Acoustic Localization (System B)** — A microphone array that listens for engine sounds, localizes the loudest source using TDOA (Time Difference of Arrival), and estimates its 2D position on the road.

By running both systems and comparing their outputs, the integrated system can **pinpoint which specific vehicle is causing a noise violation** — matching an acoustic location to a visually identified vehicle with a known licence plate.

---

## 2. How the Two Systems Work Together

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    INTEGRATED SYSTEM ARCHITECTURE                      │
├─────────────────────────────┬───────────────────────────────────────────┤
│      SYSTEM A (VIDEO)       │        SYSTEM B (AUDIO)                  │
│                             │                                          │
│  Camera / Simulation        │  20 Microphones (10 stereo pairs)        │
│         │                   │         │                                │
│         ▼                   │         ▼                                │
│  YOLOv8 Detection           │  Sound Propagation (Physics Engine)      │
│         │                   │         │                                │
│         ▼                   │         ▼                                │
│  Arabic Plate OCR           │  GCC-PHAT Cross-Correlation              │
│  (Tesseract LSTM)           │         │                                │
│         │                   │         ▼                                │
│         ▼                   │  Multi-Pair TDOA Triangulation           │
│  Vehicle Tracker            │         │                                │
│  (Persistent IDs)           │         ▼                                │
│         │                   │  Estimated Source Position (x, y)        │
│         ▼                   │         │                                │
│  Vehicle List:              │  Dominant Frequency & SPL                │
│  [ID, Plate, Position,      │         │                                │
│   Speed, Noise dB]          │         │                                │
├─────────────────────────────┴─────────┤                                │
│                                       │                                │
│           FUSION / COMPARISON         │                                │
│                                       │                                │
│  For each vehicle in video list:      │                                │
│    error = dist(video_pos, audio_pos) │                                │
│                                       │                                │
│  Best match = min(error)              │                                │
│  If error < 6.0 m → IDENTIFIED       │                                │
│                                       │                                │
│  Output: "Vehicle #4521 (هجع 7221)    │                                │
│           is the noise source"        │                                │
└───────────────────────────────────────┘
```

### Key Principle

- **System A** tells us **what vehicles are on the road** and **where each one is**.
- **System B** tells us **where the loudest sound is coming from** and **how loud it is**.
- **Fusion** matches the acoustic position to the nearest video-tracked vehicle, identifying the offender.

The systems are **fully independent**. You can run System A alone to demonstrate pure video detection, or System B alone to demonstrate acoustic localization. When both run together, their outputs are compared to achieve full identification.

---

## 3. Folder Structure

```
Intelligent-Transportation-Vision/
│
├── video/                          ← SYSTEM A
│   ├── run_video.py                   Main runner (python video/run_video.py)
│   └── VIDEO_SYSTEM_REPORT.md         Full technical report
│
├── audio/                          ← SYSTEM B
│   ├── run_acoustic.py                Main runner (python audio/run_acoustic.py)
│   ├── acoustic_engine.py             Physics engine (sound + TDOA)
│   └── AUDIO_SYSTEM_REPORT.md         Full technical report
│
├── SYSTEM_REPORT.md                ← THIS FILE (integrated system overview)
│
├── vehicle.py                      ← Shared: vehicle simulation model
├── road_renderer.py                ← Shared: 2.5D road rendering (OpenCV)
├── ocr_module.py                   ← Shared: Arabic plate OCR (Tesseract)
├── plate_gen.py                    ← Shared: plate image generation (PIL)
├── tracker.py                      ← Shared: persistent vehicle tracking
├── yolov8n.pt                      ← YOLOv8 nano weights
│
├── GUI.py                          ← Original GUI dashboard (PyQt5)
├── sim_engine.py                   ← Original simulation engine (for GUI)
├── fusion_engine.py                ← Original fusion engine (for GUI)
├── widgets.py                      ← Original dashboard widgets
├── analytics_widget.py             ← Original analytics charts
├── main_sim.py                     ← Original standalone simulation
│
├── requirements.txt                ← Python dependencies
└── README.md                       ← Project README
```

---

## 4. Running the Systems

### System A — Video Detection (Standalone)

```bash
python video/run_video.py
```

**What it does:**
- Simulates a 2-lane road with vehicles driving through a 100m monitoring zone.
- Detects every vehicle (YOLO-style bounding boxes) and reads its Arabic plate (OCR).
- Tracks vehicles persistently across frames.
- Prints a **complete data table to the terminal every frame** showing: Track ID, Plate, Lane, Position, Speed, Noise dB, Frames Tracked, and Violation Status.
- Shows an OpenCV window with annotated video frames.

**What you see in the terminal:**
- A live-updating table of all vehicles with their full metadata.
- OCR extraction results (ground truth vs. AI-extracted text).
- Summary statistics (total detections, violations, FPS).

### System B — Acoustic Localization (Standalone)

```bash
python audio/run_acoustic.py
```

**What it does:**
- Simulates the same road with vehicles, but focuses on **sound**.
- Each vehicle emits a realistic engine sound (multi-harmonic model based on RPM).
- 20 microphones (10 stereo pairs) pick up the sound with physically accurate propagation.
- GCC-PHAT cross-correlation is computed for every mic pair.
- Multi-pair TDOA triangulation estimates the 2D source position.
- Compares the acoustic estimate to the video position of each vehicle.
- Prints detailed results to the terminal: mic data, localization, and comparison.

**What you see in the terminal:**
- All 10 microphone pair readings (SPL, TDOA distance).
- Localization result: estimated position, dominant frequency, confidence.
- Comparison table: Video position vs. Acoustic position for every vehicle, with error distance and match verdict.

---

## 5. The Six-Step Pipeline

The complete integrated pipeline operates in six stages:

| Step | Module | Description |
|------|--------|-------------|
| **1. Vehicle Enters Zone** | `vehicle.py` | A vehicle enters the 100 m monitoring zone. The camera captures it and the microphones hear it. |
| **2. Video Detection** | `YOLOv8` + `ocr_module.py` | The camera detects the vehicle's bounding box and reads its Arabic licence plate. |
| **3. Microphones Record** | `acoustic_engine.py` | Each of the 10 mic pairs records the superposed sound from all vehicles with physical propagation effects. |
| **4. TDOA Localization** | `acoustic_engine.py` | GCC-PHAT extracts time delays → multi-pair triangulation computes 2D source position. |
| **5. Audio-Video Fusion** | `run_acoustic.py` | The acoustic position is compared to every video-detected vehicle's position. The closest match is identified. |
| **6. Violation Logging** | Terminal output | If the matched vehicle exceeds the dB threshold, a noise violation is recorded with plate, position, dB level, and timestamp. |

---

## 6. Physics Summary

### Sound Generation
- **Engine harmonics**: f₀ = RPM/30 Hz, with 5 harmonics (amplitude: 100%, 60%, 30%, 15%, 8%).
- **Tire noise**: broadband, power ∝ speed².
- **Exhaust rumble**: sinusoidal at ~80 Hz.
- **RPM model**: 4-speed transmission (gear ratios: 3.5, 2.1, 1.4, 1.0; final drive 3.7; tire radius 0.31 m).

### Sound Propagation
- **Delay**: d / 343 m/s (sub-sample accuracy via sinc interpolation).
- **Attenuation**: 1/r² inverse-square law.
- **Atmospheric absorption**: 0.002 dB/m (simplified ISO 9613-1).
- **Doppler shift**: f_obs = f × c / (c + v_radial).
- **Ground reflection**: single-bounce, +1 m path, −6 dB loss.
- **Mic self-noise**: Gaussian at −60 dB SNR.

### Localization
- **GCC-PHAT**: phase-normalised cross-correlation per mic pair.
- **Triangulation**: least-squares minimisation of hyperbolic residuals using Nelder-Mead.
- **Confidence**: inversely proportional to optimisation residual, boosted by pair count.

---

## 7. Technology Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Python | 3.8+ | Core language |
| OpenCV | 4.x | Image processing, rendering, display |
| NumPy | 1.x | Numerical computation, signal processing |
| SciPy | 1.x | FFT, signal convolution, optimisation |
| Ultralytics | 8.x | YOLOv8 object detection |
| Tesseract OCR | 5.x | Arabic licence plate text extraction |
| PyQt5 | 5.x | GUI dashboard (original system) |
| Pillow | 9.x | Plate image generation |
| arabic-reshaper | - | Arabic text shaping |
| python-bidi | - | Bidirectional text rendering |

---

## 8. Detailed Reports

For in-depth technical documentation on each subsystem, see:

- **Video System**: [`video/VIDEO_SYSTEM_REPORT.md`](video/VIDEO_SYSTEM_REPORT.md)
- **Audio System**: [`audio/AUDIO_SYSTEM_REPORT.md`](audio/AUDIO_SYSTEM_REPORT.md)

---

## 9. Prerequisites

1. **Python 3.8+**
2. **Tesseract OCR** installed with Arabic language pack (`ara`).
3. **Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

---

## 10. Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Run Video System (System A)
python video/run_video.py

# Run Acoustic System (System B)
python audio/run_acoustic.py

# Run the original GUI dashboard
python GUI.py
```
