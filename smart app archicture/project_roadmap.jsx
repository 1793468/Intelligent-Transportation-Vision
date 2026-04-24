import { useState } from "react";

const PHASES = [
  {
    id: 1,
    icon: "📐",
    title: "Phase 1 — التخطيط والتصميم",
    subtitle: "System Design & Architecture",
    color: "#00ff88",
    duration: "أسبوع 1-2",
    tasks: [
      {
        title: "تحديد المتطلبات",
        items: [
          "تحديد حد الإزعاج المسموح (مثلاً 85 dB)",
          "تحديد سرعة العربيات المستهدفة (0–120 km/h)",
          "تحديد دقة التحديد المطلوبة (± 0.5 م)",
          "تحديد latency مقبول للنظام (< 500ms)",
        ]
      },
      {
        title: "تصميم Architecture",
        items: [
          "رسم block diagram كامل للنظام",
          "تحديد بروتوكول التواصل بين المايكات والسيرفر",
          "اختيار edge vs cloud processing",
          "تصميم database schema للمخالفات",
        ]
      },
      {
        title: "اختيار الـ Hardware",
        items: [
          "نوع المايكروفون: MEMS مثلاً SPH0645 أو ICS-43434",
          "كاميرا: IP Camera 4K مع IR للليل",
          "Processing unit: Nvidia Jetson Nano / Orin",
          "ADC: 24-bit لدقة عالية في التقاط الصوت",
        ]
      }
    ]
  },
  {
    id: 2,
    icon: "🎙️",
    title: "Phase 2 — نظام الأوديو",
    subtitle: "Audio Detection & TDOA",
    color: "#00ccff",
    duration: "أسبوع 3-5",
    tasks: [
      {
        title: "جمع وتحضير البيانات الصوتية",
        items: [
          "تسجيل عينات صوت عربيات بمستويات مختلفة",
          "تسجيل ضوضاء خلفية (ريح، مشاة، أمطار)",
          "بناء dataset: صوت عالي vs صوت عادي vs ضوضاء",
          "Labeling البيانات مع مستوى dB الحقيقي",
        ]
      },
      {
        title: "معالجة الإشارة",
        items: [
          "تطبيق Band-pass filter (20Hz - 20kHz)",
          "Noise gate لحذف الصوت تحت threshold",
          "حساب SPL (Sound Pressure Level) بالـ dB",
          "تطبيق GCC-PHAT لحساب TDOA",
        ]
      },
      {
        title: "خوارزمية TDOA",
        items: [
          "تزامن كل المايكات عن طريق NTP أو GPS PPS",
          "حساب TDOA لكل بير مايكات",
          "triangulation لتحديد الموقع الدقيق",
          "تصحيح سرعة الصوت حسب درجة الحرارة",
        ]
      },
      {
        title: "اختبار الأوديو",
        items: [
          "اختبار في بيئة مضبوطة (anechoic chamber)",
          "قياس دقة الـ TDOA مقارنة بموقع حقيقي",
          "اختبار مع أكثر من عربية في نفس الوقت",
          "قياس أداء في ظروف رياح وأمطار",
        ]
      }
    ]
  },
  {
    id: 3,
    icon: "📷",
    title: "Phase 3 — نظام الفيديو",
    subtitle: "Computer Vision Pipeline",
    color: "#ff9644",
    duration: "أسبوع 4-7",
    tasks: [
      {
        title: "جمع بيانات الفيديو",
        items: [
          "تسجيل فيديو عربيات بزوايا مختلفة",
          "جمع صور لوحات مصرية لتدريب OCR",
          "بناء dataset: نهار / ليل / أمطار / ضباب",
          "Annotation باستخدام LabelImg أو Roboflow",
        ]
      },
      {
        title: "Vehicle Detection",
        items: [
          "Fine-tune YOLOv8 على بيانات عربيات مصرية",
          "تحديد classes: سيارة، موتوسيكل، أتوبيس، نقل",
          "تحسين الأداء في إضاءة منخفضة",
          "تطبيق ByteTrack لتتبع العربيات عبر الفريمات",
        ]
      },
      {
        title: "License Plate Recognition",
        items: [
          "كشف اللوحة: YOLO أو specialized plate detector",
          "تحسين الصورة: super resolution + deblur",
          "OCR مع دعم اللوحات المصرية والأرقام العربية",
          "post-processing للتحقق من صيغة اللوحة",
        ]
      },
      {
        title: "اختبار الفيديو",
        items: [
          "قياس mAP على test dataset",
          "اختبار في سرعات مختلفة (30-120 km/h)",
          "قياس FPS على target hardware",
          "اختبار دقة OCR على لوحات مختلفة",
        ]
      }
    ]
  },
  {
    id: 4,
    icon: "🔗",
    title: "Phase 4 — Fusion Engine",
    subtitle: "Audio-Video Synchronization",
    color: "#ff6496",
    duration: "أسبوع 7-9",
    tasks: [
      {
        title: "تزامن الإشارات",
        items: [
          "مزامنة timestamps الأوديو والفيديو",
          "تعويض latency كل جهاز بشكل منفصل",
          "بناء shared timeline لكل الأحداث",
          "اختبار التزامن تحت تحميل عالي",
        ]
      },
      {
        title: "خوارزمية المطابقة",
        items: [
          "تحويل موقع الأوديو (متر) لموقع الفيديو (pixel)",
          "Hungarian algorithm لمطابقة أكثر من عربية",
          "Kalman filter لتتبع العربية بين الفريمات",
          "confidence score لكل عملية مطابقة",
        ]
      },
      {
        title: "معالجة Concurrent Vehicles",
        items: [
          "فصل مصادر الصوت: ICA أو beamforming",
          "tracking منفصل لكل عربية",
          "تعامل مع حالة عربيتين جنب بعض",
          "priority system للحالات الحرجة",
        ]
      }
    ]
  },
  {
    id: 5,
    icon: "🗄️",
    title: "Phase 5 — Backend & Database",
    subtitle: "Data Storage & Management",
    color: "#aa88ff",
    duration: "أسبوع 6-8",
    tasks: [
      {
        title: "Database Design",
        items: [
          "جدول vehicles: نمرة اللوحة، نوع العربية",
          "جدول violations: الوقت، الموقع، مستوى الصوت",
          "جدول evidence: رابط الصورة والفيديو",
          "indexing للبحث السريع بالنمرة والوقت",
        ]
      },
      {
        title: "REST API",
        items: [
          "POST /violation — تسجيل مخالفة جديدة",
          "GET /violations — استرجاع المخالفات",
          "GET /vehicle/{plate} — تاريخ عربية معينة",
          "WebSocket لـ real-time monitoring",
        ]
      },
      {
        title: "Storage & Evidence",
        items: [
          "حفظ صورة العربية وقت المخالفة",
          "حفظ مقطع صوتي 5 ثواني كـ evidence",
          "ضغط وأرشفة البيانات القديمة",
          "نظام backup تلقائي",
        ]
      }
    ]
  },
  {
    id: 6,
    icon: "🖥️",
    title: "Phase 6 — Dashboard",
    subtitle: "Monitoring & Reporting Interface",
    color: "#ffdd44",
    duration: "أسبوع 9-10",
    tasks: [
      {
        title: "Real-time Monitor",
        items: [
          "خريطة مباشرة لموقع الطريق",
          "مستوى الصوت اللحظي من كل بير مايكات",
          "قائمة مخالفات في الوقت الفعلي",
          "نظام alerts للمخالفات الشديدة",
        ]
      },
      {
        title: "التقارير والإحصاءات",
        items: [
          "أكثر العربيات مخالفة",
          "خريطة حرارية لأوقات الإزعاج",
          "مقارنة أيام الأسبوع والساعات",
          "تصدير تقارير PDF/Excel",
        ]
      }
    ]
  },
  {
    id: 7,
    icon: "🧪",
    title: "Phase 7 — Testing & Validation",
    subtitle: "System Testing",
    color: "#ff6464",
    duration: "أسبوع 10-11",
    tasks: [
      {
        title: "Unit Tests",
        items: [
          "اختبار كل module بشكل منفصل",
          "TDOA accuracy test مع مسافات معروفة",
          "OCR accuracy test على لوحات متنوعة",
          "API endpoint tests",
        ]
      },
      {
        title: "Integration Tests",
        items: [
          "اختبار الـ pipeline كاملاً من المايك للـ DB",
          "اختبار التزامن تحت ضغط عالي",
          "اختبار false positive / false negative rate",
          "stress test: 10+ عربيات في آن واحد",
        ]
      },
      {
        title: "Field Testing",
        items: [
          "تركيب prototype في بيئة حقيقية",
          "مقارنة النتائج بـ sound meter حقيقي",
          "اختبار في ظروف جوية مختلفة",
          "validation مع متخصصين أو هيئة المرور",
        ]
      }
    ]
  },
  {
    id: 8,
    icon: "🚀",
    title: "Phase 8 — Deployment",
    subtitle: "Production & Scaling",
    color: "#00ff88",
    duration: "أسبوع 12",
    tasks: [
      {
        title: "Hardware Installation",
        items: [
          "تركيب المايكات وحمايتها من الطقس (IP67)",
          "تمديد الكابلات أو استخدام WiFi/LoRa",
          "تركيب الكاميرات بالزاوية الصح",
          "إعداد power supply و UPS",
        ]
      },
      {
        title: "Software Deployment",
        items: [
          "نشر النظام على edge devices",
          "إعداد monitoring و auto-restart",
          "تفعيل الـ backup والـ logging",
          "تحديد update strategy",
        ]
      }
    ]
  }
];

