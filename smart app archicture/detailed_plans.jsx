import { useState } from "react";

const MEMBERS = [
  {
    id: 1,
    emoji: "🎙️",
    name: "عضو 1",
    role: "Audio & Algorithms Engineer",
    color: "#00ff88",
    dark: "#003322",
    weeks: "أسبوع 1 → 7",
    totalTasks: 22,
    summary: "مسؤول عن قلب النظام — كل ما يخص الصوت والخوارزميات الرياضية",
    phases: [
      {
        title: "المرحلة 1 — تحضير البيئة",
        week: "أسبوع 1",
        icon: "⚙️",
        steps: [
          {
            title: "تنصيب المكتبات المطلوبة",
            time: "ساعة",
            detail: `افتح terminal واكتب:\n\npip install numpy scipy matplotlib sounddevice\n\nكل مكتبة ليها دور:\n• numpy → العمليات الرياضية على الإشارات\n• scipy → خوارزمية GCC-PHAT والـ FFT\n• matplotlib → رسم الإشارات والنتائج\n• sounddevice → تشغيل الصوت للتحقق`,
            code: `pip install numpy scipy matplotlib sounddevice`,
            lang: "bash"
          },
          {
            title: "إنشاء هيكل المجلدات",
            time: "30 دقيقة",
            detail: `اعمل المجلدات دي في المشروع:\n\naudio/\n├── microphone.py     ← كلاس المايك\n├── signal_gen.py     ← توليد الإشارة\n├── gcc_phat.py       ← الخوارزمية\n├── localizer.py      ← تحديد الموقع\n├── tests/\n│   └── test_tdoa.py  ← اختبارات\n└── utils.py          ← دوال مساعدة`,
            code: `audio/\n├── microphone.py\n├── signal_gen.py\n├── gcc_phat.py\n├── localizer.py\n└── tests/test_tdoa.py`,
            lang: "text"
          }
        ]
      },
      {
        title: "المرحلة 2 — كلاس المايك",
        week: "أسبوع 1-2",
        icon: "🎙️",
        steps: [
          {
            title: "بناء كلاس Microphone",
            time: "3 ساعات",
            detail: `الكلاس ده بيمثل مايك واحد في السيستم.\n\nكل مايك عنده:\n• موقع (x, y) على الطريق\n• حساسية: مدى سماعه للصوت\n• buffer: بيخزن الإشارة اللي سمعها\n\nالـ receive_signal() بياخد:\n• الصوت من مصدره\n• يحسب كم وصله منه على حسب المسافة\n• يضيف ضوضاء عشوائية محاكاة للواقع`,
            code: `import numpy as np

class Microphone:
    def __init__(self, x, y, sensitivity=1.0):
        self.x = x
        self.y = y
        self.sensitivity = sensitivity
        self.sample_rate = 44100
        self.buffer = np.array([])
    
    def distance_to(self, src_x, src_y):
        """المسافة بالمتر بين المايك والمصدر"""
        return np.sqrt((self.x-src_x)**2 + (self.y-src_y)**2)
    
    def receive_signal(self, signal, source_x, source_y,
                       noise_level=0.05):
        dist = self.distance_to(source_x, source_y)
        # قانون التخفيف: الصوت بيضعف مع المسافة
        attenuation = 1.0 / max(dist, 0.1)
        # إضافة ضوضاء عشوائية
        noise = np.random.normal(0, noise_level, len(signal))
        self.buffer = signal * attenuation * self.sensitivity + noise
        return self.buffer`,
            lang: "python"
          },
          {
            title: "إنشاء شبكة المايكات الـ 20",
            time: "ساعة",
            detail: `بنعمل 10 بيرات — كل بير فيه مايك يمين ومايك شمال.\nالطريق طوله 100 متر وعرضه 10 متر.\n\nالمايكات بتتوزع كل 10 متر:\n• المايك الأيمن على x=0 (جنب اليمين)\n• المايك الأيسر على x=10 (جنب الشمال)\n• y بيتغير: 5, 15, 25, ... 95\n\nده بيدينا coverage كاملة للـ 100 متر.`,
            code: `def create_mic_array(road_length=100,
                          road_width=10,
                          num_pairs=10):
    mics = []
    spacing = road_length / num_pairs
    
    for i in range(num_pairs):
        y_pos = spacing * i + spacing / 2
        # مايك أيمن
        mics.append(Microphone(x=0, y=y_pos))
        # مايك أيسر
        mics.append(Microphone(x=road_width, y=y_pos))
    
    return mics  # قائمة 20 مايك`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 3 — توليد الإشارة الصوتية",
        week: "أسبوع 2",
        icon: "📡",
        steps: [
          {
            title: "بناء Signal Generator",
            time: "4 ساعات",
            detail: `محتاجين نحاكي صوت العربية — بنعمله من عدة ترددات متراكبة.\n\nصوت العربية العالي بيتكون من:\n• ترددات المحرك: 80-200 Hz\n• ترددات العادم: 100-400 Hz\n• ترددات الإطارات: 500-2000 Hz\n\nبنضيف كلهم مع بعض ونضرب في amplitude بتعتمد على مستوى الـ dB المطلوب.`,
            code: `import numpy as np

def generate_vehicle_sound(duration, sample_rate,
                            db_level, speed_kmh):
    t = np.linspace(0, duration, 
                    int(duration * sample_rate))
    
    # ترددات مختلفة حسب السرعة
    base_freq = 80 + speed_kmh * 0.5
    
    signal = (
        np.sin(2*np.pi * base_freq * t) * 0.4 +
        np.sin(2*np.pi * base_freq*2 * t) * 0.3 +
        np.sin(2*np.pi * base_freq*4 * t) * 0.2 +
        np.sin(2*np.pi * 1000 * t) * 0.1  # إطارات
    )
    
    # تحويل dB لـ amplitude
    amplitude = 10 ** ((db_level - 94) / 20)
    return signal * amplitude`,
            lang: "python"
          },
          {
            title: "حساب مستوى الصوت بالـ dB",
            time: "2 ساعة",
            detail: `الـ dB بيتحسب من RMS (Root Mean Square) للإشارة.\n\nالمعادلة: dB = 20 × log10(RMS / ref)\nحيث ref = 0.00002 (أقل صوت يسمعه الإنسان)\n\nبعد كده بنقارن بالـ threshold (85 dB):\n• لو أقل → مش مخالفة\n• لو أعلى → مخالفة ونبعتها للـ Fusion`,
            code: `def calculate_db(signal, reference=20e-6):
    """
    حساب مستوى الصوت بالـ dB
    reference = 20 micropascal (حد السمع البشري)
    """
    rms = np.sqrt(np.mean(signal ** 2))
    
    if rms < 1e-10:  # تجنب log(0)
        return 0.0
    
    db = 20 * np.log10(rms / reference)
    return db

def is_violation(db_level, threshold=85.0):
    return db_level > threshold`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 4 — خوارزمية GCC-PHAT",
        week: "أسبوع 3-4",
        icon: "⏱️",
        steps: [
          {
            title: "تطبيق GCC-PHAT الأساسي",
            time: "6 ساعات",
            detail: `GCC-PHAT هي الخوارزمية اللي بتحسب الفرق الزمني بين ما سمعه مايكين.\n\nخطوات الخوارزمية:\n1. نحول الإشارتين من time domain لـ frequency domain بالـ FFT\n2. نحسب الـ cross-correlation بينهم\n3. نطبق PHAT weighting عشان نقلل تأثير الضوضاء\n4. نرجع للـ time domain بـ IFFT\n5. نلاقي القمة = التأخير الزمني بالثواني`,
            code: `import numpy as np

def gcc_phat(sig1, sig2, sample_rate):
    """
    Generalized Cross-Correlation with PHAT weighting
    
    sig1: إشارة المايك الأول
    sig2: إشارة المايك الثاني  
    sample_rate: عدد العينات في الثانية
    
    return: (delay_seconds, delay_meters)
    """
    n = len(sig1) + len(sig2) - 1
    
    # 1. FFT للإشارتين
    S1 = np.fft.rfft(sig1, n=n)
    S2 = np.fft.rfft(sig2, n=n)
    
    # 2. Cross-correlation في frequency domain
    R = S1 * np.conj(S2)
    
    # 3. PHAT weighting - بيطبّع المقدار
    R_phat = R / (np.abs(R) + 1e-10)
    
    # 4. رجوع لـ time domain
    cc = np.fft.irfft(R_phat, n=n)
    
    # 5. البحث عن القمة في نطاق معقول (±30ms)
    max_lag = int(sample_rate * 0.03)
    center = len(cc) // 2
    cc_window = cc[center-max_lag : center+max_lag]
    
    delay_samples = np.argmax(cc_window) - max_lag
    delay_seconds = delay_samples / sample_rate
    delay_meters = delay_seconds * 343  # سرعة الصوت
    
    return delay_seconds, delay_meters`,
            lang: "python"
          },
          {
            title: "تطبيق Hyperbolic Localization",
            time: "8 ساعات",
            detail: `كل بير مايكات بيديك معادلة hyperbola واحدة.\nبتقاطع الـ 10 hyperbolas بنلاقي موقع العربية.\n\nالمعادلة الرياضية:\n|d1 - d2| = c × Δt\n\nحيث:\n• d1 = مسافة العربية من المايك الأيمن\n• d2 = مسافة العربية من المايك الأيسر\n• c = 343 m/s (سرعة الصوت)\n• Δt = التأخير المحسوب من GCC-PHAT\n\nبنحل المعادلات دي مع بعض بـ least squares.`,
            code: `from scipy.optimize import minimize
import numpy as np

def localize_vehicle(mic_pairs, tdoa_values,
                     speed_of_sound=343):
    """
    mic_pairs: قائمة بيرات [(mic_right, mic_left), ...]
    tdoa_values: قائمة Δt لكل بير بالثواني
    """
    def error_function(pos):
        x, y = pos
        total_error = 0
        
        for (mr, ml), tdoa in zip(mic_pairs, tdoa_values):
            # المسافة المحسوبة من كل مايك
            d_right = np.sqrt((x-mr.x)**2 + (y-mr.y)**2)
            d_left  = np.sqrt((x-ml.x)**2 + (y-ml.y)**2)
            
            # الفرق المحسوب vs المقاس
            measured_diff = tdoa * speed_of_sound
            computed_diff = d_right - d_left
            
            total_error += (computed_diff - measured_diff)**2
        
        return total_error
    
    # نقطة بداية في منتصف الطريق
    x0 = [5.0, 50.0]
    result = minimize(error_function, x0, method='Nelder-Mead')
    
    estimated_x, estimated_y = result.x
    confidence = 1.0 / (1.0 + result.fun)
    
    return estimated_y, confidence  # موقع على المحور`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 5 — اختبار وتسليم",
        week: "أسبوع 5-7",
        icon: "🧪",
        steps: [
          {
            title: "كتابة Unit Tests",
            time: "3 ساعات",
            detail: `لازم تتأكد إن الخوارزمية شغالة صح قبل ما تسلّمها لعضو 3.\n\nالاختبارات المطلوبة:\n1. عربية في المنتصف → TDOA = 0 ثانية\n2. عربية جنب المايك الأيمن → TDOA سالبة\n3. عربية جنب المايك الأيسر → TDOA موجبة\n4. اختبار مع ضوضاء عالية\n5. اختبار الدقة: الخطأ < 0.5 متر`,
            code: `import pytest
import numpy as np
from gcc_phat import gcc_phat
from localizer import localize_vehicle

def test_tdoa_center_vehicle():
    """عربية في المنتصف → تأخير = 0"""
    # نولد إشارتين متطابقتين
    sig = np.random.randn(4410)
    delay, dist = gcc_phat(sig, sig, 44100)
    assert abs(delay) < 0.001, f"Expected ~0, got {delay}"

def test_localization_accuracy():
    """اختبار دقة التحديد < 0.5 متر"""
    true_position = 45.0  # متر
    mics = create_mic_array()
    # توليد TDOA من موقع حقيقي
    tdoa_values = simulate_tdoa(mics, true_position)
    estimated, conf = localize_vehicle(
        list(zip(mics[::2], mics[1::2])),
        tdoa_values
    )
    error = abs(estimated - true_position)
    assert error < 0.5, f"Error too large: {error:.2f}m"`,
            lang: "python"
          },
          {
            title: "Interface للتكامل مع عضو 3",
            time: "2 ساعة",
            detail: `عضو 3 محتاج يستقبل البيانات بصيغة محددة متفق عليها.\nكل ما يحصل حدث صوتي عالي، بتبعت dict فيه:\n\n• position: الموقع على الطريق بالمتر\n• db_level: مستوى الصوت\n• timestamp: وقت الحدث\n• confidence: مدى ثقة الخوارزمية\n• mic_pair_id: رقم البير اللي اشتغل`,
            code: `def create_audio_event(position, db, confidence,
                        mic_pair_id):
    """
    الـ output النهائي اللي بيروح لعضو 3
    """
    import time
    return {
        'position'    : float(position),   # متر
        'db_level'    : float(db),         # dB
        'timestamp'   : time.time(),       # unix time
        'confidence'  : float(confidence), # 0.0 → 1.0
        'mic_pair_id' : int(mic_pair_id),  # 0 → 9
        'is_violation': db > 85.0
    }`,
            lang: "python"
          }
        ]
      }
    ]
  },
  {
    id: 2,
    emoji: "📷",
    name: "عضو 2",
    role: "Computer Vision Engineer",
    color: "#ff9644",
    dark: "#332200",
    weeks: "أسبوع 1 → 7",
    totalTasks: 20,
    summary: "مسؤول عن كل ما يخص الفيديو — رسم الطريق والعربيات وقراءة اللوحات",
    phases: [
      {
        title: "المرحلة 1 — تحضير البيئة",
        week: "أسبوع 1",
        icon: "⚙️",
        steps: [
          {
            title: "تنصيب المكتبات",
            time: "ساعة",
            detail: `المكتبات المطلوبة لعضو 2:\n\n• opencv-python → رسم الفيديو والـ frames\n• pillow → رسم اللوحات والنصوص\n• pytesseract → قراءة النصوص من الصورة (OCR)\n• numpy → العمليات على الصور\n\nبعد التنصيب محتاج كمان تنصب Tesseract OCR Engine على الجهاز من الموقع الرسمي.`,
            code: `pip install opencv-python pillow pytesseract numpy\n\n# بعدين نصّب Tesseract من:\n# https://github.com/UB-Mannheim/tesseract/wiki`,
            lang: "bash"
          },
          {
            title: "هيكل المجلدات",
            time: "30 دقيقة",
            detail: `video/\n├── vehicle.py        ← كلاس العربية\n├── road_renderer.py  ← رسم الطريق\n├── plate_gen.py      ← توليد اللوحات\n├── ocr_module.py     ← قراءة النمر\n├── tracker.py        ← تتبع العربيات\n└── tests/\n    └── test_ocr.py`,
            code: `video/\n├── vehicle.py\n├── road_renderer.py\n├── plate_gen.py\n├── ocr_module.py\n└── tracker.py`,
            lang: "text"
          }
        ]
      },
      {
        title: "المرحلة 2 — كلاس العربية",
        week: "أسبوع 1-2",
        icon: "🚗",
        steps: [
          {
            title: "بناء كلاس Vehicle",
            time: "3 ساعات",
            detail: `الكلاس ده بيمثل عربية واحدة في الـ simulation.\n\nكل عربية عندها:\n• position (x, y): موقعها على الطريق\n• speed: سرعتها بالمتر/ثانية\n• plate: نمرة اللوحة\n• noise_db: مستوى صوتها\n• color: لون العربية في الرسم\n• track_id: رقم تعريفي فريد\n\nالـ update() بيحدث موقعها كل frame.`,
            code: `import random
import string

class Vehicle:
    def __init__(self, start_y=-10, lane=1):
        self.x = 5.0 if lane == 1 else 5.0
        self.y = float(start_y)
        self.speed = random.uniform(8, 25)  # m/s
        self.noise_db = random.uniform(65, 100)
        self.plate = self._generate_plate()
        self.color = self._random_color()
        self.track_id = random.randint(1000, 9999)
        self.active = True
    
    def _generate_plate(self):
        """نمرة مصرية: حروف عربية + أرقام"""
        letters = random.choices('أبجدهوزحطيكلمنسعفصقرشت', k=3)
        numbers = random.randint(1000, 9999)
        return f"{''.join(letters)} {numbers}"
    
    def _random_color(self):
        colors = [(220,50,50),(50,150,220),(80,200,80),
                  (220,180,50),(150,100,220),(200,200,200)]
        return random.choice(colors)
    
    def update(self, dt):
        """تحديث الموقع كل frame"""
        self.y += self.speed * dt
        if self.y > 110:   # خرج من الطريق
            self.active = False`,
            lang: "python"
          },
          {
            title: "مدير العربيات (VehicleManager)",
            time: "2 ساعة",
            detail: `بنعمل كلاس بيتحكم في كل العربيات على الطريق.\n\nبيعمل إيه:\n• بيولّد عربيات جديدة بشكل دوري\n• بيحدث مواقع كل العربيات\n• بيشيل العربيات اللي خرجت من الطريق\n• بيدي الـ active vehicles list للـ renderer`,
            code: `class VehicleManager:
    def __init__(self, max_vehicles=5):
        self.vehicles = []
        self.max_vehicles = max_vehicles
        self.spawn_timer = 0
        self.spawn_interval = 3.0  # ثانية
    
    def update(self, dt):
        # حدّث كل العربيات
        for v in self.vehicles:
            v.update(dt)
        
        # شيل اللي خرجت
        self.vehicles = [v for v in self.vehicles 
                         if v.active]
        
        # ولّد عربية جديدة
        self.spawn_timer += dt
        if (self.spawn_timer >= self.spawn_interval and
                len(self.vehicles) < self.max_vehicles):
            self.vehicles.append(Vehicle())
            self.spawn_timer = 0
    
    def get_active(self):
        return self.vehicles`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 3 — رسم الطريق",
        week: "أسبوع 2-3",
        icon: "🎨",
        steps: [
          {
            title: "Road Renderer بـ OpenCV",
            time: "5 ساعات",
            detail: `بنرسم الطريق كـ top-view (منظر علوي) على frame.\n\nعناصر الـ frame:\n1. خلفية رمادية داكنة للأرض\n2. مستطيل رمادي للطريق\n3. خطوط صفراء متقطعة في المنتصف\n4. نقاط خضراء للمايكات\n5. العربيات مع لوحاتهم\n6. معلومات إضافية (dB, سرعة) فوق العربية\n\nكل حاجة بتتحدث كل frame بناءً على حالة الـ simulation.`,
            code: `import cv2
import numpy as np

class RoadRenderer:
    def __init__(self, width=800, height=600):
        self.W = width
        self.H = height
        # نسبة: 1 متر = كام pixel؟
        self.scale = self.H / 100  # 100 متر طول الطريق
        self.road_x = int(self.W * 0.3)
        self.road_w = int(self.W * 0.4)
    
    def draw_frame(self, vehicles, mics, violations):
        frame = np.full((self.H, self.W, 3),
                        (20, 25, 30), dtype=np.uint8)
        self._draw_road(frame)
        self._draw_mics(frame, mics)
        for v in vehicles:
            self._draw_vehicle(frame, v)
        self._draw_hud(frame, violations)
        return frame
    
    def _draw_road(self, frame):
        # أسفلت
        cv2.rectangle(frame,
            (self.road_x, 0),
            (self.road_x+self.road_w, self.H),
            (50,55,60), -1)
        # خطوط متقطعة
        cx = self.road_x + self.road_w//2
        for y in range(0, self.H, 40):
            cv2.line(frame,(cx,y),(cx,y+20),(200,200,0),2)
    
    def _draw_vehicle(self, frame, v):
        px = self.road_x + self.road_w//2 - 15
        py = int(v.y * self.scale) - 25
        # جسم العربية
        cv2.rectangle(frame,(px,py),(px+30,py+50),
                      v.color, -1)
        # لوحة الرقم
        self._draw_plate(frame, v, px, py)
        # مستوى الصوت
        if v.noise_db > 85:
            cv2.putText(frame, f"!{v.noise_db:.0f}dB",
                (px-10, py-10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.4, (0,50,255), 1)`,
            lang: "python"
          },
          {
            title: "رسم لوحة الأرقام",
            time: "3 ساعات",
            detail: `بنرسم لوحة رقمية حقيقية فوق كل عربية.\n\nالخطوات:\n1. نعمل صورة بيضاء صغيرة\n2. نكتب عليها النمرة بـ Pillow (يدعم العربي)\n3. نحولها لـ OpenCV format\n4. نحطها على الـ frame فوق العربية\n\nبنضيف كمان blur بسيط وتشويه لمحاكاة الكاميرا الحقيقية.`,
            code: `from PIL import Image, ImageDraw, ImageFont
import numpy as np

def generate_plate_image(plate_text, width=80, height=30):
    """رسم لوحة رقمية حقيقية"""
    img = Image.new('RGB', (width, height), (255,255,255))
    draw = ImageDraw.Draw(img)
    
    # لو عندك خط عربي:
    # font = ImageFont.truetype("arial.ttf", 14)
    font = ImageFont.load_default()
    
    # إطار أزرق
    draw.rectangle([0,0,width-1,height-1],
                   outline=(0,0,180), width=2)
    
    # النص في المنتصف
    draw.text((width//2, height//2), plate_text,
              fill=(0,0,0), font=font, anchor="mm")
    
    return np.array(img)  # تحويل لـ numpy للـ OpenCV`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 4 — OCR",
        week: "أسبوع 4-5",
        icon: "🔤",
        steps: [
          {
            title: "قراءة نمرة اللوحة",
            time: "4 ساعات",
            detail: `OCR = Optical Character Recognition = قراءة النص من الصورة.\n\nخطوات المعالجة قبل الـ OCR:\n1. crop الـ plate من صورة العربية\n2. تحويل لـ grayscale\n3. threshold لتحسين التباين\n4. resize لحجم أكبر (OCR أدق)\n5. pytesseract.image_to_string()\n\nبعدين بننظّف النص الناتج ونتحقق من صيغة اللوحة المصرية.`,
            code: `import pytesseract
import cv2
import numpy as np
import re

class PlateOCR:
    def __init__(self):
        # إعدادات Tesseract للأرقام والحروف
        self.config = '--psm 8 -c tessedit_char_whitelist=0123456789'
    
    def read_plate(self, plate_image):
        """قراءة نمرة اللوحة من صورة"""
        # 1. تحويل للرمادي
        if len(plate_image.shape) == 3:
            gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)
        else:
            gray = plate_image
        
        # 2. تكبير الصورة للدقة
        scale = 3
        large = cv2.resize(gray, None, fx=scale, fy=scale,
                          interpolation=cv2.INTER_CUBIC)
        
        # 3. Threshold لتحسين التباين
        _, binary = cv2.threshold(large, 0, 255,
                                  cv2.THRESH_BINARY+cv2.THRESH_OTSU)
        
        # 4. OCR
        text = pytesseract.image_to_string(binary, 
                                           config=self.config)
        
        return self._clean_plate(text.strip())
    
    def _clean_plate(self, text):
        """تنظيف النص الناتج"""
        cleaned = re.sub(r'[^0-9أ-ي ]', '', text)
        return cleaned if len(cleaned) >= 4 else "UNKNOWN"`,
            lang: "python"
          },
          {
            title: "Interface للتكامل مع عضو 3",
            time: "2 ساعة",
            detail: `عضو 3 محتاج يستقبل قائمة العربيات بصيغة محددة:\n\nكل عربية في القائمة عندها:\n• track_id: رقم تعريفي فريد\n• plate: نمرة اللوحة\n• position_y: موقعها بالمتر على الطريق\n• pixel_x: موقعها في الصورة\n• timestamp: وقت الكشف`,
            code: `def get_vehicle_list(vehicles, scale):
    """
    الـ output النهائي اللي بيروح لعضو 3
    """
    import time
    result = []
    for v in vehicles:
        result.append({
            'track_id'  : v.track_id,
            'plate'     : v.plate,
            'position_y': float(v.y),    # متر
            'pixel_x'   : int(v.y*scale),# pixel
            'speed'     : float(v.speed),
            'timestamp' : time.time()
        })
    return result`,
            lang: "python"
          }
        ]
      }
    ]
  },
  {
    id: 3,
    emoji: "🔗",
    name: "عضو 3",
    role: "Fusion & Backend Engineer",
    color: "#aa88ff",
    dark: "#220033",
    weeks: "أسبوع 1 → 8",
    totalTasks: 20,
    summary: "بيجمع ناتج عضو 1 وعضو 2 ويطابقهم ويخزن المخالفات",
    phases: [
      {
        title: "المرحلة 1 — تحضير البيئة",
        week: "أسبوع 1-2",
        icon: "⚙️",
        steps: [
          {
            title: "تنصيب المكتبات",
            time: "ساعة",
            detail: `المكتبات المطلوبة لعضو 3:\n\n• sqlalchemy → ORM للتعامل مع SQLite\n• pandas → تحليل البيانات وتصدير Excel\n• openpyxl → كتابة ملفات Excel\n• scipy → Hungarian algorithm للمطابقة\n• pytest → اختبارات`,
            code: `pip install sqlalchemy pandas openpyxl scipy pytest`,
            lang: "bash"
          },
          {
            title: "تصميم Database Schema",
            time: "3 ساعات",
            detail: `قبل ما تكتب كود، ارسم تصميم قاعدة البيانات:\n\nجدول violations:\n• id (primary key)\n• plate (نمرة اللوحة)\n• db_level (مستوى الصوت)\n• position (موقع على الطريق)\n• timestamp (وقت المخالفة)\n• audio_confidence (دقة تحديد الصوت)\n• screenshot_path (مسار الصورة)\n\nجدول simulation_runs:\n• run_id\n• start_time\n• settings (JSON)\n• total_violations`,
            code: `-- violations table\nCREATE TABLE violations (\n    id        INTEGER PRIMARY KEY,\n    plate     TEXT NOT NULL,\n    db_level  REAL,\n    position  REAL,\n    timestamp DATETIME,\n    confidence REAL,\n    screenshot TEXT\n);\n\n-- simulation_runs table  \nCREATE TABLE simulation_runs (\n    run_id     INTEGER PRIMARY KEY,\n    start_time DATETIME,\n    settings   TEXT\n);`,
            lang: "sql"
          }
        ]
      },
      {
        title: "المرحلة 2 — قاعدة البيانات",
        week: "أسبوع 2-3",
        icon: "🗄️",
        steps: [
          {
            title: "إنشاء Database Models بـ SQLAlchemy",
            time: "4 ساعات",
            detail: `SQLAlchemy بيخليك تتعامل مع قاعدة البيانات زي ما بتتعامل مع كلاسات Python عادية بدون SQL مباشر.\n\nكل كلاس = جدول في قاعدة البيانات.\nكل attribute = عمود في الجدول.\n\nالـ DatabaseManager بيوفر:\n• add_violation() → إضافة مخالفة جديدة\n• get_all() → جلب كل المخالفات\n• search_by_plate() → البحث بالنمرة\n• get_stats() → إحصاءات للـ dashboard`,
            code: `from sqlalchemy import create_engine, Column
from sqlalchemy import Integer, Float, String, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

Base = declarative_base()

class Violation(Base):
    __tablename__ = 'violations'
    
    id         = Column(Integer, primary_key=True)
    plate      = Column(String, nullable=False)
    db_level   = Column(Float)
    position   = Column(Float)
    timestamp  = Column(DateTime, default=datetime.now)
    confidence = Column(Float)
    screenshot = Column(String)  # مسار الصورة

class DatabaseManager:
    def __init__(self, db_path='violations.db'):
        self.engine = create_engine(f'sqlite:///{db_path}')
        Base.metadata.create_all(self.engine)
        Session = sessionmaker(bind=self.engine)
        self.session = Session()
    
    def add_violation(self, plate, db_level,
                      position, confidence):
        v = Violation(plate=plate, db_level=db_level,
                      position=position,
                      confidence=confidence)
        self.session.add(v)
        self.session.commit()
        return v.id
    
    def get_all(self):
        return self.session.query(Violation)\
               .order_by(Violation.timestamp.desc()).all()
    
    def search_by_plate(self, plate):
        return self.session.query(Violation)\
               .filter(Violation.plate.contains(plate)).all()`,
            lang: "python"
          },
          {
            title: "تصدير Excel بـ Pandas",
            time: "2 ساعة",
            detail: `بنحوّل البيانات من قاعدة البيانات لـ DataFrame ثم لـ Excel.\n\nالـ Excel بيحتوي على:\n• Sheet 1: كل المخالفات\n• Sheet 2: إحصاءات (أكتر نمر مخالفة، متوسط dB...)\n• Sheet 3: رسم بياني تلقائي\n\nبنضيف formatting: لون أحمر للخلايا فوق 90 dB مثلاً.`,
            code: `import pandas as pd
from openpyxl.styles import PatternFill, Font

def export_to_excel(db_manager, filename='report.xlsx'):
    violations = db_manager.get_all()
    
    # تحويل للـ DataFrame
    data = [{
        'النمرة'     : v.plate,
        'مستوى الصوت': v.db_level,
        'الموقع(م)'  : v.position,
        'الوقت'      : v.timestamp,
        'الدقة'      : v.confidence
    } for v in violations]
    
    df = pd.DataFrame(data)
    
    with pd.ExcelWriter(filename,engine='openpyxl') as w:
        df.to_excel(w, sheet_name='المخالفات', index=False)
        
        # إحصاءات
        stats = df.groupby('النمرة').size()\
                  .reset_index(name='عدد المخالفات')
        stats.to_excel(w, sheet_name='الإحصاءات',
                       index=False)
    
    return filename`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 3 — Fusion Engine",
        week: "أسبوع 4-6",
        icon: "🔗",
        steps: [
          {
            title: "خوارزمية مطابقة بسيطة",
            time: "4 ساعات",
            detail: `الـ Fusion Engine بياخد:\n• audio_event من عضو 1 (موقع الصوت + dB)\n• vehicle_list من عضو 2 (مواقع العربيات)\n\nوبيحاول يطابق: أي عربية هي اللي عملت الصوت ده؟\n\nطريقة المطابقة:\n1. نحول موقع الأوديو من متر لـ pixel\n2. نحسب المسافة بين موقع الصوت وكل عربية\n3. نختار أقرب عربية (لو المسافة < threshold)\n4. نتحقق من التوقيت: فرق < 500ms`,
            code: `class FusionEngine:
    def __init__(self, db_manager,
                 distance_threshold=5.0,
                 time_threshold=0.5):
        self.db = db_manager
        self.dist_thresh = distance_threshold
        self.time_thresh = time_threshold
    
    def process(self, audio_event, vehicle_list):
        """
        audio_event: من عضو 1
        vehicle_list: من عضو 2
        """
        if not audio_event['is_violation']:
            return None  # مش مخالفة
        
        audio_pos = audio_event['position']
        audio_time = audio_event['timestamp']
        
        best_match = None
        min_distance = float('inf')
        
        for vehicle in vehicle_list:
            # فرق المسافة
            dist = abs(vehicle['position_y'] - audio_pos)
            # فرق الوقت
            time_diff = abs(vehicle['timestamp'] - audio_time)
            
            if (dist < self.dist_thresh and
                    time_diff < self.time_thresh and
                    dist < min_distance):
                min_distance = dist
                best_match = vehicle
        
        if best_match:
            # تسجيل المخالفة
            vid = self.db.add_violation(
                plate      = best_match['plate'],
                db_level   = audio_event['db_level'],
                position   = audio_pos,
                confidence = audio_event['confidence']
            )
            return {'violation_id': vid,
                    'plate': best_match['plate'],
                    'db': audio_event['db_level']}
        return None`,
            lang: "python"
          },
          {
            title: "Hungarian Algorithm لأكثر من عربية",
            time: "5 ساعات",
            detail: `لو في أكثر من عربية في نفس الوقت ومفيش طريقة تعرف أنهي عربية عملت الصوت — بنستخدم Hungarian Algorithm.\n\nالخوارزمية بتبني Cost Matrix:\n• كل صف = حدث صوتي\n• كل عمود = عربية\n• كل خلية = تكلفة المطابقة (مسافة + وقت)\n\nبعدين بتلاقي أفضل تطابق يقلل التكلفة الإجمالية.`,
            code: `from scipy.optimize import linear_sum_assignment
import numpy as np

def hungarian_match(audio_events, vehicle_list):
    if not audio_events or not vehicle_list:
        return []
    
    n_audio = len(audio_events)
    n_vehicles = len(vehicle_list)
    
    # بناء Cost Matrix
    cost_matrix = np.zeros((n_audio, n_vehicles))
    
    for i, ae in enumerate(audio_events):
        for j, veh in enumerate(vehicle_list):
            dist = abs(ae['position'] - veh['position_y'])
            t_diff = abs(ae['timestamp'] - veh['timestamp'])
            
            # التكلفة = مسافة + وزن التوقيت
            cost_matrix[i, j] = dist + t_diff * 10
    
    # Hungarian Algorithm
    row_ind, col_ind = linear_sum_assignment(cost_matrix)
    
    matches = []
    for r, c in zip(row_ind, col_ind):
        if cost_matrix[r, c] < 10:  # threshold
            matches.append({
                'audio' : audio_events[r],
                'vehicle': vehicle_list[c],
                'cost'  : cost_matrix[r, c]
            })
    
    return matches`,
            lang: "python"
          }
        ]
      }
    ]
  },
  {
    id: 4,
    emoji: "🖥️",
    name: "عضو 4",
    role: "GUI & Packaging Engineer",
    color: "#ffdd44",
    dark: "#333300",
    weeks: "أسبوع 1 → 10",
    totalTasks: 22,
    summary: "مسؤول عن الواجهة الكاملة اللي الـ examiner هيشوفها والـ .exe النهائي",
    phases: [
      {
        title: "المرحلة 1 — تعلم PyQt5",
        week: "أسبوع 1",
        icon: "📚",
        steps: [
          {
            title: "تنصيب ومعرفة أساسيات PyQt5",
            time: "3 ساعات تعلم",
            detail: `PyQt5 هي المكتبة اللي بنعمل بيها GUI في Python.\n\nأهم Widgets محتاجها:\n• QMainWindow → الشاشة الرئيسية\n• QWidget → أي عنصر على الشاشة\n• QPushButton → زر\n• QLabel → نص أو صورة\n• QSlider → شريط تمرير\n• QTableWidget → جدول\n• QTimer → لتشغيل حاجة كل X ثانية\n\nأهم Concept: كل حاجة بتحصل عن طريق Signals & Slots.`,
            code: `pip install PyQt5 pyqtgraph matplotlib\n\n# مثال Hello World بـ PyQt5:\nfrom PyQt5.QtWidgets import QApplication, QLabel\nimport sys\n\napp = QApplication(sys.argv)\nlabel = QLabel("مرحبا بالعالم!")\nlabel.show()\nsys.exit(app.exec_())`,
            lang: "python"
          },
          {
            title: "هيكل ملفات الـ GUI",
            time: "30 دقيقة",
            detail: `gui/\n├── main_window.py     ← الشاشة الرئيسية\n├── road_view.py       ← قسم الطريق\n├── audio_panel.py     ← قسم الأوديو\n├── control_panel.py   ← قسم التحكم\n├── violations_table.py← جدول المخالفات\n├── analytics.py       ← التقارير\n├── styles.py          ← ألوان وخطوط\n└── main.py            ← نقطة البداية`,
            code: `gui/\n├── main_window.py\n├── road_view.py\n├── audio_panel.py\n├── control_panel.py\n├── violations_table.py\n├── analytics.py\n└── main.py`,
            lang: "text"
          }
        ]
      },
      {
        title: "المرحلة 2 — Main Window",
        week: "أسبوع 2-3",
        icon: "🪟",
        steps: [
          {
            title: "بناء الشاشة الرئيسية",
            time: "6 ساعات",
            detail: `الـ Main Window بتتقسم لـ 4 أقسام بـ QSplitter:\n\nاليسار: Control Panel (200px)\nاليمين: 3 أقسام فوق بعض:\n  - Road View (أكبر جزء)\n  - Audio Monitor\n  - Violations Table\n\nفي الأول Toolbar فيه الأزرار:\nStart | Stop | Reset | Export | Analytics\n\nفي الأسفل Status Bar:\nعدد المخالفات | حالة النظام | الوقت`,
            code: `from PyQt5.QtWidgets import *
from PyQt5.QtCore import QTimer, Qt
from PyQt5.QtGui import QFont

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("🎙️ Vehicle Noise Detection")
        self.setGeometry(100, 100, 1400, 900)
        self._setup_style()
        self._build_toolbar()
        self._build_central()
        self._build_statusbar()
        
        # Timer للـ simulation loop (30 FPS)
        self.timer = QTimer()
        self.timer.timeout.connect(self.simulation_step)
        self.is_running = False
    
    def _setup_style(self):
        self.setStyleSheet("""
            QMainWindow { background: #0d1117; }
            QWidget { 
                background: #0d1117; 
                color: #c8d8e8;
                font-family: 'Courier New';
            }
            QPushButton {
                background: #1e2a3a;
                border: 1px solid #2a4060;
                border-radius: 6px;
                padding: 6px 14px;
                color: #00ff88;
            }
            QPushButton:hover { background: #2a3a4a; }
        """)`,
            lang: "python"
          },
          {
            title: "Toolbar والأزرار",
            time: "2 ساعة",
            detail: `بنضيف Toolbar في أعلى الشاشة.\n\nكل زر له function:\n• ▶ Start → يبدأ الـ timer\n• ⏸ Pause → يوقف الـ timer\n• ⏹ Reset → يمسح كل حاجة\n• 📊 Analytics → يفتح شاشة التحليل\n• 📤 Export → يصدر Excel\n• ⚙️ Settings → نافذة الإعدادات`,
            code: `def _build_toolbar(self):
    toolbar = self.addToolBar("Main")
    toolbar.setMovable(False)
    
    actions = [
        ("▶ Start",    self.start_simulation, "#00ff88"),
        ("⏸ Pause",   self.pause_simulation, "#ffdd44"),
        ("⏹ Reset",   self.reset_simulation, "#ff6464"),
        ("📊 Analytics",self.show_analytics, "#aa88ff"),
        ("📤 Export",  self.export_excel,    "#00ccff"),
    ]
    
    for text, func, color in actions:
        btn = QPushButton(text)
        btn.clicked.connect(func)
        btn.setStyleSheet(f"""
            QPushButton {{
                color: {color};
                border: 1px solid {color}44;
                background: {color}11;
            }}
        """)
        toolbar.addWidget(btn)
        toolbar.addSeparator()
    
    # عداد المخالفات
    self.violation_counter = QLabel("⚠️ المخالفات: 0")
    self.violation_counter.setStyleSheet("color: #ff4444; font-weight: bold;")
    toolbar.addWidget(self.violation_counter)`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 3 — Road View Widget",
        week: "أسبوع 3-4",
        icon: "🛣️",
        steps: [
          {
            title: "رسم الطريق في PyQt5",
            time: "6 ساعات",
            detail: `بنعمل Custom Widget ترسم فيه الطريق.\n\nفي PyQt5، الرسم بيبقى في دالة paintEvent() بـ QPainter.\n\nكل مرة الـ timer بيشتغل:\n1. بنحدث حالة الـ simulation\n2. بنستدعي update() على الـ widget\n3. PyQt5 بيستدعي paintEvent() تلقائياً\n4. بنرسم كل حاجة من أول`,
            code: `from PyQt5.QtWidgets import QWidget
from PyQt5.QtGui import QPainter, QColor, QPen, QFont
from PyQt5.QtCore import Qt

class RoadViewWidget(QWidget):
    def __init__(self):
        super().__init__()
        self.vehicles = []
        self.mics = []
        self.highlighted = []  # عربيات مخالفة
        self.setMinimumSize(400, 500)
    
    def update_data(self, vehicles, mics, violations):
        self.vehicles = vehicles
        self.mics = mics
        self.highlighted = [v['plate'] for v in violations]
        self.update()  # يطلب إعادة الرسم
    
    def paintEvent(self, event):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        W, H = self.width(), self.height()
        scale = H / 100  # pixel per meter
        
        # خلفية
        p.fillRect(0,0,W,H, QColor(13,17,23))
        
        # الطريق
        road_x = int(W*0.35)
        road_w = int(W*0.30)
        p.fillRect(road_x,0,road_w,H, QColor(26,31,40))
        
        # المايكات
        p.setBrush(QColor("#00ff88"))
        for mic in self.mics:
            y = int(mic.y * scale)
            x = road_x - 15 if mic.x == 0 else road_x+road_w+5
            p.drawEllipse(x,y-5,10,10)
        
        # العربيات
        for v in self.vehicles:
            is_violation = v.plate in self.highlighted
            color = QColor(255,50,50) if is_violation else QColor(*v.color)
            p.setBrush(color)
            y = int(v.y * scale) - 20
            x = road_x + road_w//2 - 12
            p.drawRoundedRect(x, y, 24, 40, 4, 4)`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 4 — Audio Panel",
        week: "أسبوع 4-5",
        icon: "📊",
        steps: [
          {
            title: "dB Meter و Waveform",
            time: "5 ساعات",
            detail: `قسم الأوديو بيتكون من:\n\n1. dB Bars: 10 bars (واحد لكل بير) بيتحركوا حسب مستوى الصوت\n   • أخضر: تحت 75 dB\n   • أصفر: 75-85 dB\n   • أحمر: فوق 85 dB (مخالفة)\n\n2. TDOA Display: بيوضح التأخير الزمني والموقع المحسوب\n\n3. رقم dB أكبر مخالفة حالياً`,
            code: `class AudioPanel(QWidget):
    def __init__(self):
        super().__init__()
        self.db_values = [0] * 10  # dB لكل بير
        self.setMinimumHeight(150)
    
    def update_audio(self, db_values_list):
        self.db_values = db_values_list
        self.update()
    
    def paintEvent(self, event):
        p = QPainter(self)
        W, H = self.width(), self.height()
        
        bar_w = (W - 20) // 10
        
        # خط الـ threshold
        thresh_y = int(H * (1 - 85/120))
        p.setPen(QPen(QColor("#ff4444"), 1, Qt.DashLine))
        p.drawLine(0, thresh_y, W, thresh_y)
        p.drawText(5, thresh_y-3, "85 dB")
        
        for i, db in enumerate(self.db_values):
            bar_h = int(H * (db / 120))
            x = 10 + i * bar_w
            y = H - bar_h
            
            # لون حسب المستوى
            if db > 85:
                color = QColor(255,50,50)
            elif db > 75:
                color = QColor(255,220,50)
            else:
                color = QColor(0,255,136)
            
            p.fillRect(x, y, bar_w-3, bar_h, color)
            p.drawText(x, H-2, f"P{i+1}")`,
            lang: "python"
          }
        ]
      },
      {
        title: "المرحلة 5 — التجميع والـ .exe",
        week: "أسبوع 8-10",
        icon: "📦",
        steps: [
          {
            title: "ربط كل الـ Modules مع بعض",
            time: "6 ساعات",
            detail: `ده أصعب خطوة — هتربط:\n• عضو 1: AudioEngine\n• عضو 2: VideoEngine\n• عضو 3: FusionEngine + DatabaseManager\n• عضو 4: MainWindow\n\nالـ MainWindow بيعمل QTimer كل 33ms (30 FPS).\nكل tick:\n1. استدعي AudioEngine.step()\n2. استدعي VideoEngine.step()\n3. بعت النتائج لـ FusionEngine.process()\n4. لو في violation → حدّث الـ GUI\n5. update() على كل الـ widgets`,
            code: `def simulation_step(self):
    """بتشتغل كل 33ms (30 FPS)"""
    dt = 0.033
    
    # 1. تحديث العربيات
    self.video_engine.update(dt)
    vehicles = self.video_engine.get_vehicle_list()
    
    # 2. معالجة الصوت
    audio_events = self.audio_engine.process(
        vehicles, dt
    )
    
    # 3. Fusion ولو في مخالفة حدّث الـ DB
    for event in audio_events:
        result = self.fusion.process(event, vehicles)
        if result:
            self._on_violation(result)
    
    # 4. تحديث الـ GUI
    self.road_view.update_data(
        vehicles, 
        self.audio_engine.mics,
        self.recent_violations
    )
    self.audio_panel.update_audio(
        self.audio_engine.get_db_levels()
    )`,
            lang: "python"
          },
          {
            title: "تحويل لـ .exe بـ PyInstaller",
            time: "3 ساعات",
            detail: `بعد ما كل حاجة تشتغل صح، بنحولها لـ .exe واحد.\n\nخطوات التحويل:\n1. نثبّت PyInstaller\n2. نشغل أمر التحويل\n3. نضيف أي ملفات إضافية (صور، خطوط)\n4. نختبر على جهاز ثاني\n\nالـ --onefile بيجمع كل حاجة في ملف واحد.\nالـ --windowed بيمنع ظهور terminal window.`,
            code: `# تنصيب PyInstaller\npip install pyinstaller\n\n# تحويل المشروع لـ .exe\npyinstaller \\\n    --onefile \\\n    --windowed \\\n    --icon=icon.ico \\\n    --name="NoiseDetector" \\\n    --add-data "assets;assets" \\\n    main.py\n\n# النتيجة في مجلد dist/\n# dist/NoiseDetector.exe`,
            lang: "bash"
          }
        ]
      }
    ]
  }
];

export default function DetailedPlans() {
  const [activeMember, setActiveMember] = useState(1);
  const [openPhase, setOpenPhase] = useState(0);
  const [openStep, setOpenStep] = useState(null);

  const member = MEMBERS.find(m => m.id === activeMember);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#070b12",
      fontFamily: "'Courier New', monospace",
      color: "#c8d8e8",
      padding: "16px",
      direction: "rtl"
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ fontSize: 10, color: "#2a4060", letterSpacing: 3, marginBottom: 4 }}>
          DETAILED MEMBER PLANS — STEP BY STEP
        </div>
        <div style={{
          fontSize: 20, fontWeight: "bold",
          background: "linear-gradient(90deg,#00ff88,#ff9644,#aa88ff,#ffdd44)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>
          📋 الخطة التفصيلية لكل عضو
        </div>
      </div>

      {/* Member selector */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 20, flexWrap: "wrap" }}>
        {MEMBERS.map(m => (
          <button key={m.id} onClick={() => { setActiveMember(m.id); setOpenPhase(0); setOpenStep(null); }}
            style={{
              padding: "10px 18px", borderRadius: 12, cursor: "pointer",
              background: activeMember === m.id ? `${m.color}18` : "rgba(255,255,255,0.02)",
              border: `2px solid ${activeMember === m.id ? m.color : "rgba(255,255,255,0.07)"}`,
              color: activeMember === m.id ? m.color : "#4a6080",
              fontFamily: "monospace", transition: "all 0.2s",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              minWidth: 120
            }}>
            <span style={{ fontSize: 22 }}>{m.emoji}</span>
            <span style={{ fontSize: 11, fontWeight: "bold" }}>{m.name}</span>
            <span style={{ fontSize: 9, opacity: 0.7 }}>{m.role.split(" ")[0]}</span>
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto" }}>

        {/* Member header */}
        <div style={{
          background: `${member.color}0c`,
          border: `1px solid ${member.color}33`,
          borderRadius: 14, padding: 16, marginBottom: 16,
          display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap"
        }}>
          <div style={{ fontSize: 48 }}>{member.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: "bold", color: member.color, marginBottom: 4 }}>
              {member.name} — {member.role}
            </div>
            <div style={{ fontSize: 11, color: "#6080a0", lineHeight: 1.6, marginBottom: 10 }}>
              {member.summary}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { label: "المدة", val: member.weeks },
                { label: "إجمالي المهام", val: `${member.totalTasks} مهمة` },
                { label: "المراحل", val: `${member.phases.length} مراحل` },
              ].map(({ label, val }) => (
                <div key={label} style={{
                  padding: "4px 10px", borderRadius: 8,
                  background: `${member.color}12`,
                  border: `1px solid ${member.color}28`
                }}>
                  <span style={{ fontSize: 9, color: "#4a6080" }}>{label}: </span>
                  <span style={{ fontSize: 10, color: member.color, fontWeight: "bold" }}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Phases */}
        {member.phases.map((phase, pi) => (
          <div key={pi} style={{ marginBottom: 10 }}>
            {/* Phase header */}
            <div
              onClick={() => setOpenPhase(openPhase === pi ? null : pi)}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "12px 16px",
                borderRadius: openPhase === pi ? "10px 10px 0 0" : 10,
                cursor: "pointer",
                background: openPhase === pi ? `${member.color}10` : "rgba(255,255,255,0.02)",
                border: `1px solid ${openPhase === pi ? member.color+"44" : "rgba(255,255,255,0.07)"}`,
                transition: "all 0.2s", userSelect: "none"
              }}>
              <div style={{
                width: 34, height: 34, borderRadius: "50%",
                background: `${member.color}18`,
                border: `2px solid ${member.color}55`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, flexShrink: 0
              }}>{phase.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: "bold", color: member.color }}>{phase.title}</div>
                <div style={{ fontSize: 10, color: "#4a6080", marginTop: 1 }}>{phase.week}</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{
                  fontSize: 9, padding: "2px 7px", borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  color: "#4a6080"
                }}>{phase.steps.length} خطوات</span>
                <span style={{
                  fontSize: 13, color: member.color,
                  transform: openPhase === pi ? "rotate(90deg)" : "none",
                  transition: "transform 0.2s", display: "inline-block"
                }}>▶</span>
              </div>
            </div>

            {/* Phase content */}
            {openPhase === pi && (
              <div style={{
                background: "rgba(0,0,0,0.3)",
                border: `1px solid ${member.color}22`,
                borderTop: "none",
                borderRadius: "0 0 10px 10px",
                padding: "12px 14px"
              }}>
                {phase.steps.map((step, si) => {
                  const stepKey = `${pi}-${si}`;
                  const isOpen = openStep === stepKey;
                  return (
                    <div key={si} style={{ marginBottom: 8 }}>
                      {/* Step header */}
                      <div
                        onClick={() => setOpenStep(isOpen ? null : stepKey)}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          padding: "10px 14px",
                          borderRadius: isOpen ? "8px 8px 0 0" : 8,
                          cursor: "pointer",
                          background: isOpen ? `${member.color}0d` : "rgba(255,255,255,0.025)",
                          border: `1px solid ${isOpen ? member.color+"33" : "rgba(255,255,255,0.06)"}`,
                          transition: "all 0.15s", userSelect: "none"
                        }}>
                        <div style={{
                          width: 22, height: 22, borderRadius: 5,
                          background: `${member.color}18`,
                          border: `1px solid ${member.color}44`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 9, color: member.color, fontWeight: "bold", flexShrink: 0
                        }}>{si + 1}</div>
                        <span style={{ flex: 1, fontSize: 12, fontWeight: "bold", color: isOpen ? member.color : "#a0b0c0" }}>
                          {step.title}
                        </span>
                        <span style={{
                          fontSize: 9, padding: "2px 7px", borderRadius: 6,
                          background: "rgba(0,204,255,0.07)",
                          border: "1px solid rgba(0,204,255,0.15)",
                          color: "#00ccff", whiteSpace: "nowrap"
                        }}>⏱ {step.time}</span>
                        <span style={{
                          fontSize: 11, color: member.color,
                          transform: isOpen ? "rotate(90deg)" : "none",
                          transition: "transform 0.2s", display: "inline-block", marginRight: 2
                        }}>▶</span>
                      </div>

                      {/* Step detail */}
                      {isOpen && (
                        <div style={{
                          background: "#060c14",
                          border: `1px solid ${member.color}18`,
                          borderTop: "none",
                          borderRadius: "0 0 8px 8px",
                          padding: "14px 16px"
                        }}>
                          {/* Explanation */}
                          <div style={{
                            marginBottom: 14,
                            padding: "10px 14px",
                            background: "rgba(255,255,255,0.025)",
                            borderRadius: 7,
                            borderRight: `3px solid ${member.color}66`
                          }}>
                            <div style={{ fontSize: 9, color: member.color, marginBottom: 6, fontWeight: "bold", letterSpacing: 1 }}>
                              📖 الشرح
                            </div>
                            {step.detail.split("\n").map((line, li) => (
                              <div key={li} style={{
                                fontSize: 11,
                                color: line.startsWith("•") ? "#a0b8d0" : line === "" ? undefined : "#7090a8",
                                lineHeight: 1.8,
                                fontFamily: line.startsWith("•") || line.includes(":") ? "monospace" : "monospace"
                              }}>
                                {line === "" ? <br /> : line}
                              </div>
                            ))}
                          </div>

                          {/* Code */}
                          {step.code && (
                            <div>
                              <div style={{ fontSize: 9, color: "#00ccff", marginBottom: 6, fontWeight: "bold", letterSpacing: 1 }}>
                                💻 الكود
                              </div>
                              <pre style={{
                                background: "#030810",
                                border: "1px solid rgba(0,204,255,0.12)",
                                borderRadius: 7,
                                padding: "12px 14px",
                                fontSize: 10,
                                color: "#7aff9a",
                                overflowX: "auto",
                                direction: "ltr",
                                lineHeight: 1.7,
                                margin: 0,
                                fontFamily: "'Courier New', monospace",
                                whiteSpace: "pre"
                              }}>{step.code}</pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {pi < member.phases.length - 1 && (
              <div style={{ textAlign: "center", padding: "3px 0", color: "#1a2a3a", fontSize: 14 }}>↓</div>
            )}
          </div>
        ))}

        {/* Tips box */}
        <div style={{
          marginTop: 14,
          background: "rgba(0,0,0,0.3)",
          border: `1px solid ${member.color}22`,
          borderRadius: 10,
          padding: 14
        }}>
          <div style={{ fontSize: 11, color: member.color, marginBottom: 10, fontWeight: "bold" }}>
            💡 نصائح لـ {member.name}
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            {[
              "ابدأ بأبسط نسخة من الكود وشيلها تشتغل، بعدين حسّنها.",
              "اعمل git commit بعد كل خطوة صح.",
              `لما تخلص Phase كاملة، بعت نتيجة للفريق وتأكد إن الـ interface متوافق.`,
              "لو واجهت مشكلة +30 دقيقة، اسأل الفريق فوراً."
            ].map((tip, i) => (
              <div key={i} style={{ display: "flex", gap: 8, fontSize: 11, color: "#6080a0" }}>
                <span style={{ color: member.color, flexShrink: 0 }}>◆</span>
                {tip}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
