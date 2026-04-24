import random

class Vehicle:
    def __init__(self, start_y=-15, lane=1):
        self.x = 2.5 if lane == 1 else 7.5
        self.y = float(start_y)
        self.speed = random.uniform(8, 25)
        self.noise_db = random.uniform(65, 100)
        self.plate = self._generate_plate()
        self.color = self._random_color()
        self.track_id = random.randint(1000, 9999)
        self.active = True

    def _generate_plate(self):
        arabic_letters = 'أبجدرسصطعفقمونهوي'
        letters = random.choices(arabic_letters, k=3)
        numbers = random.randint(1000, 9999)
        return f"{''.join(letters)} {numbers}"

    def _random_color(self):
        colors = [(220, 50, 50), (50, 150, 220), (80, 200, 80), (220, 180, 50), (150, 100, 220), (200, 200, 200)]
        return random.choice(colors)

    @property
    def engine_rpm(self):
        """Approximate engine RPM from speed (simplified 4-speed transmission model)."""
        spd_kmh = self.speed * 3.6
        if spd_kmh < 20:
            gear_ratio = 3.5
        elif spd_kmh < 40:
            gear_ratio = 2.1
        elif spd_kmh < 70:
            gear_ratio = 1.4
        else:
            gear_ratio = 1.0
        final_drive  = 3.7
        tire_radius  = 0.31  # metres
        rpm = (self.speed * gear_ratio * final_drive * 60) / (2 * 3.14159 * tire_radius)
        return max(800.0, min(6500.0, rpm))

    def update(self, dt, road_length=120):
        self.y += self.speed * dt
        if self.y > road_length:
            self.active = False

class VehicleManager:
    def __init__(self, max_vehicles=4):
        self.vehicles = []
        self.max_vehicles = max_vehicles
        self.spawn_timer = 0.0
        self.spawn_interval = 3.0

    def update(self, dt):
        self.vehicles.sort(key=lambda v: v.y, reverse=True)
        
        # Adaptive Cruise Control
        for i, v in enumerate(self.vehicles):
            for j in range(i):
                ahead = self.vehicles[j]
                if ahead.x == v.x: 
                    distance = ahead.y - v.y
                    # INCREASED SAFE DISTANCE TO 25 METERS
                    if 0 < distance < 25.0:
                        v.speed = ahead.speed 
                    break 
            v.update(dt)

        self.vehicles = [v for v in self.vehicles if v.active]

        # Better Spawning Logic (Wait until lane is clear)
        self.spawn_timer += dt
        if self.spawn_timer >= self.spawn_interval and len(self.vehicles) < self.max_vehicles:
            random_lane = random.choice([1, 2])
            target_x = 2.5 if random_lane == 1 else 7.5
            
            # Check if the starting area is empty
            lane_clear = True
            for v in self.vehicles:
                if v.x == target_x and v.y < 15.0:  # If a car is still at the start line
                    lane_clear = False
                    break
                    
            if lane_clear:
                self.vehicles.append(Vehicle(start_y=-15, lane=random_lane))
                self.spawn_timer = 0.0

    def get_active(self):
        return self.vehicles