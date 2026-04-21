import time
from vehicle import VehicleManager

manager = VehicleManager(max_vehicles=3)
dt = 1.0 # Simulate 1-second frames for easy reading

print("Starting Simulation Engine Test...")
for frame in range(1, 10):
    manager.update(dt)
    active_cars = manager.get_active()
    
    print(f"\n--- Second {frame} ---")
    print(f"Active Vehicles: {len(active_cars)}")
    for car in active_cars:
        print(f"ID: {car.track_id} | Plate: {car.plate} | Y-Pos: {car.y:.2f}m | dB: {car.noise_db:.1f}")
        
    time.sleep(0.5) # Just to slow down the terminal output