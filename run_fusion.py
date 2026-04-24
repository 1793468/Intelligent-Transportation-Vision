"""
run_fusion.py  —  Video + Audio Fusion System
===============================================
Bridges YOLO video detections into the acoustic simulation.
Each real car detected on the LEFT side of the video becomes a
virtual sound source in the audio engine.

Usage:
  python run_fusion.py --video "path/to/traffic.mp4"

Two OpenCV windows open:
  • System A — Video Detection  (bounding boxes on real cars)
  • System B — Acoustic Localization  (mic pairs + TDOA pins)

One random vehicle is tagged as a noise violator (95 dB) for testing.
Press 'q' in either window or Ctrl+C to quit.
"""

import sys, os, time, argparse, datetime, threading, queue, random, math
import cv2
import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "audio")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "video")))
from acoustic_engine import (AcousticEngine, MIC_PAIRS, NUM_PAIRS,
                              SOUND_SPEED, ACTIVATION_RADIUS)

# ANSI
RESET="\033[0m"; BOLD="\033[1m"; CYAN="\033[96m"; GREEN="\033[92m"
YELLOW="\033[93m"; RED="\033[91m"; MAGENTA="\033[95m"; DIM="\033[2m"; WHITE="\033[97m"

if sys.platform == "win32":
    import ctypes, io
    ctypes.windll.kernel32.SetConsoleMode(ctypes.windll.kernel32.GetStdHandle(-11), 7)
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

VEHICLE_CLASSES = {2: "Car", 3: "Motorcycle", 5: "Bus", 7: "Truck"}
ROAD_LENGTH_M = 100.0
ROAD_WIDTH_M  = 10.0
LEFT_FRAC     = 0.42        # left side of frame ends at 42% of width


# ─── VirtualVehicle — matches vehicle.Vehicle interface ───────────────────────
class VirtualVehicle:
    def __init__(self, track_id, x_m, y_m, speed, noise_db, cls_name, is_violator):
        self.track_id = track_id
        self.x        = x_m
        self.y        = y_m
        self.speed    = speed
        self.noise_db = 95.0 if is_violator else noise_db
        self.plate    = f"V-{track_id:04d}"
        self.color    = (30, 30, 220) if is_violator else (50, 230, 50)
        self.active   = True

    @property
    def engine_rpm(self):
        spd_kmh = self.speed * 3.6
        if spd_kmh < 20:    gr = 3.5
        elif spd_kmh < 40:  gr = 2.1
        elif spd_kmh < 70:  gr = 1.4
        else:                gr = 1.0
        return max(800.0, min(6500.0,
            (self.speed * gr * 3.7 * 60) / (2 * math.pi * 0.31)))


# ─── Screen size helper ──────────────────────────────────────────────────────
def _screen_size():
    try:
        u = ctypes.windll.user32
        return u.GetSystemMetrics(0), u.GetSystemMetrics(1)
    except Exception:
        return 1920, 1080


# ─── Pixel → road-metre mapping ──────────────────────────────────────────────
def _px_to_road(cx, cy, fw, fh):
    """Map a pixel coordinate on the LEFT side of the frame to road metres."""
    left_w = fw * LEFT_FRAC
    x_m = max(0.0, min(ROAD_WIDTH_M, (cx / left_w) * ROAD_WIDTH_M))
    y_m = max(0.0, min(ROAD_LENGTH_M, (1.0 - cy / fh) * ROAD_LENGTH_M))
    return x_m, y_m


def _lane_from_x(x_m):
    if x_m < 3.33:   return 1
    elif x_m < 6.67: return 2
    else:             return 3


# ═══════════════════════════════════════════════════════════════════════════════
#  AUDIO VISUALISATION  (adapted from run_acoustic.py — standalone copy)
# ═══════════════════════════════════════════════════════════════════════════════
VIS_W, VIS_H  = 700, 880
ROAD_LEFT_PX  = 220;  ROAD_RIGHT_PX = 460
ROAD_Y_TOP    = 40;   ROAD_Y_BOT    = 840
PX_PER_M      = (ROAD_Y_BOT - ROAD_Y_TOP) / ROAD_LENGTH_M
MIC_L_PX = ROAD_LEFT_PX - 30;  MIC_R_PX = ROAD_RIGHT_PX + 30

C_BG=(12,14,18); C_ROAD=(38,40,46); C_LANE=(190,170,45)
C_MIC_IDLE=(50,90,50); C_MIC_ACT=(40,230,40); C_MIC_VIOL=(30,30,220)
C_BEAM=(40,160,40); C_BEAM_DIM=(25,45,25); C_CAR_OK=(50,230,50)
C_CAR_VIO=(30,30,220); C_PIN=(0,200,255); C_TEXT=(200,220,240)

