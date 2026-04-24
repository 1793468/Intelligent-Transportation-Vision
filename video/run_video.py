"""
run_video.py — System A: Real-Time Vehicle Detection
======================================================
Modes:

  python run_video.py                    # Simulation (virtual road, no camera)
  python run_video.py --camera           # Live webcam  → YOLO vehicle detection
  python run_video.py --video PATH.mp4   # Video file   → YOLO vehicle detection

When --video or --camera is used:
  • YOLOv8 detects cars, trucks, buses, motorcycles in every frame.
  • Each detected vehicle is shown in the OpenCV window with a bounding box.
  • A compact terminal table is printed every N frames showing:
      Frame | Vehicle ID | Class | Confidence | Position (px) | Size (px)

Press 'q' in the OpenCV window or Ctrl+C to quit.
"""

import sys
import os
import time
import argparse
import datetime
import threading
import queue

import cv2
import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "audio")))
from vehicle       import VehicleManager
from road_renderer import RoadRenderer

# ── ANSI colours ──────────────────────────────────────────────────────────────
RESET   = "\033[0m";  BOLD   = "\033[1m";   CYAN  = "\033[96m"
GREEN   = "\033[92m"; YELLOW = "\033[93m";  RED   = "\033[91m"
MAGENTA = "\033[95m"; DIM    = "\033[2m";   WHITE = "\033[97m"

if sys.platform == "win32":
    import ctypes, io
    ctypes.windll.kernel32.SetConsoleMode(
        ctypes.windll.kernel32.GetStdHandle(-11), 7)
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

# ── YOLO vehicle class IDs (COCO) ─────────────────────────────────────────────
VEHICLE_CLASSES = {2: "Car", 3: "Motorcycle", 5: "Bus", 7: "Truck"}

# Colours per class (BGR)
CLASS_COLORS = {
    "Car":        (0,  220,  80),
    "Truck":      (0,  160, 255),
    "Bus":        (255, 140,  0),
    "Motorcycle": (200,   0, 255),
}


# ─── Screen size ──────────────────────────────────────────────────────────────
def _get_screen_size():
    try:
        import ctypes
        u = ctypes.windll.user32
        return u.GetSystemMetrics(0), u.GetSystemMetrics(1)
    except Exception:
        return 1920, 1080


# ─── Terminal helpers ─────────────────────────────────────────────────────────
def _clear():
    # Use ANSI escape to move cursor to top-left instead of spawning a subprocess.
    # This avoids the ~30 ms subprocess overhead that caused video stutter.
    sys.stdout.write("\033[H\033[J")
    sys.stdout.flush()

def _div(c="═", w=90, col=CYAN):
    print(f"{col}{c*w}{RESET}")

# ─── Background terminal printer ──────────────────────────────────────────────
class TerminalPrinter(threading.Thread):
    """Daemon thread that prints terminal output without blocking the video loop."""

    def __init__(self):
        super().__init__(daemon=True)
        self._q: queue.Queue = queue.Queue(maxsize=4)  # drop old frames if backed up
        self.start()

    def submit(self, frame_no, fps, detections, source_label):
        """Non-blocking put — drop silently if the queue is full."""
        try:
            self._q.put_nowait((frame_no, fps, detections, source_label))
        except queue.Full:
            pass   # video loop never waits

    def run(self):
        while True:
            item = self._q.get()
            if item is None:
                break
            _print_detection_table(*item)

    def stop(self):
        self._q.put(None)


