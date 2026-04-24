# System B — Acoustic Microphone Localization System

## Full Technical Report

---

## 1. Overview

System B is a **physics-based acoustic localization environment** that simulates a road with moving vehicles, a microphone array (20 microphones in 10 stereo pairs), and realistic sound propagation. Each vehicle emits engine sounds based on its RPM and speed. Sound propagates through the virtual environment following real-world physics — including inverse-square attenuation, propagation delay, Doppler shift, atmospheric absorption, ground reflection, and microphone self-noise.

The system uses **GCC-PHAT** (Generalized Cross-Correlation with Phase Transform) on every microphone pair to estimate the time difference of arrival (TDOA), then performs **multi-pair least-squares triangulation** to pinpoint the sound source location in 2D. The acoustic estimate is then compared against the simulated video positions of all vehicles to **identify which car is emitting the sound**.

**This system contains no YOLO or OCR logic.** It is a purely acoustic localization pipeline.

---

## 2. How to Run

```bash
# Default: simulated road + OpenCV window
python audio/run_acoustic.py

# Terminal output only
python audio/run_acoustic.py --no-window

# Custom settings
python audio/run_acoustic.py --max-cars 5 --fps 15 --threshold 80
```

### Command-Line Arguments

| Argument      | Default | Description                              |
|---------------|---------|------------------------------------------|
| `--no-window` | Off     | Suppress OpenCV visualisation            |
| `--fps`       | 10      | Simulation ticks per second              |
| `--max-cars`  | 3       | Maximum simultaneous vehicles            |
| `--threshold` | 85.0    | Noise violation threshold in dB          |

---

## 3. Microphone Array Layout

The road is modelled as a 100-metre-long, 10-metre-wide surface. Microphones are placed on both sides of the road:

```
         x = -1 m (left side)                    x = 11 m (right side)
              │                                       │
    Mic L1 ── ● ──── y =  5 m ──── ● ── Mic R1      │
    Mic L2 ── ● ──── y = 15 m ──── ● ── Mic R2      │
    Mic L3 ── ● ──── y = 25 m ──── ● ── Mic R3      │
    Mic L4 ── ● ──── y = 35 m ──── ● ── Mic R4      │
    Mic L5 ── ● ──── y = 45 m ──── ● ── Mic R5      │
    Mic L6 ── ● ──── y = 55 m ──── ● ── Mic R6      │
    Mic L7 ── ● ──── y = 65 m ──── ● ── Mic R7      │
    Mic L8 ── ● ──── y = 75 m ──── ● ── Mic R8      │
    Mic L9 ── ● ──── y = 85 m ──── ● ── Mic R9      │
    Mic L10── ● ──── y = 95 m ──── ● ── Mic R10     │
              │                                       │
              ├── Road (x: 0 .. 10 m) ──────────────┤
```

- **10 stereo pairs**, each consisting of a left mic at x = −1 m and a right mic at x = 11 m.
- The baseline distance (mic-to-mic) per pair is **12 metres**.
- Pairs are spaced **10 metres** apart along the y-axis.
- Total microphones: **20**.

---

## 4. Physics Engine — How Sound Works in This System

### 4.1 Engine Sound Model

Each vehicle generates a composite audio signal based on its mechanical state:

**Engine Harmonics:**
The fundamental firing frequency of a 4-cylinder, 4-stroke engine is:

```
f₀ = (RPM / 60) × (cylinders / 2) = RPM / 30  Hz
```

RPM is derived from vehicle speed using a simplified 4-speed transmission model:

| Speed (km/h) | Gear | Gear Ratio |
|---------------|------|------------|
| 0 – 20        | 1st  | 3.5        |
| 20 – 40       | 2nd  | 2.1        |
| 40 – 70       | 3rd  | 1.4        |
| 70+           | 4th  | 1.0        |

```
RPM = speed × gear_ratio × final_drive × 60 / (2π × tire_radius)
    where final_drive = 3.7, tire_radius = 0.31 m
    RPM clamped to [800, 6500]
```

The engine signal includes 5 harmonics with decreasing amplitude:

| Harmonic | Multiplier | Amplitude |
|----------|-----------|-----------|
| 1st (f₀) | ×1        | 100%      |
| 2nd      | ×2        | 60%       |
| 3rd      | ×3        | 30%       |
| 4th      | ×4        | 15%       |
| 5th      | ×5        | 8%        |

**Tire Noise:**
Broadband noise whose power scales with the square of speed:

```
tire_power = (speed / 30)²
```

This is coloured (1/f spectrum via cumulative sum) to simulate realistic road noise, which is predominantly low-frequency. Tire noise dominates above ~50 km/h.

**Exhaust Rumble:**
A sinusoidal component at ~80 Hz with amplitude 0.25, simulating the low-frequency exhaust resonance.

**SPL Scaling:**
The combined signal is scaled to match the vehicle's target noise level:

```
target_RMS = P_ref × 10^(dB / 20)    where P_ref = 20 µPa
```

### 4.2 Sound Propagation

When a vehicle's sound reaches each microphone, the following physics are applied:

**1. Propagation Delay:**
```
delay = distance / 343 m/s
```
The delay is applied at sub-sample accuracy using a 31-tap sinc interpolation kernel with a Blackman window. This ensures that fractional sample delays (e.g., 3.7 samples) are modelled accurately rather than rounded to the nearest integer.