def _y2px(y): return int(ROAD_Y_BOT - y * PX_PER_M)
def _x2px(x): return int(ROAD_LEFT_PX + (x/10.0)*(ROAD_RIGHT_PX-ROAD_LEFT_PX))

def _draw_audio_vis(cars, pair_results, tick, threshold):
    f = np.full((VIS_H, VIS_W, 3), C_BG, dtype=np.uint8)
    # Road
    cv2.rectangle(f,(ROAD_LEFT_PX,ROAD_Y_TOP),(ROAD_RIGHT_PX,ROAD_Y_BOT),C_ROAD,-1)
    cx_px=(ROAD_LEFT_PX+ROAD_RIGHT_PX)//2
    # 3-lane dashes (two dividers at 1/3 and 2/3)
    for div_frac in (1/3, 2/3):
        lx = int(ROAD_LEFT_PX + div_frac*(ROAD_RIGHT_PX-ROAD_LEFT_PX))
        for y in range(ROAD_Y_TOP, ROAD_Y_BOT, 28):
            cv2.line(f,(lx,y),(lx,y+14),C_LANE,2)
    # Road edges
    cv2.line(f,(ROAD_LEFT_PX,ROAD_Y_TOP),(ROAD_LEFT_PX,ROAD_Y_BOT),(90,90,110),2)
    cv2.line(f,(ROAD_RIGHT_PX,ROAD_Y_TOP),(ROAD_RIGHT_PX,ROAD_Y_BOT),(90,90,110),2)

    # Mic pairs
    pr_map = {p["pair_id"]: p for p in pair_results}
    for pair in MIC_PAIRS:
        pid = pair["pair_id"]; py = _y2px(pair["y_center"])
        pr = pr_map.get(pid, {}); act = pr.get("active", False)
        viol = act and pr.get("noise_db",0) > threshold
        mc = C_MIC_VIOL if viol else (C_MIC_ACT if act else C_MIC_IDLE)
        ri = 8 if act else 5; ro = 14 if act else 8
        if act:
            zh = int(ACTIVATION_RADIUS * PX_PER_M)
            y1,y2 = max(ROAD_Y_TOP,py-zh), min(ROAD_Y_BOT,py+zh)
            ov = f[y1:y2, ROAD_LEFT_PX:ROAD_RIGHT_PX].copy()
            zc = np.full_like(ov,(20,50,25) if not viol else (25,20,50))
            cv2.addWeighted(ov,0.6,zc,0.4,0,f[y1:y2,ROAD_LEFT_PX:ROAD_RIGHT_PX])
        bc = C_MIC_VIOL if viol else (C_BEAM if act else C_BEAM_DIM)
        if act:
            for sx in range(MIC_L_PX, MIC_R_PX, 24):
                cv2.line(f,(sx,py),(min(sx+12,MIC_R_PX),py),bc,2)
        else:
            cv2.line(f,(MIC_L_PX,py),(MIC_R_PX,py),C_BEAM_DIM,1)
        cv2.circle(f,(MIC_L_PX,py),ro,mc,1); cv2.circle(f,(MIC_L_PX,py),ri,mc,-1)
        cv2.circle(f,(MIC_R_PX,py),ro,mc,1); cv2.circle(f,(MIC_R_PX,py),ri,mc,-1)
        cv2.putText(f,f"P{pid:02d}",(MIC_L_PX-42,py+4),0,0.32,mc if act else (60,100,60),1,cv2.LINE_AA)
        cv2.putText(f,f"{pair['y_center']:.0f}m",(MIC_R_PX+18,py+4),0,0.28,mc if act else (60,100,60),1,cv2.LINE_AA)
        if act and pr.get("estimated_x") is not None:
            epx = max(ROAD_LEFT_PX,min(ROAD_RIGHT_PX,_x2px(pr["estimated_x"])))
            cv2.line(f,(epx,py-12),(epx,py+12),C_PIN,2)
            cv2.circle(f,(epx,py),6,C_PIN,-1); cv2.circle(f,(epx,py),3,(0,0,0),-1)
            cv2.putText(f,f"x={pr['estimated_x']:.1f}m",(epx-14,py-16),0,0.28,C_PIN,1,cv2.LINE_AA)
            pr2 = 16+int(6*abs(math.sin(tick*0.4+pid)))
            cv2.circle(f,(epx,py),pr2,C_PIN,1)

    # Cars
    for v in cars:
        vx,vy = _x2px(v.x), _y2px(v.y)
        viol = v.noise_db > threshold
        col = C_CAR_VIO if viol else C_CAR_OK
        cv2.rectangle(f,(vx-14,vy-22),(vx+14,vy+22),col,-1)
        cv2.rectangle(f,(vx-9,vy-16),(vx+9,vy-4),(20,20,30),-1)
        cv2.circle(f,(vx-9,vy-20),3,(220,240,255),-1)
        cv2.circle(f,(vx+9,vy-20),3,(220,240,255),-1)
        if viol: cv2.circle(f,(vx,vy),30,C_CAR_VIO,2)
        cv2.putText(f,f"#{v.track_id} {v.noise_db:.0f}dB",(vx-22,vy-28),0,0.30,(255,230,80),1,cv2.LINE_AA)

    # HUD
    ts = datetime.datetime.now().strftime("%H:%M:%S")
    cv2.putText(f,f"System B — Fusion Acoustic | Tick #{tick} | {ts}",(6,20),0,0.38,C_TEXT,1,cv2.LINE_AA)
    cv2.putText(f,f"{NUM_PAIRS} stereo pairs | 3 lanes | GCC-PHAT TDOA",(6,36),0,0.32,(110,120,140),1,cv2.LINE_AA)
    return f