def _print_detection_table(frame_no, fps, detections, source_label):
    """Print a clean terminal table of detected vehicles."""
    _clear()
    _div()
    ts = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
    print(f"{BOLD}{CYAN}  VEHICLE DETECTION  {DIM}│{RESET}{BOLD}{CYAN}"
          f"  Frame #{frame_no:<6d}{DIM}│{RESET}{BOLD}{CYAN}"
          f"  {fps:.1f} FPS  {DIM}│{RESET}{BOLD}{CYAN}  {ts}  "
          f"{DIM}│{RESET}{BOLD}{CYAN}  {source_label}{RESET}")
    _div()

    if not detections:
        print(f"\n  {DIM}  — No vehicles detected in this frame —{RESET}\n")
        _div(c="═", col=DIM)
        return

    # Header
    _div(c="─", w=90, col=DIM)
    print(f"  {BOLD}{YELLOW}"
          f"{'ID':<6}{'Class':<14}{'Conf':>6}  "
          f"{'Centre (px)':<18}{'Size (px)':<18}{'Lane est.'}{RESET}")
    _div(c="─", w=90, col=DIM)

    for d in detections:
        cls   = d["class"]
        col   = GREEN if cls == "Car" else (YELLOW if cls == "Truck" else CYAN)
        cx, cy = d["centre"]
        w_, h_ = d["size"]
        conf   = d["conf"]
        vid_id = d.get("id", "?")
        lane   = d.get("lane", "—")
        print(f"  {WHITE}{str(vid_id):<6}{RESET}"
              f"{col}{cls:<14}{RESET}"
              f"{MAGENTA}{conf:>5.1f}%{RESET}  "
              f"({cx:>4},{cy:>4})        "
              f"{w_:>4}x{h_:<4}        "
              f"{lane}")

    _div(c="─", w=90, col=DIM)
    print(f"  {BOLD}Total detected: {GREEN}{len(detections)}{RESET}")
    _div(c="═", col=DIM)


# ─── Draw bounding boxes on frame ─────────────────────────────────────────────
def _draw_detections(frame, detections, frame_no, fps, source_label):
    h, w = frame.shape[:2]

    # HUD bar
    overlay = frame.copy()
    cv2.rectangle(overlay, (0, 0), (w, 44), (10, 12, 18), -1)
    cv2.addWeighted(overlay, 0.8, frame, 0.2, 0, frame)

    ts = datetime.datetime.now().strftime("%H:%M:%S")
    cv2.putText(frame,
                f"System A — Vehicle Detection  |  {source_label}  |  {ts}",
                (8, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 200, 220), 1, cv2.LINE_AA)
    cv2.putText(frame,
                f"Frame #{frame_no}  |  {fps:.1f} FPS  |  Detected: {len(detections)}",
                (8, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (110, 120, 140), 1, cv2.LINE_AA)

    for d in detections:
        x1, y1, x2, y2 = d["box"]
        cls   = d["class"]
        conf  = d["conf"]
        vid_id = d.get("id", "")
        color = CLASS_COLORS.get(cls, (200, 200, 200))

        # Bounding box
        cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)

        # Label background
        label = f"#{vid_id} {cls} {conf:.0f}%"
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.42, 1)
        lx1, ly1 = x1, max(0, y1 - th - 6)
        cv2.rectangle(frame, (lx1, ly1), (lx1 + tw + 6, ly1 + th + 6), color, -1)
        cv2.putText(frame, label, (lx1 + 3, ly1 + th + 2),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.42, (0, 0, 0), 1, cv2.LINE_AA)

        # Centre dot
        cx, cy = d["centre"]
        cv2.circle(frame, (cx, cy), 4, color, -1)

    return frame


# ─── Lane estimator (based on x-position within frame width) ──────────────────
def _estimate_lane(cx, frame_w):
    thirds = frame_w / 3
    if cx < thirds:
        return "Left lane"
    elif cx < 2 * thirds:
        return "Centre lane"
    else:
        return "Right lane"


# ─── Simulation overlay (used when no real video) ─────────────────────────────
BBOX_NORMAL    = (0, 230, 60)
BBOX_VIOLATION = (30, 30, 220)

