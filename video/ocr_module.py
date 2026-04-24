import pytesseract
import cv2
import numpy as np
import re
import time

# IMPORTANT: Keep this pointed to your Windows Tesseract installation
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

class PlateOCR:
    def __init__(self):
        # --oem 1: Force advanced LSTM Neural Network
        # --psm 7: Treat image as a single uniform line of text
        # -l ara: Use ONLY the Arabic model (it knows 0-9 natively)
        self.config = '--oem 1 --psm 7 -l ara'

    def read_plate(self, plate_image):
        """قراءة نمرة اللوحة من صورة باستخدام Tesseract"""
        if plate_image is None or plate_image.size == 0:
            return "UNKNOWN"

        # 1. Grayscale: Remove color channels
        if len(plate_image.shape) == 3:
            gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)
        else:
            gray = plate_image

        # 2. Upscale: Scale up 3x for Tesseract
        scale = 3
        large = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

        # 3. Edge Smoothing (NEW): Smooth jagged pixels from upscaling so the LSTM can read cursive
        blur = cv2.GaussianBlur(large, (3, 3), 0)

        # 4. Thresholding: OTSU
        _, binary = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        # 5. Extraction: Run the AI
        try:
            text = pytesseract.image_to_string(binary, config=self.config)
        except Exception:
            return "TESSERACT_NOT_INSTALLED"

        return self._clean_plate(text)

    def _clean_plate(self, text):
        """تنظيف النص الناتج من Tesseract"""
        # Keep only Arabic characters, numbers, and spaces
        cleaned = re.sub(r'[^\u0600-\u06FF0-9 ]', '', text)
        cleaned = " ".join(cleaned.split())
        return cleaned if len(cleaned) >= 3 else "UNKNOWN"


def get_vehicle_list(vehicles):
    """
    النهائي اللي بيروح لعضو 3 (Fusion Engine)
    Formats the active vehicles into the exact JSON/Dictionary structure required.
    """
    result = []
    current_time = time.time()
    
    for v in vehicles:
        result.append({
            'track_id': v.track_id,
            'plate': v.plate,          # The ground truth plate string
            'position_y': float(v.y),  # Position in meters
            'pixel_x': int(v.x * 30),  # Rough pixel approximation on the X axis
            'speed': float(v.speed),
            'timestamp': current_time
        })
    return result