# ═══════════════════════════════════════════════════════════════════════════════
#  TERMINAL PRINTER (background thread — never blocks video)
# ═══════════════════════════════════════════════════════════════════════════════
class TermPrinter(threading.Thread):
    def __init__(self):
        super().__init__(daemon=True); self._q = queue.Queue(maxsize=3); self.start()
    def put(self, data):
        try: self._q.put_nowait(data)
        except queue.Full: pass
    def run(self):
        while True:
            item = self._q.get()
            if item is None: break
            self._print(*item)
    def stop(self): self._q.put(None)

    @staticmethod
    def _print(tick, fps, n_det, pair_results, cars, threshold):
        sys.stdout.write("\033[H\033[J"); sys.stdout.flush()
        ts = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
        W = 110
        print(f"{MAGENTA}{'═'*W}{RESET}")
        print(f"{BOLD}{MAGENTA}  FUSION — Video+Acoustic  {DIM}│{RESET}{BOLD}{MAGENTA}"
              f"  Tick #{tick:<6d}{DIM}│{RESET}{BOLD}{MAGENTA}"
              f"  {fps:.1f} FPS  {DIM}│{RESET}{BOLD}{MAGENTA}  {ts}"
              f"  {DIM}│{RESET}{BOLD}{MAGENTA}  {n_det} cars detected{RESET}")
        print(f"{MAGENTA}{'═'*W}{RESET}")
        # Pair table
        print(f"  {BOLD}{YELLOW}{'Pair':<6}{'Zone Y':>8}{'L dB':>9}{'R dB':>9}"
              f"{'TDOA(ms)':>12}{'Est.X(m)':>13}{'Vehicle':>10}{'  Status'}{RESET}")
        print(f"{DIM}{'─'*W}{RESET}")
        for pr in pair_results:
            if not pr["active"]:
                print(f"  {DIM}P{pr['pair_id']:02d}   {pr['y_center']:>5.0f} m"
                      f"{'—':>9}{'—':>9}{'—':>12}{'—':>13}{'—':>10}  ○ idle{RESET}")
            else:
                db=pr["noise_db"]; v=db>threshold
                c=RED if v else (YELLOW if db>75 else GREEN)
                st=f"{RED}⚠ VIOLATION{RESET}" if v else f"{GREEN}● ACTIVE{RESET}"
                vid=f"#{pr.get('vehicle_id','?')}"
                print(f"  {c}{BOLD}P{pr['pair_id']:02d}{RESET}"
                      f"   {CYAN}{pr['y_center']:>5.0f} m{RESET}"
                      f"  {c}{pr['spl_left']:>7.1f}{RESET}"
                      f"  {c}{pr['spl_right']:>7.1f}{RESET}"
                      f"  {MAGENTA}{pr['delay_s']*1000:>+9.3f} ms{RESET}"
                      f"  {BOLD}{CYAN}x={pr['estimated_x']:>5.2f} m{RESET}"
                      f"  {YELLOW}{vid:>8}{RESET}  {st}")
        print(f"{DIM}{'─'*W}{RESET}")
        # Vehicle list
        if cars:
            print(f"\n  {BOLD}{WHITE}  VIRTUAL VEHICLES (from video){RESET}")
            for v in cars:
                dc = RED if v.noise_db>threshold else GREEN
                tag = f" {RED}◄ VIOLATOR{RESET}" if v.noise_db>90 else ""
                print(f"    {CYAN}#{v.track_id:<6}{RESET} {YELLOW}{v.plate:<10}{RESET}"
                      f"  pos=({v.x:.1f},{v.y:.1f})m  speed={v.speed:.1f}m/s"
                      f"  {dc}dB={v.noise_db:.1f}{RESET}{tag}")
        print(f"{DIM}{'═'*W}{RESET}")