const STACK = [
  { cat: "Audio Processing", items: ["Python + NumPy/SciPy", "GCC-PHAT Algorithm", "PyAudio / sounddevice", "librosa للتحليل"] },
  { cat: "Computer Vision", items: ["YOLOv8 (Ultralytics)", "OpenCV", "EasyOCR / PaddleOCR", "ByteTrack"] },
  { cat: "ML / AI", items: ["PyTorch / TensorFlow", "Kalman Filter", "ICA / Beamforming", "Scikit-learn"] },
  { cat: "Backend", items: ["FastAPI (Python)", "PostgreSQL", "Redis (cache)", "WebSocket"] },
  { cat: "Frontend", items: ["React.js", "Leaflet (خرائط)", "Chart.js", "TailwindCSS"] },
  { cat: "Edge Hardware", items: ["Nvidia Jetson Nano", "Raspberry Pi 5", "MEMS Microphones", "4K IP Camera"] },
];

export default function Roadmap() {
  const [openPhase, setOpenPhase] = useState(null);
  const [openTask, setOpenTask] = useState({});

  const togglePhase = (id) => setOpenPhase(openPhase === id ? null : id);
  const toggleTask = (phaseId, taskIdx) => {
    const key = `${phaseId}-${taskIdx}`;
    setOpenTask(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080c14",
      fontFamily: "'Courier New', monospace",
      color: "#c8d8e8",
      padding: "20px 16px",
      direction: "rtl"
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 11, color: "#2a4060", letterSpacing: 3, marginBottom: 6 }}>
          VEHICLE NOISE DETECTION SYSTEM
        </div>
        <div style={{
          fontSize: 24,
          fontWeight: "bold",
          background: "linear-gradient(90deg, #00ff88, #00ccff, #aa88ff)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          marginBottom: 6
        }}>
          🗺️ خريطة طريق المشروع الكاملة
        </div>
        <div style={{ fontSize: 11, color: "#4a6080" }}>
          8 مراحل · ~12 أسبوع · من الفكرة للتطبيق الحقيقي
        </div>

        {/* Timeline bar */}
        <div style={{ display: "flex", gap: 2, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
          {PHASES.map(p => (
            <div
              key={p.id}
              onClick={() => togglePhase(p.id)}
              style={{
                padding: "4px 10px",
                borderRadius: 20,
                fontSize: 10,
                cursor: "pointer",
                background: openPhase === p.id ? p.color + "22" : "rgba(255,255,255,0.03)",
                border: `1px solid ${openPhase === p.id ? p.color : "rgba(255,255,255,0.08)"}`,
                color: openPhase === p.id ? p.color : "#4a6080",
                transition: "all 0.2s",
                whiteSpace: "nowrap"
              }}
            >
              {p.icon} P{p.id}
            </div>
          ))}
        </div>
      </div>

      {/* Phases */}
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        {PHASES.map((phase, pi) => (
          <div key={phase.id} style={{ marginBottom: 10 }}>
            {/* Phase header */}
            <div
              onClick={() => togglePhase(phase.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 16px",
                borderRadius: openPhase === phase.id ? "10px 10px 0 0" : 10,
                cursor: "pointer",
                background: openPhase === phase.id
                  ? `linear-gradient(135deg, ${phase.color}18, ${phase.color}08)`
                  : "rgba(255,255,255,0.02)",
                border: `1px solid ${openPhase === phase.id ? phase.color + "44" : "rgba(255,255,255,0.06)"}`,
                transition: "all 0.25s",
                userSelect: "none"
              }}
            >
              {/* Phase number */}
              <div style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: `${phase.color}18`,
                border: `2px solid ${phase.color}66`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: "bold",
                color: phase.color,
                flexShrink: 0
              }}>
                {phase.id}
              </div>

              <div style={{ fontSize: 18, flexShrink: 0 }}>{phase.icon}</div>

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: "bold", color: phase.color }}>{phase.title}</div>
                <div style={{ fontSize: 10, color: "#4a6080", marginTop: 1 }}>{phase.subtitle}</div>
              </div>

              <div style={{
                fontSize: 10,
                padding: "3px 8px",
                borderRadius: 10,
                background: `${phase.color}18`,
                color: phase.color,
                border: `1px solid ${phase.color}33`,
                whiteSpace: "nowrap"
              }}>
                {phase.duration}
              </div>

              <div style={{
                fontSize: 14,
                color: phase.color,
                transform: openPhase === phase.id ? "rotate(90deg)" : "rotate(0)",
                transition: "transform 0.2s"
              }}>▶</div>
            </div>

            {/* Phase content */}
            {openPhase === phase.id && (
              <div style={{
                background: "rgba(0,0,0,0.35)",
                border: `1px solid ${phase.color}22`,
                borderTop: "none",
                borderRadius: "0 0 10px 10px",
                padding: 16
              }}>
                <div style={{ display: "grid", gap: 10 }}>
                  {phase.tasks.map((task, ti) => {
                    const key = `${phase.id}-${ti}`;
                    return (
                      <div key={ti} style={{
                        background: "rgba(255,255,255,0.02)",
                        border: "1px solid rgba(255,255,255,0.05)",
                        borderRadius: 8,
                        overflow: "hidden"
                      }}>
                        <div
                          onClick={() => toggleTask(phase.id, ti)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "10px 14px",
                            cursor: "pointer",
                            background: openTask[key] ? `${phase.color}0a` : "transparent"
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{
                              width: 6, height: 6, borderRadius: "50%",
                              background: phase.color,
                              boxShadow: `0 0 6px ${phase.color}`
                            }} />
                            <span style={{ fontSize: 12, fontWeight: "bold", color: "#c8d8e8" }}>
                              {task.title}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <span style={{
                              fontSize: 9,
                              padding: "2px 6px",
                              borderRadius: 8,
                              background: "rgba(255,255,255,0.05)",
                              color: "#4a6080"
                            }}>
                              {task.items.length} مهام
                            </span>
                            <span style={{
                              fontSize: 11,
                              color: phase.color,
                              transform: openTask[key] ? "rotate(90deg)" : "none",
                              transition: "transform 0.2s",
                              display: "inline-block"
                            }}>▶</span>
                          </div>
                        </div>

                        {openTask[key] && (
                          <div style={{ padding: "4px 14px 12px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                            {task.items.map((item, ii) => (
                              <div key={ii} style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 10,
                                padding: "6px 0",
                                borderBottom: ii < task.items.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none"
                              }}>
                                <div style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: 4,
                                  border: `1px solid ${phase.color}44`,
                                  background: `${phase.color}0a`,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: 9,
                                  color: phase.color,
                                  flexShrink: 0,
                                  marginTop: 1
                                }}>
                                  {ii + 1}
                                </div>
                                <span style={{ fontSize: 11, color: "#8090a8", lineHeight: 1.5 }}>{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Connector arrow */}
            {pi < PHASES.length - 1 && (
              <div style={{ textAlign: "center", padding: "4px 0", color: "#2a3a4a", fontSize: 14 }}>↓</div>
            )}
          </div>
        ))}

        {/* Tech Stack */}
        <div style={{
          marginTop: 24,
          background: "rgba(0,0,0,0.4)",
          border: "1px solid rgba(255,255,255,0.06)",
          borderRadius: 12,
          padding: 16
        }}>
          <div style={{ fontSize: 13, fontWeight: "bold", color: "#00ccff", marginBottom: 14, textAlign: "center" }}>
            🛠️ Tech Stack الكامل
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
            {STACK.map(({ cat, items }) => (
              <div key={cat} style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(0,204,255,0.1)",
                borderRadius: 8,
                padding: 10
              }}>
                <div style={{
                  fontSize: 10,
                  color: "#00ccff",
                  fontWeight: "bold",
                  marginBottom: 8,
                  borderBottom: "1px solid rgba(0,204,255,0.1)",
                  paddingBottom: 5
                }}>
                  {cat}
                </div>
                {items.map(item => (
                  <div key={item} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "3px 0",
                    fontSize: 10,
                    color: "#6080a0"
                  }}>
                    <span style={{ color: "#00ff88", fontSize: 8 }}>◆</span>
                    {item}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Summary stats */}
        <div style={{
          marginTop: 14,
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 8
        }}>
          {[
            { icon: "📅", label: "مدة المشروع", val: "12 أسبوع" },
            { icon: "🔧", label: "عدد المراحل", val: "8 مراحل" },
            { icon: "📋", label: "إجمالي المهام", val: `${PHASES.reduce((a, p) => a + p.tasks.reduce((b, t) => b + t.items.length, 0), 0)} مهمة` },
            { icon: "🎯", label: "الهدف النهائي", val: "نظام متكامل" },
          ].map(({ icon, label, val }) => (
            <div key={label} style={{
              background: "rgba(0,255,136,0.04)",
              border: "1px solid rgba(0,255,136,0.1)",
              borderRadius: 8,
              padding: "10px 8px",
              textAlign: "center"
            }}>
              <div style={{ fontSize: 18, marginBottom: 4 }}>{icon}</div>
              <div style={{ fontSize: 13, fontWeight: "bold", color: "#00ff88" }}>{val}</div>
              <div style={{ fontSize: 9, color: "#4a6080", marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
