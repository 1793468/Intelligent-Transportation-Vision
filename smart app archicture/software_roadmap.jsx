import { useState } from "react";

const PHASES = [
  {
    id: 1,
    icon: "🎲",
    title: "Phase 1 — Simulation Engine",
    subtitle: "محاكاة الطريق والعربيات والمايكات",
    color: "#00ff88",
    duration: "أسبوع 1-2",
    tag: "CORE",
    tasks: [
      {
        title: "محاكاة حركة العربيات",
        tech: "Python + NumPy",
        items: [
          "كلاس Vehicle: موقع، سرعة، مستوى صوت، نمرة",
          "حركة العربية على المحور x بسرعة عشوائية أو محددة",
          "توليد نمر لوحات عشوائية بصيغة مصرية",
          "دعم أكثر من عربية في نفس الوقت على الطريق",
          "نموذج للصوت: dB بيتغير حسب السرعة والنوع",
        ]
      },
      {
        title: "محاكاة المايكروفونات",
        tech: "SciPy + NumPy",
        items: [
          "كلاس Microphone: موقع على الطريق، حساسية",
          "حساب المسافة من كل عربية لكل مايك",
          "توليد إشارة صوتية sinusoidal مع تأخير حسب المسافة",
          "إضافة Gaussian noise لمحاكاة ضوضاء البيئة",
          "حساب مستوى الصوت الواصل بقانون 1/r²",
        ]
      },
      {
        title: "محاكاة إشارة الأوديو الكاملة",
        tech: "NumPy + sounddevice",
        items: [
          "دمج كل مصادر الصوت في إشارة واحدة لكل مايك",
          "sample rate = 44100 Hz",
          "تشغيل الإشارة في real-time مع تحديث الموقع",
          "حفظ الإشارات كـ WAV للاختبار",
        ]
      }
    ]
  },
  {
    id: 2,
    icon: "⏱️",
    title: "Phase 2 — TDOA Algorithm",
    subtitle: "خوارزمية تحديد موقع الصوت",
    color: "#00ccff",
    duration: "أسبوع 2-3",
    tag: "ALGORITHM",
    tasks: [
      {
        title: "GCC-PHAT Implementation",
        tech: "NumPy + SciPy",
        items: [
          "دالة gcc_phat(sig1, sig2, fs) ترجع delay بالثواني",
          "تحويل FFT للإشارتين",
          "PHAT weighting للتطبيع",
          "إيجاد القمة = التأخير الزمني Δt",
          "تحويل Δt لمسافة: d = Δt × 343 m/s",
        ]
      },
      {
        title: "Localization من أكثر من بير",
        tech: "SciPy optimize",
        items: [
          "جمع TDOA من كل البيرات الـ 10",
          "Hyperbolic localization: كل بير يعطي معادلة",
          "Least squares solver لإيجاد نقطة التقاطع",
          "confidence score بناءً على تطابق المعادلات",
        ]
      },
      {
        title: "اختبار الخوارزمية",
        tech: "Matplotlib",
        items: [
          "اختبار بموقع معروف ومقارنة النتيجة",
          "رسم error vs distance",
          "اختبار مع ضوضاء بمستويات مختلفة",
          "قياس دقة الخوارزمية في الـ simulation",
        ]
      }
    ]
  },
  {
    id: 3,
    icon: "📷",
    title: "Phase 3 — Video Simulation",
    subtitle: "محاكاة كاميرا المرور والكشف",
    color: "#ff9644",
    duration: "أسبوع 3-4",
    tag: "VISION",
    tasks: [
      {
        title: "Synthetic Video Generation",
        tech: "OpenCV + Pygame",
        items: [
          "رسم الطريق والعربيات كـ 2D top-view",
          "كل عربية: مستطيل ملون + نمرة لوحة فوقه",
          "إضافة حركة سلسة بـ FPS ثابت (30 FPS)",
          "تصدير الفيديو كـ MP4 أو عرضه مباشرة",
        ]
      },
      {
        title: "Vehicle Detection Simulation",
        tech: "OpenCV",
        items: [
          "بما إن العربيات synthetic، الـ detection بتاخد موقعهم مباشرة",
          "محاكاة bounding boxes حوالين كل عربية",
          "إضافة خطأ عشوائي صغير في الـ detection (±5px)",
          "tracking ID لكل عربية عبر الفريمات",
        ]
      },
      {
        title: "License Plate Simulation",
        tech: "Pillow + OpenCV",
        items: [
          "رسم لوحة بيضاء مع النمرة على كل عربية",
          "محاكاة blur وإضاءة مختلفة",
          "OCR على الصورة المولّدة باستخدام pytesseract",
          "قياس دقة القراءة في ظروف مختلفة",
        ]
      }
    ]
  },
  {
    id: 4,
    icon: "🔗",
    title: "Phase 4 — Fusion Engine",
    subtitle: "ربط الأوديو بالفيديو",
    color: "#ff6496",
    duration: "أسبوع 4-5",
    tag: "CORE",
    tasks: [
      {
        title: "تحويل الإحداثيات",
        tech: "NumPy",
        items: [
          "تحويل موقع الأوديو (متر) لموقع الفيديو (pixel)",
          "calibration matrix بين الـ coordinate systems",
          "tolerance zone: ±2 متر مسموح بيها",
        ]
      },
      {
        title: "خوارزمية المطابقة",
        tech: "Python",
        items: [
          "مقارنة موقع الأوديو بمواقع العربيات في الفيديو",
          "Hungarian algorithm لو في أكتر من عربية",
          "timestamp matching: فرق < 100ms",
          "إرجاع نمرة اللوحة للعربية المخالفة",
        ]
      }
    ]
  },
  {
    id: 5,
    icon: "🗄️",
    title: "Phase 5 — Data Layer",
    subtitle: "تخزين وإدارة البيانات",
    color: "#aa88ff",
    duration: "أسبوع 5",
    tag: "BACKEND",
    tasks: [
      {
        title: "SQLite Database",
        tech: "SQLite3 + SQLAlchemy",
        items: [
          "جدول violations: id, plate, dB, timestamp, position",
          "جدول simulation_runs: إعدادات كل تشغيل",
          "CRUD functions كاملة",
          "بحث بالنمرة والتاريخ",
        ]
      },
      {
        title: "Data Export",
        tech: "Pandas + OpenPyXL",
        items: [
          "تصدير تقرير Excel بكل المخالفات",
          "تصدير CSV للتحليل",
          "حفظ screenshot وقت المخالفة",
        ]
      }
    ]
  },
  {
    id: 6,
    icon: "🖥️",
    title: "Phase 6 — GUI الرئيسي",
    subtitle: "الواجهة الكاملة للنظام",
    color: "#ffdd44",
    duration: "أسبوع 5-8",
    tag: "GUI",
    badge: "⭐ الأهم",
    tasks: [
      {
        title: "هيكل الـ GUI",
        tech: "PyQt5 أو CustomTkinter",
        items: [
          "Main Window بـ 3 أقسام رئيسية",
          "شريط أدوات علوي: Start / Stop / Settings / Export",
          "Status bar سفلي: عدد المخالفات / حالة النظام",
          "نظام tabs أو splitter بين الأقسام",
        ]
      },
      {
        title: "قسم الخريطة (Road View)",
        tech: "PyQt5 Canvas / Pygame embed",
        items: [
          "رسم الطريق وعليه المايكات كنقاط ملونة",
          "العربيات تتحرك في real-time",
          "لو العربية بتخالف: بتبقى لونها أحمر + تومض",
          "tooltip على كل عربية: نمرة + dB + سرعة",
          "زر zoom in/out وتحريك الخريطة",
        ]
      },
      {
        title: "قسم الأوديو",
        tech: "Matplotlib embed في Qt",
        items: [
          "waveform مباشر من كل بير مايكات",
          "spectrum analyzer (FFT) يتحدث في real-time",
          "dB meter عقارب أو bar لكل مايك",
          "خط أحمر على حد الـ 85 dB",
          "إشارة TDOA والتأخير المحسوب",
        ]
      },
      {
        title: "قسم التحكم والإعدادات",
        tech: "PyQt5 Widgets",
        items: [
          "Slider لتحديد عدد العربيات (1-10)",
          "Slider لسرعة العربيات",
          "Slider لمستوى الضوضاء البيئية",
          "تحديد حد الإزعاج (70-100 dB)",
          "زر Pause / Resume / Reset",
          "Simulation speed x1 x2 x5",
        ]
      },
      {
        title: "قسم المخالفات",
        tech: "PyQt5 TableWidget",
        items: [
          "جدول مباشر: نمرة | dB | الوقت | الموقع",
          "highlight للمخالفة الجديدة باللون الأحمر",
          "نافذة تفاصيل عند الضغط على أي مخالفة",
          "فلتر بالتاريخ أو النمرة",
          "زر Export to Excel",
        ]
      },
      {
        title: "الإشعارات والتنبيهات",
        tech: "PyQt5 + playsound",
        items: [
          "popup notification عند كل مخالفة",
          "صوت تنبيه (beep) عند تجاوز الحد",
          "لون الـ status bar بيتغير للأحمر",
          "عداد المخالفات بيزيد بـ animation",
        ]
      }
    ]
  },
  {
    id: 7,
    icon: "📊",
    title: "Phase 7 — Analytics Dashboard",
    subtitle: "تقارير وإحصاءات تفاعلية",
    color: "#ff9644",
    duration: "أسبوع 8-9",
    tag: "GUI",
    tasks: [
      {
        title: "الإحصاءات الأساسية",
        tech: "Matplotlib + Seaborn",
        items: [
          "Bar chart: أعلى 10 عربيات مخالفة",
          "Line chart: مستوى الصوت على مدار الوقت",
          "Heatmap: أماكن تمركز الإزعاج على الطريق",
          "Pie chart: توزيع مستويات الصوت",
        ]
      },
      {
        title: "تحليل متقدم",
        tech: "Pandas + Matplotlib",
        items: [
          "مقارنة أداء الخوارزمية: موقع حقيقي vs محسوب",
          "Distribution plot لأخطاء التحديد",
          "Confusion matrix للكشف",
          "تحليل الأداء بعدد عربيات مختلف",
        ]
      }
    ]
  },
  {
    id: 8,
    icon: "🧪",
    title: "Phase 8 — Testing & Packaging",
    subtitle: "اختبار وتغليف التطبيق",
    color: "#ff6464",
    duration: "أسبوع 9-10",
    tag: "FINAL",
    tasks: [
      {
        title: "Unit Tests",
        tech: "pytest",
        items: [
          "اختبار دقة GCC-PHAT بحالات معروفة",
          "اختبار الـ Fusion matching",
          "اختبار قاعدة البيانات",
          "اختبار تصدير الملفات",
        ]
      },
      {
        title: "تغليف التطبيق",
        tech: "PyInstaller",
        items: [
          "تحويل المشروع لـ .exe واحد قابل للتشغيل",
          "إضافة icon ومعلومات التطبيق",
          "اختبار التطبيق على جهاز نظيف بدون Python",
          "كتابة README وشرح الاستخدام",
        ]
      }
    ]
  }
];

