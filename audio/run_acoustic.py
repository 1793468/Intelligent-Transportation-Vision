"""
run_acoustic.py — System B: Acoustic Microphone Localization Environment
=========================================================================
Run with:  python run_acoustic.py
           python run_acoustic.py --no-window   (terminal only)
           python run_acoustic.py --max-cars 3  (control vehicle count)

What it does:
  • Creates a virtual road with moving vehicles.
  • Each vehicle emits realistic engine sounds based on its speed and RPM.
  • 20 microphones (10 stereo pairs) are placed along the road at 10 m intervals.
  • Each pair of facing microphones is INDEPENDENT — connected only to each other.
  • A pair activates ONLY when a vehicle enters its zone (within 7 m of its y-centre).
  • GCC-PHAT cross-correlation runs on that pair's two mics only.
  • TDOA-based x-position locates the sound source between the two facing mics.
  • All data is printed to the terminal. An OpenCV visualization window is also shown.

Press 'q' in OpenCV window or Ctrl+C to quit.
"""

import sys
import os
import time
import argparse
import datetime

import cv2
import numpy as np

# ── project imports ───────────────────────────────────────────────────────────
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
from vehicle        import VehicleManager
from acoustic_engine import AcousticEngine, MIC_PAIRS, SOUND_SPEED, NUM_PAIRS

# ── ANSI colours ──────────────────────────────────────────────────────────────
RESET   = "\033[0m"
BOLD    = "\033[1m"
CYAN    = "\033[96m"
GREEN   = "\033[92m"
YELLOW  = "\033[93m"
RED     = "\033[91m"
MAGENTA = "\033[95m"
DIM     = "\033[2m"
WHITE   = "\033[97m"
BLUE    = "\033[94m"

if sys.platform == "win32":
    import ctypes
    kernel32 = ctypes.windll.kernel32
    kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
    # Force UTF-8 output so box-drawing / Unicode chars render correctly
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")


# ─── Terminal helpers ─────────────────────────────────────────────────────────
def _clear():
    os.system("cls" if sys.platform == "win32" else "clear")


def _divider(char="═", width=110, color=MAGENTA):
    print(f"{color}{char * width}{RESET}")


def _row_sep(width=110):
    print(f"{DIM}{'─' * width}{RESET}")


def _print_header(tick: int, elapsed: float, n_vehicles: int):
    _divider()
    ts = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
    print(
        f"{BOLD}{MAGENTA}  ACOUSTIC LOCALIZATION SYSTEM "
        f"{DIM}│{RESET}{BOLD}{MAGENTA}  Tick #{tick:<6d}"
        f"{DIM}│{RESET}{BOLD}{MAGENTA}  Time: {elapsed:.1f}s"
        f"{DIM}│{RESET}{BOLD}{MAGENTA}  {ts}"
        f"{RESET}"
    )
    print(
        f"  {DIM}Road: 100 m long × 10 m wide  "
        f"│  Microphones: {NUM_PAIRS * 2} ({NUM_PAIRS} stereo pairs)  "
        f"│  Sound speed: {SOUND_SPEED:.0f} m/s  "
        f"│  Vehicles: {n_vehicles}{RESET}"
    )
    _divider()


