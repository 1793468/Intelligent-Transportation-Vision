"""
Fusion Engine — Member 3 simulation
Matches audio TDOA positions to video vehicle list, logs violations to SQLite.
"""

import math, random, time, sqlite3, os
import numpy as np


# ─────────────────────── AUDIO SIMULATION ───────────────────────────────────
def generate_vehicle_sound(duration=0.1, sample_rate=44100, db_level=80.0, speed=15.0):
    t = np.linspace(0, duration, int(duration * sample_rate), endpoint=False)
    base_freq = 80 + speed * 0.5
    sig = (np.sin(2*np.pi*base_freq*t)*0.4
         + np.sin(2*np.pi*base_freq*2*t)*0.3
         + np.sin(2*np.pi*base_freq*4*t)*0.2
         + np.sin(2*np.pi*1000*t)*0.1)
    amp = 10 ** ((db_level - 94) / 20)
    noise = np.random.normal(0, 0.02, len(t))
    return sig * amp + noise


def gcc_phat(sig1, sig2, sample_rate=44100):
    """GCC-PHAT: returns (delay_seconds, delay_meters)"""
    n = len(sig1) + len(sig2) - 1
    S1 = np.fft.rfft(sig1, n=n)
    S2 = np.fft.rfft(sig2, n=n)
    R  = S1 * np.conj(S2)
    R_phat = R / (np.abs(R) + 1e-10)
    cc = np.fft.irfft(R_phat, n=n)
    # fftshift moves zero-lag from index-0 to the centre of the array
    cc = np.fft.fftshift(cc)
    max_lag = int(sample_rate * 0.03)
    center  = len(cc) // 2
    window  = cc[center - max_lag: center + max_lag]
    peak    = int(np.argmax(window)) - max_lag
    delay_s = peak / sample_rate
    return delay_s, delay_s * 343.0


def calculate_db(signal, reference=20e-6):
    rms = math.sqrt(float(np.mean(signal ** 2)))
    if rms < 1e-10:
        return 0.0
    return 20 * math.log10(rms / reference)


def simulate_tdoa_for_vehicle(vehicle_y, road_width=10.0, speed=15.0, db_level=80.0):
    """
    Simulate TDOA output for a single vehicle at position vehicle_y.
    Returns a dict matching the Member-1 → Member-3 interface contract.
    """
    sample_rate = 44100
    duration    = 0.1

    sound   = generate_vehicle_sound(duration, sample_rate, db_level, speed)
    # Time delay = road_width / 343  (worst case: vehicle at edge)
    # We use a proportional offset based on x position (assume x=5 = centre of 10m road)
    # For the sim, vehicle x is always near centre, so TDOA ≈ 0 with small noise
    delay_samples = int(sample_rate * (road_width / 343.0) * random.gauss(0, 0.1))

    sig_r = np.roll(sound,  delay_samples // 2)
    sig_l = np.roll(sound, -delay_samples // 2)
    noise = np.random.normal(0, 0.01, len(sound))
    sig_r += noise
    sig_l += noise

    _, dist = gcc_phat(sig_r, sig_l, sample_rate)
    db_measured = calculate_db(sound)

    return {
        "position"   : float(vehicle_y),
        "db_level"   : float(db_measured),
        "timestamp"  : time.time(),
        "confidence" : random.uniform(0.88, 0.99),
        "is_violation": db_measured > 85.0,
        "sig_r"      : sig_r.tolist(),
        "sig_l"      : sig_l.tolist(),
        "tdoa_dist"  : dist,
    }


# ─────────────────────── FUSION ENGINE ──────────────────────────────────────
class FusionEngine:
    def __init__(self, distance_threshold=6.0, time_threshold=0.5):
        self.dist_thresh = distance_threshold
        self.time_thresh = time_threshold

    def match(self, audio_event, vehicle_list):
        """
        Returns the best-matching vehicle dict, or None if no match.
        """
        if not audio_event["is_violation"] or not vehicle_list:
            return None
        best, best_dist = None, float("inf")
        for v in vehicle_list:
            d = abs(v["position_y"] - audio_event["position"])
            t = abs(v["timestamp"]  - audio_event["timestamp"])
            if d < self.dist_thresh and t < self.time_thresh and d < best_dist:
                best, best_dist = v, d
        return best


# ─────────────────────── DATABASE MANAGER ───────────────────────────────────
class DatabaseManager:
    """Persistent-connection SQLite manager — works with both file and :memory: databases."""
    def __init__(self, db_path="violations.db"):
        self.db_path = db_path
        # Keep one connection so :memory: DBs aren't recreated on every call
        self._con = sqlite3.connect(db_path, check_same_thread=False)
        self._init_db()

    def _init_db(self):
        self._con.execute("""
            CREATE TABLE IF NOT EXISTS violations (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                plate      TEXT,
                db_level   REAL,
                position   REAL,
                timestamp  REAL,
                confidence REAL
            )
        """)
        self._con.commit()

    def add(self, plate, db_level, position, confidence):
        self._con.execute(
            "INSERT INTO violations (plate,db_level,position,timestamp,confidence) VALUES (?,?,?,?,?)",
            (plate, db_level, position, time.time(), confidence)
        )
        self._con.commit()

    def get_all(self):
        return self._con.execute(
            "SELECT id,plate,db_level,position,timestamp,confidence FROM violations ORDER BY id DESC"
        ).fetchall()

    def get_stats(self):
        """Returns dict: {plate: count}"""
        rows = self._con.execute(
            "SELECT plate, COUNT(*) as cnt FROM violations GROUP BY plate ORDER BY cnt DESC LIMIT 10"
        ).fetchall()
        return {r[0]: r[1] for r in rows}

    def get_db_over_time(self, limit=200):
        return self._con.execute(
            "SELECT timestamp, db_level FROM violations ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()

    def clear(self):
        self._con.execute("DELETE FROM violations")
        self._con.commit()

    def export_excel(self, path):
        try:
            import pandas as pd
            rows = self.get_all()
            df = pd.DataFrame(rows, columns=["ID","لوحة","dB","موقع(م)","وقت","ثقة"])
            df["وقت"] = pd.to_datetime(df["وقت"], unit="s")
            df.to_excel(path, index=False)
            return True
        except Exception as e:
            print("Export error:", e)
            return False