const STACK = [
  {
    cat: "🎲 Simulation",
    color: "#00ff88",
    items: ["NumPy — توليد الإشارات", "SciPy — معالجة رياضية", "sounddevice — تشغيل صوت"]
  },
  {
    cat: "⏱️ Audio/TDOA",
    color: "#00ccff",
    items: ["SciPy.signal — GCC-PHAT", "NumPy.fft — تحليل ترددي", "Matplotlib — رسم الإشارات"]
  },
  {
    cat: "📷 Video",
    color: "#ff9644",
    items: ["OpenCV — معالجة فيديو", "Pillow — رسم اللوحات", "pytesseract — OCR"]
  },
  {
    cat: "🖥️ GUI",
    color: "#ffdd44",
    items: ["PyQt5 — الواجهة الرئيسية", "Matplotlib embed — الرسوم", "CustomTkinter (بديل)"]
  },
  {
    cat: "🗄️ Data",
    color: "#aa88ff",
    items: ["SQLite3 — قاعدة بيانات", "Pandas — تحليل البيانات", "OpenPyXL — تصدير Excel"]
  },
  {
    cat: "📦 Packaging",
    color: "#ff6464",
    items: ["PyInstaller — تحويل لـ .exe", "pytest — اختبارات", "Git — version control"]
  },
];

