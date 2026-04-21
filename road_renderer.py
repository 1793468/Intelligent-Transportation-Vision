import cv2
import numpy as np
from plate_gen import generate_plate_image

class RoadRenderer:
    """
    مسئول عن رسم الطريق، المايكات، العربيات، والتنبيهات باستخدام OpenCV
    (Realistic 2.5D View - NO SHADOW)
    """
    def __init__(self, screen_width=600, screen_height=800, road_length_meters=100):
        self.width = screen_width
        self.height = screen_height
        self.road_length_meters = road_length_meters
        
        self.pixels_per_meter = self.height / self.road_length_meters
        self.road_w_pixels = 300
        self.road_x_start = (self.width - self.road_w_pixels) // 2
        
        self.mics = []
        for i in range(10):
            y_meters = i * 10 + 5 
            y_pixels = int(y_meters * self.pixels_per_meter)
            self.mics.append((self.road_x_start - 20, y_pixels))
            self.mics.append((self.road_x_start + self.road_w_pixels + 20, y_pixels))

    def draw_frame(self, active_vehicles):
        frame = np.full((self.height, self.width, 3), (35, 35, 35), dtype=np.uint8)
        
        # 1. Draw the Road (Darker asphalt for realism)
        cv2.rectangle(frame, 
                      (self.road_x_start, 0), 
                      (self.road_x_start + self.road_w_pixels, self.height), 
                      (60, 60, 60), -1)
                      
        # Draw dashed center line
        center_x = self.width // 2
        for y in range(0, self.height, 40):
            cv2.line(frame, (center_x, y), (center_x, y + 20), (0, 180, 255), 4)

        # 2. Draw The Hardware (Microphones)
        for mx, my in self.mics:
            # Add a small glow to the mics
            cv2.circle(frame, (mx, my), 8, (0, 100, 0), -1)
            cv2.circle(frame, (mx, my), 4, (0, 255, 0), -1)

        # 3. Draw The Targets (Vehicles)
        for v in active_vehicles:
            v_y_pixels = self.height - int(v.y * self.pixels_per_meter)
            lane_offset = self.road_w_pixels // 4
            v_x_pixels = self.road_x_start + (lane_offset * 3 if v.x > 5 else lane_offset)
            
            # Realistic Car Dimensions
            car_w, car_l = 64, 116  # Width and Length
            roof_w, roof_l = 48, 54 # Roof dimensions (smaller to create slope)
            
            # Center Coordinates
            cx, cy = v_x_pixels, v_y_pixels
            
            # --- START 2.5D REALISTIC RENDER (SHADOW REMOVED) ---

            # 1. Side Mirrors
            mirror_color = (max(0, v.color[0]-40), max(0, v.color[1]-40), max(0, v.color[2]-40))
            cv2.circle(frame, (cx - car_w//2 - 4, cy - 15), 6, mirror_color, -1) # Left
            cv2.circle(frame, (cx + car_w//2 + 4, cy - 15), 6, mirror_color, -1) # Right

            # 2. Base Chassis (Main Color)
            cv2.rectangle(frame, 
                          (cx - car_w//2, cy - car_l//2), 
                          (cx + car_w//2, cy + car_l//2), 
                          v.color, -1)
            
            # 3. Sloped Windshields (Trapezoids connecting chassis to roof)
            glass_color = (25, 25, 25)
            
            # Front Windshield
            pts_front = np.array([
                [cx - car_w//2 + 6, cy - car_l//2 + 20], # Bottom Left (Hood)
                [cx + car_w//2 - 6, cy - car_l//2 + 20], # Bottom Right (Hood)
                [cx + roof_w//2, cy - roof_l//2],        # Top Right (Roof)
                [cx - roof_w//2, cy - roof_l//2]         # Top Left (Roof)
            ], np.int32)
            cv2.fillPoly(frame, [pts_front], glass_color)

            # Rear Windshield
            pts_rear = np.array([
                [cx - roof_w//2, cy + roof_l//2],        # Top Left (Roof)
                [cx + roof_w//2, cy + roof_l//2],        # Top Right (Roof)
                [cx + car_w//2 - 6, cy + car_l//2 - 15], # Bottom Right (Trunk)
                [cx - car_w//2 + 6, cy + car_l//2 - 15]  # Bottom Left (Trunk)
            ], np.int32)
            cv2.fillPoly(frame, [pts_rear], glass_color)

            # 4. Raised Roof (Lighter tint to catch overhead light)
            roof_color = (min(255, v.color[0]+30), min(255, v.color[1]+30), min(255, v.color[2]+30))
            cv2.rectangle(frame, 
                          (cx - roof_w//2, cy - roof_l//2), 
                          (cx + roof_w//2, cy + roof_l//2), 
                          roof_color, -1)

            # 5. Headlights (Bright glow)
            cv2.circle(frame, (cx - car_w//2 + 12, cy - car_l//2 + 6), 5, (220, 240, 255), -1)
            cv2.circle(frame, (cx + car_w//2 - 12, cy - car_l//2 + 6), 5, (220, 240, 255), -1)
            
            # 6. Tail lights (Red strips)
            cv2.rectangle(frame, (cx - car_w//2 + 4, cy + car_l//2 - 8), (cx - 8, cy + car_l//2), (0, 0, 220), -1)
            cv2.rectangle(frame, (cx + 8, cy + car_l//2 - 8), (cx + car_w//2 - 4, cy + car_l//2), (0, 0, 220), -1)
            
            # --- END 2.5D REALISTIC RENDER ---
            
            # --- LICENSE PLATE (READABLE ON REAR BUMPER) ---
            high_res_plate = generate_plate_image(v.plate, width=120, height=50)
            
            # Size the plate appropriately for the car width
            plate_img = cv2.resize(high_res_plate, (50, 20), interpolation=cv2.INTER_AREA)
            p_h, p_w, _ = plate_img.shape
            
            # Position firmly on the rear bumper (Y-axis: bottom edge of chassis)
            y_offset = (cy + car_l//2) - p_h - 2
            x_offset = cx - (p_w // 2)
            
            if y_offset > 0 and y_offset + p_h < self.height:
                frame[y_offset:y_offset+p_h, x_offset:x_offset+p_w] = plate_img
                
            # --- HUD: Violation Detection ---
            if v.noise_db > 85.0:
                text = f"VIOLATION: {v.noise_db:.1f} dB"
                # Black shadow for pop
                cv2.putText(frame, text, (cx - 70, cy - car_l//2 - 15), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 3)
                # Red text
                cv2.putText(frame, text, (cx - 70, cy - car_l//2 - 15), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 1)

        return frame