def _print_pair_table(pair_results: list, threshold: float = 85.0):
    """Print the full 10-pair table — idle rows are dimmed, active rows are coloured."""
    W = 110
    print(f"\n  {BOLD}{CYAN}  STEREO MIC PAIR ARRAY"
          f"  {DIM}(each pair: Left @ x=-1 m  ◄══════════►  Right @ x=11 m){RESET}")
    print(f"{DIM}{'─' * W}{RESET}")
    print(
        f"  {BOLD}{YELLOW}"
        f"{'Pair':<6}{'Zone Y':>8}{'Left Mic':>12}{'Right Mic':>12}"
        f"{'L dB':>9}{'R dB':>9}"
        f"{'TDOA (ms)':>12}{'Est. X (m)':>13}{'Vehicle':>10}{'  Status'}"
        f"{RESET}"
    )
    print(f"{DIM}{'─' * W}{RESET}")

    for pr in pair_results:
        if not pr["active"]:
            print(
                f"  {DIM}P{pr['pair_id']:02d}"
                f"   {pr['y_center']:>5.0f} m"
                f"   ({pr['left_pos'][0]:.0f},{pr['left_pos'][1]:.0f})"
                f"   ({pr['right_pos'][0]:.0f},{pr['right_pos'][1]:.0f})"
                f"{'—':>9}{'—':>9}{'—':>12}{'—':>13}{'—':>10}"
                f"  ○ idle{RESET}"
            )
        else:
            db    = pr["noise_db"]
            viol  = db > threshold
            col   = RED if viol else (YELLOW if db > 75 else GREEN)
            tdoa_ms = pr["delay_s"] * 1000.0
            status  = f"{RED}⚠ VIOLATION{RESET}" if viol else f"{GREEN}● ACTIVE{RESET}"
            vid     = f"#{pr['vehicle_id']}" if pr.get("vehicle_id") else "—"
            print(
                f"  {col}{BOLD}P{pr['pair_id']:02d}{RESET}"
                f"   {CYAN}{pr['y_center']:>5.0f} m{RESET}"
                f"   {DIM}({pr['left_pos'][0]:.0f},{pr['left_pos'][1]:.0f}){RESET}"
                f"   {DIM}({pr['right_pos'][0]:.0f},{pr['right_pos'][1]:.0f}){RESET}"
                f"  {col}{pr['spl_left']:>7.1f}{RESET}"
                f"  {col}{pr['spl_right']:>7.1f}{RESET}"
                f"  {MAGENTA}{tdoa_ms:>+9.3f} ms{RESET}"
                f"  {BOLD}{CYAN}x={pr['estimated_x']:>5.2f} m{RESET}"
                f"  {YELLOW}{vid:>8}{RESET}"
                f"  {status}"
            )
    print(f"{DIM}{'─' * W}{RESET}")


def _print_detections(pair_results: list, dom_freq: float, threshold: float = 85.0):
    """Summary block: one line per active pair describing its detection."""
    active = [pr for pr in pair_results if pr["active"]]
    if not active:
        print(f"\n  {DIM}  No vehicles in any mic zone this tick.{RESET}")
        return

    print(f"\n  {BOLD}{BLUE}  ACTIVE PAIR DETECTIONS"
          f"  {DIM}(GCC-PHAT per pair  |  f₀ ≈ {dom_freq:.1f} Hz){RESET}")
    print(f"{DIM}{'─' * 100}{RESET}")
    for pr in active:
        viol = pr["noise_db"] > threshold
        col  = RED if viol else GREEN
        tag  = "⚠ VIOLATION" if viol else "OK"
        print(
            f"  {col}{BOLD}Pair P{pr['pair_id']:02d}{RESET}"
            f"  y={pr['y_center']:.0f} m zone  →"
            f"  {BOLD}Car at x = {pr['estimated_x']:.2f} m{RESET}"
            f"  {DIM}(TDOA = {pr['delay_m']:+.3f} m){RESET}"
            f"  {DIM}SPL avg {pr['spl_avg']:.1f} dB{RESET}"
            f"  {DIM}Source: {pr.get('vehicle_plate','')}  {pr['noise_db']:.1f} dB{RESET}"
            f"  {col}{BOLD}{tag}{RESET}"
        )
    print(f"{DIM}{'─' * 100}{RESET}")


def _print_vehicle_states(active_cars):
    """Show all vehicles currently on the road."""
    if not active_cars:
        return
    print(f"\n  {BOLD}{WHITE}  VEHICLES ON ROAD{RESET}")
    print(f"{DIM}{'─' * 90}{RESET}")
    for v in active_cars:
        db_col = RED if v.noise_db > 85 else (YELLOW if v.noise_db > 75 else GREEN)
        print(
            f"    {CYAN}#{v.track_id:<6}{RESET}"
            f"  {YELLOW}{v.plate:<14}{RESET}"
            f"  pos=({v.x:.1f}, {v.y:.1f}) m"
            f"  speed={v.speed:.1f} m/s"
            f"  RPM={v.engine_rpm:.0f}"
            f"  {db_col}dB={v.noise_db:.1f}{RESET}"
        )
    print(f"{DIM}{'─' * 90}{RESET}")