# ═══════════════════════════════════════════════════════════════════════════════
#  MAIN
# ═══════════════════════════════════════════════════════════════════════════════
def main():
    ap = argparse.ArgumentParser(description="Fusion — Video + Audio")
    ap.add_argument("--video", required=True, help="Path to traffic video")
    ap.add_argument("--conf",  type=float, default=0.35)
    ap.add_argument("--skip",  type=int,   default=3, help="YOLO every N frames")
    ap.add_argument("--threshold", type=float, default=85.0)
    ap.add_argument("--no-sound", action="store_true", dest="no_sound",
                    help="Disable acoustic engine (video detection only)")
    args = ap.parse_args()

    threshold = args.threshold
    sw, sh = _screen_size()

    # ── Load YOLO ─────────────────────────────────────────────────────────────
    print(f"{CYAN}  Loading YOLOv8n …{RESET}", end=" ", flush=True)
    from ultralytics import YOLO
    yolo = YOLO("yolov8n.pt")
    print(f"{GREEN}ready{RESET}")

    # ── Open video ────────────────────────────────────────────────────────────
    cap = cv2.VideoCapture(args.video)
    if not cap.isOpened():
        print(f"{RED}  Cannot open: {args.video}{RESET}"); return
    vid_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    fw = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    fh = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    n_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"{GREEN}  Video: {fw}x{fh}  {vid_fps:.0f} FPS  "
          f"{n_frames/vid_fps:.1f}s  ({n_frames} frames){RESET}")

    # Display size for video window
    max_w = int(sw * 0.52); max_h = int(sh * 0.85)
    sc = min(max_w/fw, max_h/fh, 1.0)
    dw, dh = max(1,int(fw*sc)), max(1,int(fh*sc))

    # ── Acoustic engine ──────────────────────────────────────────────────────
    engine = AcousticEngine()
    printer = TermPrinter()

    # ── State ─────────────────────────────────────────────────────────────────
    violator_set = set()        # every 3rd unique car becomes a violator
    car_order    = []           # order of first appearance (track_ids)
    speed_map    = {}           # track_id → assigned speed
    db_map       = {}           # track_id → assigned dB
    last_dets    = []           # last YOLO detections (for skip frames)
    frame_no     = 0
    tick         = 0

    # ── Windows ───────────────────────────────────────────────────────────────
    cv2.namedWindow("System A — Video Detection", cv2.WINDOW_NORMAL)
    cv2.resizeWindow("System A — Video Detection", dw, dh)
    cv2.moveWindow("System A — Video Detection", 0, 0)
    cv2.namedWindow("System B — Acoustic Localization", cv2.WINDOW_NORMAL)
    cv2.resizeWindow("System B — Acoustic Localization", VIS_W, min(VIS_H, sh-60))
    cv2.moveWindow("System B — Acoustic Localization", dw+10, 0)

    print(f"\n{DIM}  Two windows opening. Press 'q' to quit.{RESET}\n")
    time.sleep(0.3)
    t_prev = time.perf_counter()

    try:
        while True:
            t_now = time.perf_counter()
            fps_actual = 1.0 / max(t_now - t_prev, 1e-6)
            t_prev = t_now
            frame_no += 1

            ret, frame = cap.read()
            if not ret:
                print(f"\n{CYAN}  Video finished at frame #{frame_no}.{RESET}")
                break

            # ── YOLO (every N frames) ─────────────────────────────────────────
            run_yolo = (frame_no % max(1, args.skip) == 0)
            if run_yolo:
                results = yolo.track(frame, persist=True, conf=args.conf,
                                     classes=list(VEHICLE_CLASSES.keys()),
                                     verbose=False)
                dets = []
                if results and results[0].boxes is not None:
                    for i, box in enumerate(results[0].boxes):
                        cls_id = int(box.cls[0])
                        if cls_id not in VEHICLE_CLASSES: continue
                        x1,y1,x2,y2 = map(int, box.xyxy[0].tolist())
                        cx_px, cy_px = (x1+x2)//2, (y1+y2)//2
                        # LEFT SIDE FILTER
                        if cx_px > fw * LEFT_FRAC:
                            continue
                        conf_v = float(box.conf[0])*100
                        tid = int(box.id[0]) if box.id is not None else i+1
                        cls_n = VEHICLE_CLASSES[cls_id]
                        x_m, y_m = _px_to_road(cx_px, cy_px, fw, fh)
                        dets.append({"tid":tid,"x_m":x_m,"y_m":y_m,
                                     "cls":cls_n,"conf":conf_v,
                                     "box":(x1,y1,x2,y2),"cx":cx_px,"cy":cy_px})
                last_dets = dets
            else:
                dets = last_dets

            # ── Assign persistent speed / dB / violator (every 3rd car) ─────
            virtual_cars = []
            for d in dets:
                tid = d["tid"]
                if tid not in speed_map:
                    speed_map[tid] = random.uniform(15.0, 25.0)
                    car_order.append(tid)
                    # Every 3rd unique car is a violator
                    if len(car_order) % 3 == 0:
                        violator_set.add(tid)
                if tid not in db_map:
                    db_map[tid] = random.uniform(65.0, 80.0)
                is_v = tid in violator_set
                vc = VirtualVehicle(tid, d["x_m"], d["y_m"],
                                    speed_map[tid], db_map[tid],
                                    d["cls"], is_v)
                virtual_cars.append(vc)

            # ── Acoustic engine tick (only violators produce sound) ───────────
            tick += 1
            if args.no_sound:
                # No acoustic processing — all pairs idle
                from acoustic_engine import MIC_PAIRS as _MP
                pair_results = [engine._idle_entry(p) for p in _MP]
            else:
                noisy_cars = [v for v in virtual_cars if v.noise_db > threshold]
                result = engine.tick(noisy_cars)
                pair_results = result["pair_results"]

            # ── Terminal (non-blocking) ───────────────────────────────────────
            printer.put((tick, fps_actual, len(dets), pair_results,
                         virtual_cars, threshold))

            # ── Draw video window ─────────────────────────────────────────────
            vis_v = frame.copy()
            # Draw left-side boundary
            bx = int(fw * LEFT_FRAC)
            cv2.line(vis_v,(bx,0),(bx,fh),(0,200,255),2)
            cv2.putText(vis_v,"LEFT SIDE (monitored)",(10,fh-10),0,0.5,(0,200,255),1,cv2.LINE_AA)
            # Bounding boxes (red = violator/noisy, green = silent)
            for d in dets:
                x1,y1,x2,y2 = d["box"]
                is_v = d["tid"] in violator_set
                col = (30,30,220) if is_v else (0,220,80)
                cv2.rectangle(vis_v,(x1,y1),(x2,y2),col,2)
                lbl = f"#{d['tid']} {d['cls']}"
                if is_v: lbl += " NOISY"
                cv2.putText(vis_v,lbl,(x1,y1-6),0,0.38,col,1,cv2.LINE_AA)
            # HUD
            n_viol = sum(1 for d in dets if d["tid"] in violator_set)
            snd_lbl = "SOUND OFF" if args.no_sound else f"{n_viol} noisy"
            cv2.rectangle(vis_v,(0,0),(fw,38),(10,12,18),-1)
            cv2.putText(vis_v,f"System A — Fusion Video | Frame #{frame_no} | "
                        f"{fps_actual:.1f} FPS | {len(dets)} cars | {snd_lbl}",
                        (8,16),0,0.42,(0,200,220),1,cv2.LINE_AA)
            cv2.putText(vis_v,f"Every 3rd car = violator (95 dB) | Red=noisy Green=silent",
                        (8,32),0,0.35,(30,30,220),1,cv2.LINE_AA)
            if sc < 1.0:
                vis_v = cv2.resize(vis_v,(dw,dh),interpolation=cv2.INTER_AREA)
            cv2.imshow("System A — Video Detection", vis_v)

            # ── Draw audio window ─────────────────────────────────────────────
            vis_a = _draw_audio_vis(virtual_cars, pair_results, tick, threshold)
            cv2.imshow("System B — Acoustic Localization", vis_a)

            # ── Key handling ──────────────────────────────────────────────────
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    except KeyboardInterrupt:
        print(f"\n{YELLOW}  Interrupted.{RESET}")
    finally:
        printer.stop()
        cap.release()
        cv2.destroyAllWindows()
        print(f"\n{CYAN}  Done. Frames: {frame_no}  Ticks: {tick}{RESET}")


if __name__ == "__main__":
    main()