**2. Inverse-Square Law Attenuation:**
```
amplitude ∝ 1 / r²
```
where r is the straight-line distance from the vehicle to the microphone.

**3. Atmospheric Absorption (ISO 9613-1):**
```
attenuation = 10^(-α × d / 20)    where α = 0.002 dB/m
```
Higher frequencies are absorbed more rapidly. This simplified model uses a broadband α value representative of typical conditions at 20°C and 50% humidity.

**4. Doppler Effect:**
The radial velocity between the vehicle and each microphone is computed:
```
v_radial = vehicle_velocity · unit_vector(mic ← vehicle)
f_observed = f_source × (v_sound / (v_sound + v_radial))
```
The frequency shift is implemented by resampling the signal via linear interpolation at a stretched/compressed rate.

**5. Ground Reflection:**
A single-bounce ground reflection is modelled. The reflected path is approximately 1 metre longer than the direct path, arriving with an additional delay and −6 dB attenuation from surface absorption losses.

**6. Microphone Self-Noise:**
Each microphone adds Gaussian noise at −60 dB SNR relative to the received signal amplitude. This simulates the noise floor of a typical MEMS microphone.

### 4.3 Signal Superposition

When multiple vehicles are on the road simultaneously, each microphone receives the **superposition** (sum) of all propagated signals. This means the mic signals naturally contain overlapping sounds from multiple sources, making localization challenging — just as in the real world.

---

## 5. Localization Algorithm

### 5.1 GCC-PHAT (Per Mic Pair)

For each of the 10 microphone pairs, the Generalized Cross-Correlation with Phase Transform is computed:

```
R(f) = S₁(f) × S₂*(f)
R_PHAT(f) = R(f) / |R(f)|
cc(τ) = IFFT(R_PHAT)
```

The peak of `cc(τ)` gives the time delay between the two microphones. This delay is converted to a distance difference:
```
Δd = τ × 343 m/s
```

GCC-PHAT is preferred over standard cross-correlation because the phase normalisation whitens the spectrum, producing a sharper peak that is more robust to noise and reverberation.

### 5.2 Multi-Pair Triangulation

The 10 TDOA measurements are combined using **least-squares hyperbolic intersection**. For a sound source at position (px, py), each microphone pair constrains the position to a hyperbola:

```
|d_left(px,py) - d_right(px,py)| = Δd_measured
```

where `d_left` and `d_right` are the Euclidean distances from the estimated source to the left and right microphones.

The system minimises the total error using the **Nelder-Mead** optimiser:

```
minimise Σ (|d_L - d_R| - Δd_measured)²  over all valid pairs
```

Initial guess: the midpoint of the mic pair with the highest SPL.

### 5.3 Confidence Estimation

Confidence is computed from:
- **Residual error**: lower residual → higher confidence.
- **Number of valid pairs**: more concordant pairs → higher confidence (up to a 15% bonus for ≥4 pairs).
- Confidence is clamped to [0%, 100%].

---

## 6. Video–Acoustic Comparison

After localization, the system compares the acoustic estimated position with the simulated video positions of all active vehicles:

```
For each vehicle v:
    error = √((est_x - v.x)² + (est_y - v.y)²)

Best match = vehicle with smallest error
If error < 6.0 m → IDENTIFIED
```

This is the core fusion step that links the acoustic detection to the visual detection.

---

## 7. Terminal Output Structure

Each tick, the terminal displays four sections:

### 7.1 Microphone Array Table
Shows all 10 pairs with their measured SPL (left and right), TDOA distance difference, and status (quiet/active/LOUD).

### 7.2 Sound Source Localization
Shows the estimated 2D position, dominant frequency, measured SPL, and confidence with a visual progress bar.

### 7.3 Video vs. Acoustic Comparison
A table comparing each vehicle's video position to the acoustic estimate, with error distance and match status.

### 7.4 Vehicle States
Raw vehicle simulation data including RPM, speed, and noise level.

---

## 8. OpenCV Visualisation

The OpenCV window shows:
- A top-down road view with microphone positions (green dots with glow intensity proportional to measured SPL).
- Vehicle positions (green = OK, red = violation).
- An orange cross-hair marking the acoustic estimated position.
- Animated sound wave rings expanding from the estimated source.
- A connecting line from the acoustic estimate to the best-matched vehicle.
- Legend and HUD with tick count and timestamp.

---

## 9. Files in This Folder

| File                  | Purpose                                            |
|----------------------|-----------------------------------------------------|
| `run_acoustic.py`    | Main runner — terminal output + OpenCV vis          |
| `acoustic_engine.py` | Physics engine: sound generation, propagation, TDOA |

### External Dependencies (in parent folder)

| Module       | Purpose                                    |
|-------------|---------------------------------------------|
| `vehicle.py` | Vehicle model (shared with video system)   |

---

## 10. Key Equations Summary

| Equation | Description |
|----------|-------------|
| f₀ = RPM / 30 | Engine firing frequency (4-cyl, 4-stroke) |
| delay = d / 343 | Propagation delay (seconds) |
| A ∝ 1/r² | Inverse-square law |
| f_obs = f × c/(c + v_r) | Doppler frequency shift |
| L = 20 log₁₀(P_rms / 20µPa) | Sound Pressure Level (dB) |
| Δd = τ × 343 | TDOA distance difference |
| min Σ(\|d_L − d_R\| − Δd)² | Triangulation cost function |