# ─── OpenCV visualization ─────────────────────────────────────────────────────
VIS_W, VIS_H  = 700, 880
ROAD_LEFT_PX  = 220
ROAD_RIGHT_PX = 460
ROAD_Y_TOP    = 40
ROAD_Y_BOT    = 840
PIXELS_PER_M  = (ROAD_Y_BOT - ROAD_Y_TOP) / 100.0

# mic X pixel positions (just outside the road)
MIC_L_PX = ROAD_LEFT_PX  - 30
MIC_R_PX = ROAD_RIGHT_PX + 30

# Colours (BGR)
C_BG       = (12,  14,  18)
C_ROAD     = (38,  40,  46)
C_LANE     = (190, 170,  45)
C_MIC_IDLE = (50,  90,  50)      # dim green
C_MIC_ACT  = (40, 230,  40)      # bright green
C_MIC_VIOL = (30,  30, 220)      # red
C_BEAM     = (40, 160,  40)      # connecting line between active pair
C_BEAM_DIM = (25,  45,  25)      # dim beam for idle pairs
C_CAR_OK   = (50, 230,  50)
C_CAR_VIO  = (30,  30, 220)
C_PIN      = (0,  200, 255)      # x-position pin colour
C_TEXT     = (200, 220, 240)
C_ZONE     = (30,  60,  30)      # zone highlight


def _y_to_px(y_m: float) -> int:
    return int(ROAD_Y_BOT - y_m * PIXELS_PER_M)


def _x_to_px(x_m: float) -> int:
    return int(ROAD_LEFT_PX + (x_m / 10.0) * (ROAD_RIGHT_PX - ROAD_LEFT_PX))


