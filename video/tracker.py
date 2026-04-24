# tracker.py
class VehicleTracker:
    """
    Keeps a persistent record of each vehicle across frames.
    Matches new detections to existing tracks by position proximity.
    """
    def __init__(self, max_lost_frames=10):
        self.tracks = {}        # track_id → last known state
        self.max_lost = max_lost_frames

    def update(self, vehicle_list):
        """
        vehicle_list: output of get_vehicle_list() from ocr_module
        Returns enriched list with 'frames_tracked' added
        """
        current_ids = set()

        for v in vehicle_list:
            tid = v['track_id']
            current_ids.add(tid)

            if tid not in self.tracks:
                # New vehicle entered the road
                self.tracks[tid] = {
                    'frames_tracked': 1,
                    'first_seen'    : v['timestamp'],
                    'last_position' : v['position_y'],
                    'plate'         : v['plate'],
                    'lost_frames'   : 0
                }
            else:
                # Existing vehicle — update its record
                self.tracks[tid]['frames_tracked'] += 1
                self.tracks[tid]['last_position']   = v['position_y']
                self.tracks[tid]['lost_frames']     = 0

            # Add tracking info to the handoff dict
            v['frames_tracked'] = self.tracks[tid]['frames_tracked']
            v['first_seen']     = self.tracks[tid]['first_seen']

        # Mark vehicles not seen this frame
        for tid in list(self.tracks.keys()):
            if tid not in current_ids:
                self.tracks[tid]['lost_frames'] += 1
                # Remove track if lost too long
                if self.tracks[tid]['lost_frames'] > self.max_lost:
                    del self.tracks[tid]

        return vehicle_list

    def get_track_count(self):
        return len(self.tracks)