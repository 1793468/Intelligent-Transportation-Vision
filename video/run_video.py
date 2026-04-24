"""
run_video.py — System A: Real-Time Vehicle Detection (Vision Only)
==================================================================
Run with:  python run_video.py
           python run_video.py --camera      (use real webcam instead of sim)
           python run_video.py --no-window   (terminal only, no OpenCV window)

Every frame, ALL active vehicles are printed to the terminal with full data.
Press 'q' in the OpenCV window or Ctrl+C to quit.
"""

import sys
import os
import time
import argparse
import datetime

import cv2
import numpy as np

# ── project imports (shared modules are in the parent directory) ───────────────
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from vehicle     import VehicleManager
from road_renderer import RoadRenderer
from ocr_module  import PlateOCR, get_vehicle_list
from plate_gen   import generate_plate_image
from tracker     import VehicleTracker

# ── ANSI colours (work on Windows 10+ with VT mode) ───────────────────────────
RESET   = "\033[0m"
BOLD    = "\033[1m"
CYAN    = "\033[96m"
GREEN   = "\033[92m"
YELLOW  = "\033[93m"
RED     = "\033[91m"
MAGENTA = "\033[95m"
DIM     = "\033[2m"
WHITE   = "\033[97m"

# Enable VT-100 and UTF-8 output on Windows
if sys.platform == "win32":
    import ctypes, io
    kernel32 = ctypes.windll.kernel32
    kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
    # Reconfigure stdout/stderr to UTF-8 so box-drawing chars print correctly
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")


# ─── Terminal helpers ─────────────────────────────────────────────────────────
def _clear():
    os.system("cls" if sys.platform == "win32" else "clear")


def _divider(char="═", width=80, color=CYAN):
    print(f"{color}{char * width}{RESET}")


def _row_sep(width=80):
    print(f"{DIM}{'─' * width}{RESET}")


def _header(frame_no: int, fps: float, active: int, total: int, violations: int):
    _divider()
    ts = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
    print(
        f"{BOLD}{CYAN}  REAL-TIME VIDEO DETECTION "
        f"{DIM}│{RESET}{BOLD}{CYAN}  Frame #{frame_no:<6d}"
        f"{DIM}│{RESET}{BOLD}{CYAN}  FPS: {fps:.1f}"
        f"{DIM}│{RESET}{BOLD}{CYAN}  {ts}{RESET}"
    )
    _divider()
    print(
        f"  {GREEN}Active Vehicles: {BOLD}{active}{RESET}"
        f"  {DIM}│{RESET}  {YELLOW}Total Detected: {BOLD}{total}{RESET}"
        f"  {DIM}│{RESET}  {RED}Violations: {BOLD}{violations}{RESET}"
    )
    _divider(char="─", color=DIM)


def _table_header():
    h = (
        f"  {BOLD}{YELLOW}"
        f"{'Track ID':<10}"
        f"{'Plate':<14}"
        f"{'Lane':<7}"
        f"{'Pos Y (m)':<12}"
        f"{'Speed (m/s)':<14}"
        f"{'Noise (dB)':<13}"
        f"{'Frames':<10}"
        f"{'Status':<12}"
        f"{RESET}"
    )
    print(h)
    _row_sep()


def _table_row(v_dict: dict, noise_db: float, frames: int):
    status_color = RED    if noise_db > 85.0 else GREEN
    status_text  = "⚠ VIOLATION" if noise_db > 85.0 else "✓ OK"
    lane = "Left " if v_dict.get("pixel_x", 0) < 150 else "Right"
    print(
        f"  {CYAN}#{v_dict['track_id']:<9}{RESET}"
        f"{YELLOW}{v_dict['plate']:<14}{RESET}"
        f"{DIM}{lane:<7}{RESET}"
        f"{WHITE}{v_dict['position_y']:>7.1f} m    {RESET}"
        f"{WHITE}{v_dict['speed']:>9.2f} m/s   {RESET}"
        f"{status_color}{noise_db:>9.1f} dB  {RESET}"
        f"{DIM}{frames:<10}{RESET}"
        f"{status_color}{BOLD}{status_text}{RESET}"
    )


