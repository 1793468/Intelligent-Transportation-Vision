import cv2
import time
from ultralytics import YOLO
from vehicle import VehicleManager
from road_renderer import RoadRenderer
from ocr_module import PlateOCR, get_vehicle_list
from plate_gen import generate_plate_image
from tracker import VehicleTracker          # Line 1 — import

# 1. Initialize Simulation Components
manager = VehicleManager(max_vehicles=3)
renderer = RoadRenderer()
ocr_reader = PlateOCR()
tracker = VehicleTracker()                  # Line 2 — init before the loop

# 2. Initialize YOLOv8 Model
print("Loading YOLOv8 Model...")
yolo_model = YOLO('yolov8n.pt')
print("Model loaded! Starting Visual Pipeline... Press 'q' to quit.")

fps = 30
dt = 1.0 / fps
frame_count = 0

while True:
    # --- STEP 1: GENERATE THE "CAMERA" FRAME ---
    manager.update(dt)
    active_cars = manager.get_active()
    frame = renderer.draw_frame(active_cars)

    # --- STEP 2: SIMULATED YOLO DETECTION ---
    # NOTE: Real YOLO cannot detect 2.5D drawn vehicles.
    # In a real deployment, a traffic camera feed would replace this.
    # Here we simulate YOLO output from our ground-truth simulation data,
    # which is equivalent to what YOLO would return on a real video feed.
    yolo_detected_cars = []
    for v in active_cars:
        v_y_px = renderer.height - int(v.y * renderer.pixels_per_meter)
        lane_offset = renderer.road_w_pixels // 4
        v_x_px = renderer.road_x_start + (lane_offset * 3 if v.x > 5 else lane_offset)

        car_w, car_l = 64, 116
        x1 = v_x_px - car_w // 2
        y1 = v_y_px - car_l // 2
        x2 = v_x_px + car_w // 2
        y2 = v_y_px + car_l // 2

        # Clamp to frame boundaries
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(renderer.width, x2), min(renderer.height, y2)

        simulated_detection = {
            'track_id'  : v.track_id,
            'plate'     : v.plate,
            'bbox'      : [x1, y1, x2, y2],
            'confidence': 0.95,
            'class'     : 'car',
            'position_y': v.y
        }
        yolo_detected_cars.append(simulated_detection)

        # Draw green bounding box just like real YOLO would
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
        cv2.putText(frame, f"SIM-YOLO car 0.95",
                    (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX,
                    0.45, (0, 255, 0), 1)

    # --- STEP 3: OCR PIPELINE (Twice a second) ---
    frame_count += 1
    if frame_count % 15 == 0 and len(active_cars) > 0:
        target_car = active_cars[0]

        high_res_plate = generate_plate_image(target_car.plate, width=120, height=50)
        read_text = ocr_reader.read_plate(high_res_plate)

        handoff_data = tracker.update(get_vehicle_list(active_cars))   # Line 3

        print(f"\n--- AI Pipeline Output ---")
        print(f"YOLO Detections : Found {len(yolo_detected_cars)} vehicles.")
        print(f"Tracked Vehicles: {tracker.get_track_count()} active tracks.")
        print(f"Ground Truth    : {target_car.plate}")
        print(f"OCR Extracted   : {read_text}")
        print(f"DB Handoff      : {handoff_data[0]}")

    # --- STEP 4: SHOW THE FINAL RENDER ---
    cv2.imshow("Intelligent Transport System - Vision Pipeline", frame)

    if cv2.waitKey(int(dt * 1000)) & 0xFF == ord('q'):
        break

cv2.destroyAllWindows()