const GUI_LAYOUT = [
  { area: "شريط الأدوات", pos: "top", color: "#333", desc: "Start / Stop / Reset / Export / Settings" },
  { area: "Road View", pos: "right-top", color: "#1a3a2a", desc: "الخريطة الحية للطريق والعربيات" },
  { area: "Audio Monitor", pos: "right-mid", color: "#1a2a3a", desc: "Waveform + dB Meter + TDOA" },
  { area: "Control Panel", pos: "left", color: "#2a2a1a", desc: "Sliders + إعدادات الـ Simulation" },
  { area: "Violations Table", pos: "right-bot", color: "#3a1a1a", desc: "جدول المخالفات المباشر" },
  { area: "Status Bar", pos: "bottom", color: "#111", desc: "إجمالي المخالفات | حالة النظام | الوقت" },
];

export default function SoftwareRoadmap() {
  const [openPhase, setOpenPhase] = useState(null);
  const [openTask, setOpenTask] = useState({});
  const [activeTab, setActiveTab] = useState("roadmap");

  const toggleTask = (phaseId, ti) => {
    const key = `${phaseId}-${ti}`;
    setOpenTask(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const tagColors = {
    CORE: "#00ff88", ALGORITHM: "#00ccff", VISION: "#ff9644",
    BACKEND: "#aa88ff", GUI: "#ffdd44", FINAL: "#ff6464"
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080c14",
      fontFamily: "'Courier New', monospace",
      color: "#c8d8e8",
      padding: "18px 14px",
      direction: "rtl"
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ fontSize: 10, color: "#2a4060", letterSpacing: 3, marginBottom: 4 }}>
          100% SOFTWARE SIMULATION — NO HARDWARE REQUIRED
        </div>
        <div style={{
          fontSize: 20,
          fontWeight: "bold",
          background: "linear-gradient(90deg, #00ff88, #ffdd44, #ff6496)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          marginBottom: 4
        }}>
          🖥️ Roadmap النسخة Software فقط
        </div>
        <div style={{ fontSize: 10, color: "#4a6080" }}>
          Python Desktop App · PyQt5 GUI · SQLite · PyInstaller
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 18 }}>
        {[
          { id: "roadmap", label: "🗺️ المراحل" },
          { id: "gui", label: "🖥️ تصميم الـ GUI" },
          { id: "stack", label: "🛠️ Tech Stack" },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: "7px 16px",
            borderRadius: 20,
            fontSize: 11,
            cursor: "pointer",
            background: activeTab === tab.id ? "rgba(0,255,136,0.12)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${activeTab === tab.id ? "rgba(0,255,136,0.4)" : "rgba(255,255,255,0.08)"}`,
            color: activeTab === tab.id ? "#00ff88" : "#4a6080",
            fontFamily: "monospace",
            transition: "all 0.2s"
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 820, margin: "0 auto" }}>

        {/* ROADMAP TAB */}
        {activeTab === "roadmap" && (
          <>
            {/* Quick stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 16 }}>
              {[
                { v: "10 أسابيع", l: "المدة", c: "#00ff88" },
                { v: "8 مراحل", l: "عدد المراحل", c: "#00ccff" },
                { v: "Python فقط", l: "اللغة", c: "#ffdd44" },
                { v: ".exe جاهز", l: "النتيجة", c: "#ff6496" },
              ].map(({ v, l, c }) => (
                <div key={l} style={{
                  background: "rgba(255,255,255,0.02)",
                  border: `1px solid ${c}22`,
                  borderRadius: 8,
                  padding: "8px 6px",
                  textAlign: "center"
                }}>
                  <div style={{ fontSize: 13, fontWeight: "bold", color: c }}>{v}</div>
                  <div style={{ fontSize: 9, color: "#4a6080", marginTop: 2 }}>{l}</div>
                </div>
              ))}
            </div>

            {PHASES.map((phase, pi) => (
              <div key={phase.id} style={{ marginBottom: 8 }}>
                <div
                  onClick={() => setOpenPhase(openPhase === phase.id ? null : phase.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 14px",
                    borderRadius: openPhase === phase.id ? "10px 10px 0 0" : 10,
                    cursor: "pointer",
                    background: openPhase === phase.id
                      ? `${phase.color}12` : "rgba(255,255,255,0.02)",
                    border: `1px solid ${openPhase === phase.id ? phase.color + "44" : "rgba(255,255,255,0.06)"}`,
                    transition: "all 0.2s",
                    userSelect: "none"
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: `${phase.color}18`,
                    border: `2px solid ${phase.color}66`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 12, fontWeight: "bold", color: phase.color, flexShrink: 0
                  }}>{phase.id}</div>

                  <span style={{ fontSize: 16, flexShrink: 0 }}>{phase.icon}</span>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: "bold", color: phase.color }}>{phase.title}</div>
                    <div style={{ fontSize: 10, color: "#4a6080" }}>{phase.subtitle}</div>
                  </div>

                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                    {phase.badge && (
                      <span style={{
                        fontSize: 9, padding: "2px 6px", borderRadius: 8,
                        background: "rgba(255,220,0,0.12)", color: "#ffdd44",
                        border: "1px solid rgba(255,220,0,0.3)"
                      }}>{phase.badge}</span>
                    )}
                    <span style={{
                      fontSize: 9, padding: "2px 8px", borderRadius: 8,
                      background: `${tagColors[phase.tag]}18`,
                      color: tagColors[phase.tag],
                      border: `1px solid ${tagColors[phase.tag]}33`
                    }}>{phase.tag}</span>
                    <span style={{
                      fontSize: 9, padding: "2px 8px", borderRadius: 8,
                      background: `${phase.color}12`, color: phase.color,
                      border: `1px solid ${phase.color}22`, whiteSpace: "nowrap"
                    }}>{phase.duration}</span>
                    <span style={{
                      fontSize: 12, color: phase.color,
                      transform: openPhase === phase.id ? "rotate(90deg)" : "none",
                      transition: "transform 0.2s", display: "inline-block"
                    }}>▶</span>
                  </div>
                </div>

                {openPhase === phase.id && (
                  <div style={{
                    background: "rgba(0,0,0,0.35)",
                    border: `1px solid ${phase.color}22`,
                    borderTop: "none",
                    borderRadius: "0 0 10px 10px",
                    padding: 14
                  }}>
                    <div style={{ display: "grid", gap: 8 }}>
                      {phase.tasks.map((task, ti) => {
                        const key = `${phase.id}-${ti}`;
                        return (
                          <div key={ti} style={{
                            background: "rgba(255,255,255,0.02)",
                            border: "1px solid rgba(255,255,255,0.05)",
                            borderRadius: 8, overflow: "hidden"
                          }}>
                            <div
                              onClick={() => toggleTask(phase.id, ti)}
                              style={{
                                display: "flex", alignItems: "center",
                                justifyContent: "space-between",
                                padding: "9px 12px", cursor: "pointer",
                                background: openTask[key] ? `${phase.color}0a` : "transparent"
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <div style={{
                                  width: 5, height: 5, borderRadius: "50%",
                                  background: phase.color, boxShadow: `0 0 5px ${phase.color}`
                                }} />
                                <span style={{ fontSize: 11, fontWeight: "bold", color: "#c8d8e8" }}>
                                  {task.title}
                                </span>
                              </div>
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <span style={{
                                  fontSize: 9, padding: "1px 6px", borderRadius: 6,
                                  background: "rgba(0,204,255,0.08)",
                                  color: "#00ccff", border: "1px solid rgba(0,204,255,0.15)"
                                }}>{task.tech}</span>
                                <span style={{
                                  fontSize: 10, color: phase.color,
                                  transform: openTask[key] ? "rotate(90deg)" : "none",
                                  transition: "transform 0.2s", display: "inline-block"
                                }}>▶</span>
                              </div>
                            </div>

                            {openTask[key] && (
                              <div style={{
                                padding: "4px 12px 10px",
                                borderTop: "1px solid rgba(255,255,255,0.04)"
                              }}>
                                {task.items.map((item, ii) => (
                                  <div key={ii} style={{
                                    display: "flex", alignItems: "flex-start", gap: 8,
                                    padding: "5px 0",
                                    borderBottom: ii < task.items.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none"
                                  }}>
                                    <div style={{
                                      width: 16, height: 16, borderRadius: 3,
                                      border: `1px solid ${phase.color}44`,
                                      background: `${phase.color}0a`,
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                      fontSize: 8, color: phase.color, flexShrink: 0, marginTop: 1
                                    }}>{ii + 1}</div>
                                    <span style={{ fontSize: 11, color: "#6080a0", lineHeight: 1.5 }}>{item}</span>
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

                {pi < PHASES.length - 1 && (
                  <div style={{ textAlign: "center", padding: "3px 0", color: "#2a3a4a", fontSize: 13 }}>↓</div>
                )}
              </div>
            ))}
          </>
        )}

        {/* GUI LAYOUT TAB */}
        {activeTab === "gui" && (
          <div>
            <div style={{
              background: "rgba(0,0,0,0.4)",
              border: "1px solid rgba(255,220,0,0.15)",
              borderRadius: 12,
              padding: 16,
              marginBottom: 14
            }}>
              <div style={{ fontSize: 12, color: "#ffdd44", marginBottom: 14, fontWeight: "bold", textAlign: "center" }}>
                🖥️ تصميم الـ GUI — PyQt5 Main Window
              </div>

              {/* Mockup */}
              <div style={{
                background: "#0d1117",
                border: "2px solid #333",
                borderRadius: 8,
                overflow: "hidden",
                fontFamily: "monospace"
              }}>
                {/* Title bar */}
                <div style={{
                  background: "#1a1a2e",
                  padding: "5px 10px",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  borderBottom: "1px solid #333"
                }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f56" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#febc2e" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#27c93f" }} />
                  <span style={{ fontSize: 10, color: "#666", marginRight: "auto" }}>
                    🎙️ Vehicle Noise Detection System
                  </span>
                </div>

                {/* Toolbar */}
                <div style={{
                  background: "#161b22",
                  padding: "5px 10px",
                  display: "flex",
                  gap: 6,
                  borderBottom: "1px solid #222"
                }}>
                  {["▶ Start", "⏸ Pause", "⏹ Reset", "📊 Analytics", "📤 Export", "⚙️ Settings"].map(btn => (
                    <div key={btn} style={{
                      padding: "3px 8px",
                      borderRadius: 4,
                      background: btn.includes("Start") ? "rgba(0,255,136,0.15)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${btn.includes("Start") ? "rgba(0,255,136,0.3)" : "rgba(255,255,255,0.08)"}`,
                      fontSize: 9,
                      color: btn.includes("Start") ? "#00ff88" : "#6080a0",
                      cursor: "pointer"
                    }}>{btn}</div>
                  ))}
                </div>

                {/* Main content */}
                <div style={{ display: "flex", height: 340 }}>
                  {/* Left panel - Controls */}
                  <div style={{
                    width: 150,
                    background: "#0d1117",
                    borderLeft: "1px solid #1e2a3a",
                    padding: 8,
                    flexShrink: 0
                  }}>
                    <div style={{ fontSize: 9, color: "#00ff88", marginBottom: 8, fontWeight: "bold" }}>
                      ⚙️ التحكم
                    </div>
                    {[
                      { label: "عدد العربيات", val: "3", max: 10 },
                      { label: "السرعة (km/h)", val: "60", max: 120 },
                      { label: "حد الإزعاج (dB)", val: "85", max: 100 },
                      { label: "ضوضاء البيئة", val: "30%", max: 100 },
                    ].map(({ label, val, max }) => (
                      <div key={label} style={{ marginBottom: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8, color: "#4a6080", marginBottom: 2 }}>
                          <span>{label}</span>
                          <span style={{ color: "#00ccff" }}>{val}</span>
                        </div>
                        <div style={{ background: "#1a2a3a", borderRadius: 3, height: 4, position: "relative" }}>
                          <div style={{
                            width: `${parseInt(val) / max * 100}%`,
                            height: "100%",
                            borderRadius: 3,
                            background: "linear-gradient(90deg, #00ff8888, #00ff88)"
                          }} />
                          <div style={{
                            position: "absolute",
                            top: -3,
                            left: `${parseInt(val) / max * 100}%`,
                            width: 10, height: 10,
                            borderRadius: "50%",
                            background: "#00ff88",
                            transform: "translateX(-50%)"
                          }} />
                        </div>
                      </div>
                    ))}

                    <div style={{ marginTop: 12, fontSize: 9, color: "#00ff88", marginBottom: 6 }}>
                      🚗 السرعة
                    </div>
                    {["x1 عادي", "x2 ضعف", "x5 سريع"].map((s, i) => (
                      <div key={s} style={{
                        padding: "3px 6px", marginBottom: 3,
                        borderRadius: 4, fontSize: 8,
                        background: i === 0 ? "rgba(0,255,136,0.15)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${i === 0 ? "rgba(0,255,136,0.3)" : "rgba(255,255,255,0.06)"}`,
                        color: i === 0 ? "#00ff88" : "#4a6080",
                        cursor: "pointer", textAlign: "center"
                      }}>{s}</div>
                    ))}
                  </div>

                  {/* Right panels */}
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
                    {/* Road view */}
                    <div style={{
                      flex: 2,
                      background: "#0a1628",
                      borderBottom: "1px solid #1e2a3a",
                      padding: 8,
                      position: "relative"
                    }}>
                      <div style={{ fontSize: 9, color: "#00ff88", marginBottom: 4 }}>
                        🛣️ Road View — منظر علوي مباشر
                      </div>
                      {/* Mini road mockup */}
                      <div style={{ position: "relative", height: 80, background: "#111", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{
                          position: "absolute", top: "50%", left: 0, right: 0,
                          height: 30, background: "#1a1f2e", transform: "translateY(-50%)"
                        }} />
                        <div style={{
                          position: "absolute", top: "50%", left: 0, right: 0,
                          height: 1, background: "#333", transform: "translateY(-50%)",
                          borderTop: "1px dashed #444"
                        }} />
                        {[10, 25, 40, 55, 70, 85].map(x => (
                          <div key={x} style={{
                            position: "absolute", top: "35%",
                            left: `${x}%`, width: 5, height: 5,
                            borderRadius: "50%", background: "#00ff88",
                            boxShadow: "0 0 4px #00ff88"
                          }} />
                        ))}
                        {[10, 25, 40, 55, 70, 85].map(x => (
                          <div key={`b${x}`} style={{
                            position: "absolute", top: "60%",
                            left: `${x}%`, width: 5, height: 5,
                            borderRadius: "50%", background: "#00ff88",
                            boxShadow: "0 0 4px #00ff88"
                          }} />
                        ))}
                        {[
                          { x: 30, c: "#ffd700" },
                          { x: 55, c: "#ff4444" },
                          { x: 75, c: "#ffd700" }
                        ].map(({ x, c }, i) => (
                          <div key={i} style={{
                            position: "absolute", top: "38%",
                            left: `${x}%`, width: 14, height: 8,
                            background: c, borderRadius: 2,
                            boxShadow: c === "#ff4444" ? "0 0 8px #ff4444" : "none"
                          }} />
                        ))}
                      </div>
                    </div>

                    <div style={{ flex: 1, display: "flex", gap: 1 }}>
                      {/* Audio monitor */}
                      <div style={{
                        flex: 2, background: "#0a1628",
                        borderLeft: "1px solid #1e2a3a",
                        padding: 8
                      }}>
                        <div style={{ fontSize: 9, color: "#00ccff", marginBottom: 4 }}>
                          🎙️ Audio Monitor — dB + Waveform
                        </div>
                        <div style={{ display: "flex", gap: 4, height: 40, alignItems: "flex-end" }}>
                          {[65, 72, 58, 92, 61, 78, 55, 88, 70, 65].map((v, i) => (
                            <div key={i} style={{
                              flex: 1,
                              height: `${(v - 50) / 50 * 100}%`,
                              background: v > 85 ? "#ff4444" : v > 75 ? "#ffdd44" : "#00ff88",
                              borderRadius: "2px 2px 0 0",
                              transition: "height 0.3s",
                              boxShadow: v > 85 ? "0 0 6px #ff4444" : "none"
                            }} />
                          ))}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8, color: "#4a6080", marginTop: 2 }}>
                          <span>P1</span><span>P5</span><span>P10</span>
                        </div>
                      </div>

                      {/* Violations */}
                      <div style={{
                        flex: 2, background: "#0a1628",
                        borderLeft: "1px solid #1e2a3a",
                        padding: 8
                      }}>
                        <div style={{ fontSize: 9, color: "#ff4444", marginBottom: 4 }}>
                          ⚠️ المخالفات (3)
                        </div>
                        {[
                          { plate: "أ ب ج 1234", db: "92 dB", time: "10:34:22" },
                          { plate: "د هـ و 5678", db: "88 dB", time: "10:31:05" },
                          { plate: "ز ح ط 9012", db: "95 dB", time: "10:28:41" },
                        ].map((v, i) => (
                          <div key={i} style={{
                            display: "flex", justifyContent: "space-between",
                            padding: "2px 4px", marginBottom: 2,
                            borderRadius: 3,
                            background: i === 0 ? "rgba(255,68,68,0.12)" : "transparent",
                            border: `1px solid ${i === 0 ? "rgba(255,68,68,0.25)" : "transparent"}`,
                            fontSize: 8
                          }}>
                            <span style={{ color: "#c8d8e8" }}>{v.plate}</span>
                            <span style={{ color: "#ff4444" }}>{v.db}</span>
                            <span style={{ color: "#4a6080" }}>{v.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status bar */}
                <div style={{
                  background: "#161b22",
                  padding: "4px 10px",
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #222"
                }}>
                  <span style={{ fontSize: 9, color: "#00ff88" }}>● RUNNING</span>
                  <span style={{ fontSize: 9, color: "#4a6080" }}>إجمالي المخالفات: 3</span>
                  <span style={{ fontSize: 9, color: "#4a6080" }}>⏱ 00:02:15</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STACK TAB */}
        {activeTab === "stack" && (
          <div>
            <div style={{
              background: "rgba(0,204,255,0.04)",
              border: "1px solid rgba(0,204,255,0.1)",
              borderRadius: 10,
              padding: 12,
              marginBottom: 14,
              fontSize: 11,
              color: "#4a7090",
              textAlign: "center"
            }}>
              كل المكتبات دي Python فقط — هتنصبها بـ <span style={{ color: "#00ccff", fontWeight: "bold" }}>pip install</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
              {STACK.map(({ cat, color, items }) => (
                <div key={cat} style={{
                  background: "rgba(0,0,0,0.3)",
                  border: `1px solid ${color}22`,
                  borderRadius: 10,
                  padding: 12
                }}>
                  <div style={{
                    fontSize: 11, fontWeight: "bold", color,
                    marginBottom: 10,
                    paddingBottom: 6,
                    borderBottom: `1px solid ${color}22`
                  }}>{cat}</div>
                  {items.map(item => {
                    const [lib, ...rest] = item.split(" — ");
                    return (
                      <div key={item} style={{
                        display: "flex", alignItems: "flex-start", gap: 8,
                        padding: "5px 0",
                        borderBottom: "1px solid rgba(255,255,255,0.03)"
                      }}>
                        <span style={{ color, fontSize: 8, marginTop: 3 }}>◆</span>
                        <div>
                          <div style={{ fontSize: 11, color: "#c8d8e8", fontWeight: "bold" }}>{lib}</div>
                          {rest.length > 0 && (
                            <div style={{ fontSize: 9, color: "#4a6080" }}>{rest.join(" — ")}</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* pip install command */}
            <div style={{
              marginTop: 16,
              background: "#0d1117",
              border: "1px solid rgba(0,255,136,0.15)",
              borderRadius: 10,
              padding: 14
            }}>
              <div style={{ fontSize: 10, color: "#00ff88", marginBottom: 8 }}>
                📦 أمر التنصيب الكامل
              </div>
              <div style={{
                fontFamily: "monospace",
                fontSize: 10,
                color: "#8aff8a",
                background: "#060c10",
                padding: 10,
                borderRadius: 6,
                direction: "ltr",
                lineHeight: 1.8,
                overflowX: "auto"
              }}>
                pip install numpy scipy matplotlib pyqt5 opencv-python<br />
                pip install pillow pytesseract pandas openpyxl<br />
                pip install sounddevice pyinstaller pytest<br />
                pip install sqlalchemy customtkinter
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
