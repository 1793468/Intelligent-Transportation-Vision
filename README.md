# Intelligent Transportation System: Vision & OCR Pipeline 🚦

This repository contains the Computer Vision and Optical Character Recognition (OCR) module for an Intelligent Transportation tracking system. It simulates real-time traffic, tracks vehicles using YOLOv8, and extracts Arabic license plate data using a custom-tuned Tesseract LSTM pipeline.

## 🚀 Features
* **2.5D Traffic Simulation Engine:** Generates a realistic top-down tracking environment with randomized vehicle speeds, colors, and accurate physics (Adaptive Cruise Control).
* **Real-Time Object Detection:** Integrates `ultralytics YOLOv8` to draw bounding boxes and track vehicles dynamically across frames.
* **Arabic License Plate OCR:** Utilizes `pytesseract` with advanced preprocessing (Grayscale, Cubic Upscaling, Gaussian Blur, and OTSU Thresholding) to accurately extract complex Arabic text and digits.
* **Data Handoff API:** Formats tracked vehicle data into structured JSON objects for seamless integration with external Fusion Engines and databases.

## 📋 Prerequisites
Before running the pipeline, ensure you have the following installed:
1. Python 3.8+
2. **Tesseract-OCR:** You must install the Tesseract executable on your machine and include the Arabic language pack (`ara`). 
   * *Note: Update the `tesseract_cmd` path in `ocr_module.py` to match your local installation path.*

## 🛠️ Installation
Clone the repository and install the required Python dependencies:
```bash
git clone <your-repo-link>
cd phase2_vision_syatem
pip install -r requirements.txt
