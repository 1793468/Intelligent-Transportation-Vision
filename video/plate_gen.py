import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import arabic_reshaper
from bidi.algorithm import get_display

def generate_plate_image(plate_text, width=120, height=50):
    img = Image.new('RGB', (width, height), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    
    # Reduced blue bar to 25% to give text more room
    blue_h = int(height * 0.25)
    draw.rectangle([(0, 0), (width, blue_h)], fill=(0, 150, 200)) 
    draw.rectangle([(0, 0), (width-1, height-1)], outline=(0, 0, 0), width=2)

    reshaped_text = arabic_reshaper.reshape(plate_text)
    bidi_text = get_display(reshaped_text)

    try:
        font = ImageFont.truetype("tahoma.ttf", 22) # Slightly smaller to fit perfectly
    except IOError:
        try:
            font = ImageFont.truetype("arial.ttf", 22)
        except IOError:
            font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), bidi_text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    
    x = (width - text_w) / 2
    # Center in the remaining 75% white space
    y = blue_h + ((height - blue_h) - text_h) / 2 - 6 
    
    draw.text((x, y), bidi_text, font=font, fill=(0, 0, 0))

    opencv_image = np.array(img)
    opencv_image = cv2.cvtColor(opencv_image, cv2.COLOR_RGB2BGR)
    return opencv_image