def _draw_sim_overlay(frame, active_cars, renderer, noise_map, threshold=85.0):
    for v in active_cars:
        v_y_px = renderer.height - int(v.y * renderer.pixels_per_meter)
        lo = renderer.road_w_pixels // 4
        v_x_px = renderer.road_x_start + (lo * 3 if v.x > 5 else lo)
        car_w, car_l = 64, 116
        x1 = max(0, v_x_px - car_w // 2); y1 = max(0, v_y_px - car_l // 2)
        x2 = min(renderer.width, v_x_px + car_w // 2)
        y2 = min(renderer.height, v_y_px + car_l // 2)
        db   = noise_map.get(v.track_id, v.noise_db)
        viol = db > threshold
        col  = BBOX_VIOLATION if viol else BBOX_NORMAL
        cv2.rectangle(frame, (x1, y1), (x2, y2), col, 2)
        cv2.putText(frame, f"#{v.track_id}  {db:.1f}dB",
                    (x1, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.38,
                    (255, 230, 80), 1, cv2.LINE_AA)
        cv2.putText(frame, v.plate, (x1, y1 - 18),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 255, 255), 1, cv2.LINE_AA)
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    cv2.putText(frame, f"System A — Simulation | {ts}",
                (8, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (0, 200, 200), 1, cv2.LINE_AA)
    return frame


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="System A — Vehicle Detection")
    parser.add_argument("--camera",    action="store_true", help="Use webcam (index 0)")
    parser.add_argument("--video",     type=str, default=None, metavar="PATH",
                        help="Path to a video file (mp4, avi, mkv, …)")
    parser.add_argument("--no-window", action="store_true", dest="no_window")
    parser.add_argument("--fps",       type=int,   default=20)
    parser.add_argument("--max-cars",  type=int,   default=4)
    parser.add_argument("--threshold", type=float, default=85.0)
    parser.add_argument("--conf",      type=float, default=0.35,
                        help="YOLO confidence threshold (0–1, default 0.35)")
    parser.add_argument("--print-every", type=int, default=1, dest="print_every",
                        help="Print terminal table every N frames (default: every frame)")
    parser.add_argument("--skip",        type=int, default=2,
                        help="Run YOLO every N frames, reuse boxes in between (default: 2)")
    parser.add_argument("--no-loop",     action="store_true", dest="no_loop",
                        help="Stop when video ends instead of looping (default: stop)")
    args = parser.parse_args()

    threshold  = args.threshold
    screen_w, screen_h = _get_screen_size()

    real_video = bool(args.video or args.camera)

    source_label = (
        f"File: {os.path.basename(args.video)}" if args.video
        else "Webcam" if args.camera else "Simulation"
    )

    print(f"\n{BOLD}{CYAN}  System A — Vehicle Detection")
    print(f"  Source : {source_label}{RESET}\n")

    # ── Load YOLO (only for real video / camera) ──────────────────────────────
    yolo = None
    if real_video:
        print(f"{CYAN}  Loading YOLOv8n …{RESET}", end=" ", flush=True)
        try:
            from ultralytics import YOLO
            yolo = YOLO("yolov8n.pt")  # downloads automatically on first run
            print(f"{GREEN}ready{RESET}")
        except Exception as e:
            print(f"{RED}FAILED: {e}{RESET}")
            print(f"{YELLOW}  Falling back to simulation mode.{RESET}")
            real_video = False

    # ── Simulation objects (always created; used if real_video=False) ─────────
    manager  = VehicleManager(max_vehicles=args.max_cars)
    renderer = RoadRenderer()
    noise_map = {}

    frame_count   = 0
    vid_fps       = float(args.fps)
    vid_w = vid_h = 0
    last_detections = []          # cache last YOLO result for skipped frames

    # Background terminal printer (never blocks the video loop)
    printer = TerminalPrinter()

    # ── Open video / camera ───────────────────────────────────────────────────
    cap = None
    if args.video:
        cap = cv2.VideoCapture(args.video)
        if not cap.isOpened():
            print(f"{RED}  Could not open: {args.video}{RESET}")
            cap = None; real_video = False
        else:
            f = cap.get(cv2.CAP_PROP_FPS)
            if f and f > 0:
                vid_fps = f
            vid_w    = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            vid_h    = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            n_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            total_dur = n_frames / vid_fps if vid_fps else 0
            print(f"{GREEN}  Video: {vid_w}x{vid_h}  {vid_fps:.1f} FPS  "
                  f"{total_dur:.1f} s  ({n_frames} frames){RESET}")

    elif args.camera:
        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            print(f"{YELLOW}  Webcam not found — using simulation.{RESET}")
            cap = None; real_video = False
        else:
            vid_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            vid_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            print(f"{GREEN}  Webcam: {vid_w}x{vid_h}{RESET}")

    # ── Display window size (fit screen, preserve aspect ratio) ──────────────
    if vid_w > 0 and vid_h > 0:
        max_w = int(screen_w * 0.92)
        max_h = int(screen_h * 0.88)
        scale = min(max_w / vid_w, max_h / vid_h, 1.0)
        disp_w = max(1, int(vid_w * scale))
        disp_h = max(1, int(vid_h * scale))
    else:
        disp_w = renderer.width
        disp_h = renderer.height
        scale  = 1.0

    dt = 1.0 / max(vid_fps, 1.0)

    if not args.no_window:
        cv2.namedWindow("System A", cv2.WINDOW_NORMAL)
        cv2.resizeWindow("System A", disp_w, disp_h)

    t_prev = time.perf_counter()
    time.sleep(0.2)

    print(f"\n{DIM}  Press 'q' to quit.{RESET}\n")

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
                    # Video ended — stop (no loop)
                    print(f"\n{CYAN}  Video finished at frame #{frame_count}.{RESET}")
                    break
            else:
                manager.update(dt)
                active_cars = manager.get_active()
                frame = renderer.draw_frame(active_cars)
                for v in active_cars:
                    noise_map[v.track_id] = v.noise_db

            # ── YOLO detection (real video / camera) ──────────────────────────
            if real_video and yolo is not None:
                run_yolo = (frame_count % max(1, args.skip) == 0)

                if run_yolo:
                    results = yolo.track(
                        frame,
                        persist=True,
                        conf=args.conf,
                        classes=list(VEHICLE_CLASSES.keys()),
                        verbose=False,
                    )
                    detections = []
                    if results and results[0].boxes is not None:
                        boxes  = results[0].boxes
                        h_f, w_f = frame.shape[:2]
                        for i, box in enumerate(boxes):
                            cls_id = int(box.cls[0])
                            if cls_id not in VEHICLE_CLASSES:
                                continue
                            conf_v  = float(box.conf[0]) * 100.0
                            x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                            cx, cy  = (x1 + x2) // 2, (y1 + y2) // 2
                            bw, bh  = x2 - x1, y2 - y1
                            vid_id  = int(box.id[0]) if box.id is not None else i + 1
                            cls_name = VEHICLE_CLASSES[cls_id]
                            lane    = _estimate_lane(cx, w_f)
                            detections.append({
                                "id"    : vid_id,
                                "class" : cls_name,
                                "conf"  : conf_v,
                                "box"   : (x1, y1, x2, y2),
                                "centre": (cx, cy),
                                "size"  : (bw, bh),
                                "lane"  : lane,
                            })
                    last_detections = detections
                else:
                    detections = last_detections   # reuse previous frame's boxes

                # Terminal table (every N frames) — non-blocking
                if frame_count % args.print_every == 0:
                    printer.submit(frame_count, actual_fps, detections, source_label)

                # Draw on frame
                if not args.no_window:
                    vis = _draw_detections(
                        frame.copy(), detections, frame_count,
                        actual_fps, source_label)
                    if scale < 1.0:
                        vis = cv2.resize(vis, (disp_w, disp_h),
                                         interpolation=cv2.INTER_AREA)
                    cv2.imshow("System A", vis)

            else:
                # ── Simulation terminal ────────────────────────────────────────
                _clear()
                print(f"{CYAN}  Frame #{frame_count}  |  {actual_fps:.1f} FPS  "
                      f"|  Vehicles: {len(active_cars)}{RESET}")
                for v in active_cars:
                    col = RED if v.noise_db > threshold else GREEN
                    print(f"    {CYAN}#{v.track_id:<6}{RESET}  "
                          f"{YELLOW}{v.plate:<14}{RESET}"
                          f"  pos=({v.x:.1f},{v.y:.1f})m  "
                          f"speed={v.speed:.1f}m/s  "
                          f"{col}dB={v.noise_db:.1f}{RESET}")

                if not args.no_window:
                    vis = _draw_sim_overlay(
                        frame.copy(), active_cars, renderer, noise_map, threshold)
                    cv2.imshow("System A", vis)

            # ── Key handler ───────────────────────────────────────────────────
            if not args.no_window:
                # Real video: waitKey=1 (don't throttle — YOLO sets the pace)
                # Simulation: throttle to target FPS
                wait_ms = 1 if real_video else max(1, int(dt * 1000))
                if cv2.waitKey(wait_ms) & 0xFF == ord("q"):
                    break
            else:
                if not real_video:
                    time.sleep(dt)

    except KeyboardInterrupt:
        print(f"\n{YELLOW}  Interrupted.{RESET}")
    finally:
        printer.stop()
        if cap:
            cap.release()
        cv2.destroyAllWindows()
        print(f"\n{CYAN}  Done. Total frames processed: {frame_count}{RESET}")


if __name__ == "__main__":
    main()