def _footer(ocr_plate: str, ocr_read: str, threshold: float = 85.0):
    _row_sep()
    print(
        f"  {DIM}dB Threshold: {YELLOW}{threshold:.0f} dB{RESET}"
        f"  {DIM}│{RESET}  {DIM}OCR Ground Truth: {YELLOW}{ocr_plate}{RESET}"
        f"  {DIM}│{RESET}  {DIM}OCR Extracted: {CYAN}{ocr_read}{RESET}"
    )
    _divider(char="═", color=DIM)


# ─── OpenCV helpers ───────────────────────────────────────────────────────────
BBOX_NORMAL    = (0, 230, 60)        # dark green
BBOX_VIOLATION = (30, 30, 220)       # red
LABEL_BG_VIOL  = (0, 0, 180)
LABEL_BG_NORM  = (0, 120, 30)


def _draw_overlay(frame: np.ndarray, active_cars, renderer, noise_map: dict):
    """Draw YOLO-style bounding boxes + info labels on frame."""
    for v in active_cars:
        v_y_px = renderer.height - int(v.y * renderer.pixels_per_meter)
        lane_offset = renderer.road_w_pixels // 4
        v_x_px = renderer.road_x_start + (lane_offset * 3 if v.x > 5 else lane_offset)

        car_w, car_l = 64, 116
        x1 = max(0, v_x_px - car_w // 2)
        y1 = max(0, v_y_px - car_l // 2)
        x2 = min(renderer.width,  v_x_px + car_w // 2)
        y2 = min(renderer.height, v_y_px + car_l // 2)

        db   = noise_map.get(v.track_id, v.noise_db)
        viol = db > 85.0
        col  = BBOX_VIOLATION if viol else BBOX_NORMAL

        # Bounding box
        cv2.rectangle(frame, (x1, y1), (x2, y2), col, 2)

        # Corner accents
        corner = 12
        for cx, cy in [(x1, y1), (x2, y1), (x1, y2), (x2, y2)]:
            dx = corner if cx == x1 else -corner
            dy = corner if cy == y1 else -corner
            cv2.line(frame, (cx, cy), (cx + dx, cy), col, 3)
            cv2.line(frame, (cx, cy), (cx, cy + dy), col, 3)

        # Label background
        label1 = f"#{v.track_id}  {db:.1f}dB"
        label2 = f"{v.plate}"
        lbl_bg = LABEL_BG_VIOL if viol else LABEL_BG_NORM
        for idx, lbl in enumerate([label1, label2]):
            ly_top = y1 - 36 + idx * 17
            (tw, th), _ = cv2.getTextSize(lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.42, 1)
            cv2.rectangle(frame, (x1, ly_top - th - 2), (x1 + tw + 4, ly_top + 3), lbl_bg, -1)
            cv2.putText(frame, lbl, (x1 + 2, ly_top), cv2.FONT_HERSHEY_SIMPLEX,
                        0.42, (255, 255, 255), 1, cv2.LINE_AA)

        # Violation flash ring
        if viol:
            cx_v, cy_v = (x1 + x2) // 2, (y1 + y2) // 2
            cv2.circle(frame, (cx_v, cy_v), 55, BBOX_VIOLATION, 2)
            cv2.putText(frame, f"VIOLATION {db:.1f} dB",
                        (x1 - 5, y1 - 42), cv2.FONT_HERSHEY_SIMPLEX,
                        0.45, (0, 0, 255), 2, cv2.LINE_AA)

    # HUD: top-left overlay
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    cv2.putText(frame, f"System A — Video Detection | {ts}",
                (8, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.45,
                (0, 200, 200), 1, cv2.LINE_AA)
    cv2.putText(frame, f"Vehicles: {len(active_cars)}  |  dB limit: 85",
                (8, 38), cv2.FONT_HERSHEY_SIMPLEX, 0.40,
                (150, 150, 150), 1, cv2.LINE_AA)
    return frame


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="System A — Real-Time Video Detection")
    parser.add_argument("--camera",    action="store_true", help="Use real webcam (index 0)")
    parser.add_argument("--video",     type=str, default=None, metavar="PATH",
                        help="Path to a video file to process (mp4, avi, mkv, …)")
    parser.add_argument("--no-window", action="store_true", dest="no_window",
                        help="Suppress OpenCV window (terminal only)")
    parser.add_argument("--fps",       type=int, default=20, help="Simulation FPS (default 20, ignored when --video is used)")
    parser.add_argument("--max-cars",  type=int, default=4,  help="Max simultaneous vehicles")
    parser.add_argument("--threshold", type=float, default=85.0, help="Noise threshold dB")
    args = parser.parse_args()

    fps      = args.fps
    dt       = 1.0 / fps
    max_cars = args.max_cars
    threshold = args.threshold

    # ── Simulation components ─────────────────────────────────────────────────
    manager  = VehicleManager(max_vehicles=max_cars)
    renderer = RoadRenderer()
    ocr      = PlateOCR()
    tracker  = VehicleTracker()

    frame_count     = 0
    total_detected  = 0
    violation_count = 0
    noise_map       = {}          # track_id → noise_db
    last_ocr_plate  = "—"
    last_ocr_read   = "—"
    t_prev          = time.perf_counter()

    source_label = (
        f"File: {os.path.basename(args.video)}" if args.video
        else "Webcam" if args.camera
        else "Simulation"
    )
    print(f"\n{BOLD}{CYAN}  ┌─────────────────────────────────────────────┐")
    print(f"  │   SYSTEM A — Real-Time Video Detection       │")
    print(f"  │   Source : {source_label:<34}│")
    print(f"  │   Press  q  in OpenCV window to quit         │")
    print(f"  │   Press  Ctrl+C  in terminal to quit         │")
    print(f"  └─────────────────────────────────────────────┘{RESET}\n")
    time.sleep(0.5)

    # ── Video / Camera source ─────────────────────────────────────────────────
    cap        = None
    video_loop = False   # True only for file input (loop when clip ends)

    if args.video:
        # ── User-supplied video file ──────────────────────────────────────────
        cap = cv2.VideoCapture(args.video)
        if not cap.isOpened():
            print(f"{RED}  ⚠  Could not open video file: {args.video}{RESET}")
            cap = None
        else:
            # Read FPS from file; fall back to args.fps if metadata is missing
            file_fps = cap.get(cv2.CAP_PROP_FPS)
            if file_fps and file_fps > 0:
                fps = file_fps
                dt  = 1.0 / fps
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration_s   = total_frames / fps if fps else 0
            print(f"{GREEN}  ✓  Video file: {args.video}{RESET}")
            print(f"{DIM}     {total_frames} frames  │  {fps:.1f} FPS  │  {duration_s:.1f} s  │  looping enabled{RESET}\n")
            video_loop = True

    elif args.camera:
        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            print(f"{RED}  ⚠  Could not open webcam — falling back to simulation.{RESET}")
            cap = None

    try:
        while True:
            t_now = time.perf_counter()
            actual_fps = 1.0 / max(t_now - t_prev, 1e-6)
            t_prev = t_now

            frame_count += 1

            # ── Get frame ─────────────────────────────────────────────────────
            if cap:
                ret, frame = cap.read()
                if not ret:
                    if video_loop:
                        # End of file → loop back to start
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ret, frame = cap.read()
                    if not ret:
                        break          # webcam disconnected or unrecoverable
                frame = cv2.resize(frame, (renderer.width, renderer.height))
                active_cars = []     # YOLO / acoustic data comes from the real video
            else:
                manager.update(dt)
                active_cars = manager.get_active()
                frame = renderer.draw_frame(active_cars)

            # Update noise map
            for v in active_cars:
                noise_map[v.track_id] = v.noise_db
                if v.noise_db > threshold:
                    violation_count += 1

            total_detected += len(active_cars)

            # ── YOLO simulation (or real YOLO on camera) ───────────────────────
            yolo_detections = []
            for v in active_cars:
                v_y_px = renderer.height - int(v.y * renderer.pixels_per_meter)
                lo = renderer.road_w_pixels // 4
                v_x_px = renderer.road_x_start + (lo * 3 if v.x > 5 else lo)
                car_w, car_l = 64, 116
                x1 = max(0, v_x_px - car_w // 2)
                y1 = max(0, v_y_px - car_l // 2)
                x2 = min(renderer.width, v_x_px + car_w // 2)
                y2 = min(renderer.height, v_y_px + car_l // 2)
                yolo_detections.append({
                    "track_id"  : v.track_id,
                    "plate"     : v.plate,
                    "bbox"      : [x1, y1, x2, y2],
                    "confidence": 0.95,
                    "class"     : "car",
                    "position_y": v.y,
                })

            # ── OCR (every 15 frames) ──────────────────────────────────────────
            if frame_count % 15 == 0 and active_cars:
                target = active_cars[0]
                plate_img = generate_plate_image(target.plate, width=120, height=50)
                last_ocr_plate = target.plate
                last_ocr_read  = ocr.read_plate(plate_img)

            # ── Tracker update ─────────────────────────────────────────────────
            vehicle_list  = get_vehicle_list(active_cars)
            tracked_list  = tracker.update(vehicle_list)

            # Build frames-tracked map
            frames_map = {v["track_id"]: v.get("frames_tracked", 0) for v in tracked_list}

            # ── Terminal output ────────────────────────────────────────────────
            _clear()
            v_count = sum(1 for v in active_cars if v.noise_db > threshold)
            _header(frame_count, actual_fps, len(active_cars),
                    total_detected, violation_count)

            if active_cars:
                _table_header()
                for v in active_cars:
                    row_dict = {
                        "track_id"  : v.track_id,
                        "plate"     : v.plate,
                        "pixel_x"   : int(v.x * 30),
                        "position_y": v.y,
                        "speed"     : v.speed,
                    }
                    _table_row(row_dict, v.noise_db, frames_map.get(v.track_id, 0))
            else:
                print(f"\n  {DIM}  — No vehicles on road —{RESET}\n")

            _footer(last_ocr_plate, last_ocr_read, threshold)

            # ── Print every vehicle's raw dict for complete data ───────────────
            print(f"\n  {DIM}Full structured data per vehicle:{RESET}")
            for v in tracked_list:
                v["noise_db"]  = noise_map.get(v["track_id"], 0.0)
                v["violation"] = v["noise_db"] > threshold
                print(f"    {DIM}{v}{RESET}")

            # ── OpenCV window ──────────────────────────────────────────────────
            if not args.no_window:
                vis = _draw_overlay(frame.copy(), active_cars, renderer, noise_map)
                cv2.imshow("System A — Real-Time Video Detection", vis)
                key = cv2.waitKey(max(1, int(dt * 1000))) & 0xFF
                if key == ord("q"):
                    break
            else:
                time.sleep(dt)

    except KeyboardInterrupt:
        print(f"\n{YELLOW}  Interrupted by user.{RESET}")
    finally:
        if cap:
            cap.release()
        cv2.destroyAllWindows()
        print(f"\n{CYAN}  Session Summary:{RESET}")
        print(f"    Frames processed : {frame_count}")
        print(f"    Total detections : {total_detected}")
        print(f"    Violations logged: {violation_count}")
        print(f"    Active tracks    : {tracker.get_track_count()}")
        print()


if __name__ == "__main__":
    main()