def _draw_vis(active_cars, pair_results, tick, threshold=85.0):
    frame = np.full((VIS_H, VIS_W, 3), C_BG, dtype=np.uint8)

    # ── Road ──────────────────────────────────────────────────────────────────
    cv2.rectangle(frame, (ROAD_LEFT_PX, ROAD_Y_TOP),
                  (ROAD_RIGHT_PX, ROAD_Y_BOT), C_ROAD, -1)
    cx_px = (ROAD_LEFT_PX + ROAD_RIGHT_PX) // 2
    for y in range(ROAD_Y_TOP, ROAD_Y_BOT, 28):
        cv2.line(frame, (cx_px, y), (cx_px, y + 14), C_LANE, 2)
    cv2.line(frame, (ROAD_LEFT_PX,  ROAD_Y_TOP), (ROAD_LEFT_PX,  ROAD_Y_BOT), (90, 90, 110), 2)
    cv2.line(frame, (ROAD_RIGHT_PX, ROAD_Y_TOP), (ROAD_RIGHT_PX, ROAD_Y_BOT), (90, 90, 110), 2)

    # ── Mic pairs ─────────────────────────────────────────────────────────────
    pr_by_id = {pr["pair_id"]: pr for pr in pair_results}
    for pair in MIC_PAIRS:
        pid = pair["pair_id"]
        py  = _y_to_px(pair["y_center"])
        pr  = pr_by_id.get(pid, {})
        active = pr.get("active", False)
        viol   = active and pr.get("noise_db", 0) > threshold

        mic_col  = C_MIC_VIOL if viol else (C_MIC_ACT if active else C_MIC_IDLE)
        r_inner  = 8  if active else 5
        r_outer  = 14 if active else 8

        # ── Zone highlight when active ────────────────────────────────────────
        if active:
            zone_h = int(7.0 * PIXELS_PER_M)  # ACTIVATION_RADIUS in pixels
            overlay_y1 = max(ROAD_Y_TOP, py - zone_h)
            overlay_y2 = min(ROAD_Y_BOT, py + zone_h)
            overlay = frame[overlay_y1:overlay_y2, ROAD_LEFT_PX:ROAD_RIGHT_PX].copy()
            zone_color = np.full_like(overlay, (20, 50, 25) if not viol else (25, 20, 50))
            cv2.addWeighted(overlay, 0.6, zone_color, 0.4, 0,
                            frame[overlay_y1:overlay_y2, ROAD_LEFT_PX:ROAD_RIGHT_PX])

        # ── Connecting beam between the pair ──────────────────────────────────
        beam_col = C_MIC_VIOL if viol else (C_BEAM if active else C_BEAM_DIM)
        thickness = 2 if active else 1
        if active:
            # Draw dashed bright beam
            seg_len = 12
            for sx in range(MIC_L_PX, MIC_R_PX, seg_len * 2):
                ex = min(sx + seg_len, MIC_R_PX)
                cv2.line(frame, (sx, py), (ex, py), beam_col, thickness)
        else:
            # Solid dim line — always visible
            cv2.line(frame, (MIC_L_PX, py), (MIC_R_PX, py), C_BEAM_DIM, 1)

        # ── Left mic ─────────────────────────────────────────────────────────
        cv2.circle(frame, (MIC_L_PX, py), r_outer, mic_col, 1)
        cv2.circle(frame, (MIC_L_PX, py), r_inner, mic_col, -1)
        cv2.putText(frame, "L", (MIC_L_PX - 3, py + 3),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.25, (0, 0, 0), 1, cv2.LINE_AA)

        # ── Right mic ────────────────────────────────────────────────────────
        cv2.circle(frame, (MIC_R_PX, py), r_outer, mic_col, 1)
        cv2.circle(frame, (MIC_R_PX, py), r_inner, mic_col, -1)
        cv2.putText(frame, "R", (MIC_R_PX - 3, py + 3),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.25, (0, 0, 0), 1, cv2.LINE_AA)

        # ── Pair label ────────────────────────────────────────────────────────
        lbl_col = mic_col if active else (60, 100, 60)
        cv2.putText(frame, f"P{pid:02d}", (MIC_L_PX - 42, py + 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.32, lbl_col, 1, cv2.LINE_AA)
        # Y position label on the right
        cv2.putText(frame, f"{pair['y_center']:.0f}m", (MIC_R_PX + 18, py + 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.28, lbl_col, 1, cv2.LINE_AA)

        # ── Active pair: draw estimated x-position pin on the beam ────────────
        if active and pr.get("estimated_x") is not None:
            ex_px = max(ROAD_LEFT_PX, min(ROAD_RIGHT_PX, _x_to_px(pr["estimated_x"])))
            # Pin line + circle
            cv2.line(frame, (ex_px, py - 12), (ex_px, py + 12), C_PIN, 2)
            cv2.circle(frame, (ex_px, py), 6, C_PIN, -1)
            cv2.circle(frame, (ex_px, py), 3, (0, 0, 0), -1)
            # x label
            cv2.putText(frame, f"x={pr['estimated_x']:.1f}m",
                        (ex_px - 14, py - 16),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.28, C_PIN, 1, cv2.LINE_AA)

            # Animated pulse ring on active pair
            pulse_r = 16 + int(6 * abs(np.sin(tick * 0.4 + pid)))
            cv2.circle(frame, (ex_px, py), pulse_r, C_PIN, 1)

    # ── Vehicles ──────────────────────────────────────────────────────────────
    for v in active_cars:
        vx_px = _x_to_px(v.x)
        vy_px = _y_to_px(v.y)
        viol  = v.noise_db > threshold
        col   = C_CAR_VIO if viol else C_CAR_OK
        # Car body
        cv2.rectangle(frame, (vx_px - 14, vy_px - 22), (vx_px + 14, vy_px + 22), col, -1)
        # Windshield
        cv2.rectangle(frame, (vx_px - 9,  vy_px - 16), (vx_px + 9,  vy_px - 4),  (20, 20, 30), -1)
        # Headlights
        cv2.circle(frame, (vx_px - 9, vy_px - 20), 3, (220, 240, 255), -1)
        cv2.circle(frame, (vx_px + 9, vy_px - 20), 3, (220, 240, 255), -1)
        if viol:
            cv2.circle(frame, (vx_px, vy_px), 30, C_CAR_VIO, 2)
        cv2.putText(frame, f"#{v.track_id} {v.noise_db:.0f}dB",
                    (vx_px - 22, vy_px - 28),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.30, (255, 230, 80), 1, cv2.LINE_AA)

    # ── HUD ───────────────────────────────────────────────────────────────────
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    cv2.putText(frame, f"System B — Per-Pair TDOA Localization | Tick #{tick}",
                (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.38, C_TEXT, 1, cv2.LINE_AA)
    cv2.putText(frame, f"{ts}  |  {NUM_PAIRS} independent stereo pairs  |  GCC-PHAT",
                (6, 36), cv2.FONT_HERSHEY_SIMPLEX, 0.32, (110, 120, 140), 1, cv2.LINE_AA)

    # ── Legend ────────────────────────────────────────────────────────────────
    ly = VIS_H - 72
    for lbl, col in [("Car OK", C_CAR_OK), ("VIOLATION", C_CAR_VIO),
                     ("Mic active", C_MIC_ACT), ("Mic idle", C_MIC_IDLE),
                     ("Est. X pos", C_PIN)]:
        cv2.circle(frame, (8, ly), 4, col, -1)
        cv2.putText(frame, lbl, (16, ly + 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.26, col, 1, cv2.LINE_AA)
        ly += 14

    return frame


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="System B — Acoustic Localization")
    parser.add_argument("--no-window", action="store_true", dest="no_window",
                        help="Terminal only — suppress OpenCV window")
    parser.add_argument("--fps",       type=int,   default=10,  help="Ticks per second (default 10)")
    parser.add_argument("--max-cars",  type=int,   default=3,   help="Max simultaneous vehicles")
    parser.add_argument("--threshold", type=float, default=85.0,help="Noise threshold dB")
    args = parser.parse_args()

    fps       = args.fps
    dt        = 1.0 / fps
    threshold = args.threshold

    manager        = VehicleManager(max_vehicles=args.max_cars)
    acoustic_engine = AcousticEngine()

    tick    = 0
    t_start = time.perf_counter()

    print(f"\n{BOLD}{MAGENTA}  ┌─────────────────────────────────────────────────────────┐")
    print(f"  │   SYSTEM B — Independent Per-Pair TDOA Localization    │")
    print(f"  │   {NUM_PAIRS} stereo pairs  |  each pair works independently      │")
    print(f"  │   Each pair: Left mic ◄══════════► Right mic           │")
    print(f"  │   Activates ONLY when a car enters the pair's zone     │")
    print(f"  │   Physics: GCC-PHAT per pair  |  x = (TDOA·c + 10)/2  │")
    print(f"  │   Press  q  in OpenCV window to quit                   │")
    print(f"  └─────────────────────────────────────────────────────────┘{RESET}\n")
    time.sleep(1.0)

    try:
        while True:
            t0 = time.perf_counter()
            tick += 1
            elapsed = t0 - t_start

            # ── Update vehicle simulation ──────────────────────────────────────
            manager.update(dt)
            active_cars = manager.get_active()

            # ── Run acoustic engine (only VIOLATOR cars produce sound) ─────────
            noisy_cars = [v for v in active_cars if v.noise_db > threshold]
            result = acoustic_engine.tick(noisy_cars)

            pair_results = result["pair_results"]
            dom_freq     = result["dominant_freq"]

            # ── Terminal output ────────────────────────────────────────────────
            _clear()
            _print_header(tick, elapsed, len(active_cars))
            _print_pair_table(pair_results, threshold)
            _print_detections(pair_results, dom_freq, threshold)
            _print_vehicle_states(active_cars)
            _divider(char="═", width=110, color=DIM)

            # ── OpenCV window ──────────────────────────────────────────────────
            if not args.no_window:
                vis = _draw_vis(active_cars, pair_results, tick, threshold)
                cv2.imshow("System B — Per-Pair TDOA Localization", vis)
                key = cv2.waitKey(1) & 0xFF
                if key == ord("q"):
                    break

            # ── Pace to requested FPS ──────────────────────────────────────────
            elapsed_tick = time.perf_counter() - t0
            sleep_ms = max(0, dt - elapsed_tick)
            time.sleep(sleep_ms)

    except KeyboardInterrupt:
        print(f"\n{YELLOW}  Interrupted by user.{RESET}")
    finally:
        cv2.destroyAllWindows()
        print(f"\n{MAGENTA}  Session Summary:{RESET}")
        print(f"    Total ticks      : {tick}")
        print(f"    Total time       : {time.perf_counter() - t_start:.1f} s")
        print(f"    Mic pairs active : {NUM_PAIRS}")
        print()


if __name__ == "__main__":
    main()
