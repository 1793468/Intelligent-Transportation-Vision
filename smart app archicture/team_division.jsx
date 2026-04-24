import { useState } from "react";

const MEMBERS = [
  {
    id: 1,
    name: "عضو 1",
    role: "Audio & Algorithms Engineer",
    emoji: "🎙️",
    color: "#00ff88",
    accent: "#00cc6a",
    description: "مسؤول عن قلب النظام — الخوارزميات الصوتية وتحديد المواقع",
    phases: ["Phase 1 (جزء)", "Phase 2 كامل", "Phase 4 (جزء)"],
    tasks: [
      {
        phase: "Phase 1 — Simulation Engine (الأوديو)",
        items: [
          "كلاس Microphone: موقع، حساسية، التقاط الإشارة",
          "توليد الإشارة الصوتية: sinusoidal + noise",
          "حساب مستوى الصوت بقانون 1/r²",
          "دمج كل مصادر الصوت في إشارة واحدة",
          "حفظ الإشارات كـ WAV للاختبار",
        ]
      },
      {
        phase: "Phase 2 — TDOA Algorithm (كامل)",
        items: [
          "تطبيق GCC-PHAT: حساب التأخير بين مايكين",
          "Hyperbolic Localization من 10 بيرات",
          "Least Squares Solver لتحديد الموقع الدقيق",
          "تصحيح سرعة الصوت حسب الحرارة",
          "اختبار الخوارزمية ورسم دقتها",
          "confidence score لكل عملية تحديد",
        ]
      },
      {
        phase: "Phase 4 — Fusion (جانب الأوديو)",
        items: [
          "تحويل موقع الأوديو من متر لـ pixel",
          "إرسال نتائج TDOA لـ Fusion Engine",
          "timestamp الحدث الصوتي",
        ]
      }
    ],
    tools: ["NumPy", "SciPy", "sounddevice", "Matplotlib"],
    deliverable: "Audio Engine + TDOA Module جاهزين للتكامل"
  },
  {
    id: 2,
    name: "عضو 2",
    role: "Computer Vision Engineer",
    emoji: "📷",
    color: "#ff9644",
    accent: "#cc7733",
    description: "مسؤول عن الـ Video Pipeline — كشف العربيات وقراءة اللوحات",
    phases: ["Phase 1 (جزء)", "Phase 3 كامل", "Phase 4 (جزء)"],
    tasks: [
      {
        phase: "Phase 1 — Simulation Engine (الفيديو)",
        items: [
          "كلاس Vehicle: موقع، سرعة، نمرة، لون",
          "حركة العربية على المحور x",
          "توليد نمر لوحات عشوائية بصيغة مصرية",
          "دعم أكثر من عربية بالتوازي",
        ]
      },
      {
        phase: "Phase 3 — Video Pipeline (كامل)",
        items: [
          "رسم الطريق والعربيات بـ OpenCV (2D top-view)",
          "رسم لوحة رقم حقيقية على كل عربية",
          "bounding boxes وtracking ID لكل عربية",
          "محاكاة blur وإضاءة مختلفة للوحة",
          "OCR على اللوحة بـ pytesseract",
          "تصدير الفيديو كـ MP4",
        ]
      },
      {
        phase: "Phase 4 — Fusion (جانب الفيديو)",
        items: [
          "إرسال موقع العربية (pixel) للـ Fusion Engine",
          "timestamp كل فريم",
          "قائمة العربيات المرصودة في كل لحظة",
        ]
      }
    ],
    tools: ["OpenCV", "Pillow", "pytesseract", "NumPy"],
    deliverable: "Video Simulation + OCR Module جاهزين للتكامل"
  },
  {
    id: 3,
    name: "عضو 3",
    role: "Backend & Fusion Engineer",
    emoji: "🔗",
    color: "#aa88ff",
    accent: "#8866cc",
    description: "مسؤول عن ربط كل الأجزاء ببعض وتخزين البيانات",
    phases: ["Phase 4 كامل", "Phase 5 كامل", "Phase 7 (جزء)"],
    tasks: [
      {
        phase: "Phase 4 — Fusion Engine (كامل)",
        items: [
          "استقبال TDOA position من عضو 1",
          "استقبال Vehicle list من عضو 2",
          "Hungarian Algorithm لمطابقة أكثر من عربية",
          "Timestamp matching: فرق < 100ms",
          "confidence score للمطابقة",
          "إرسال نتيجة المخالفة لقاعدة البيانات",
        ]
      },
      {
        phase: "Phase 5 — Data Layer (كامل)",
        items: [
          "تصميم SQLite database schema",
          "جدول violations: id, plate, dB, timestamp, position",
          "جدول simulation_runs",
          "CRUD functions كاملة",
          "بحث بالنمرة والتاريخ",
          "تصدير Excel بـ Pandas + OpenPyXL",
          "حفظ screenshot وقت المخالفة",
        ]
      },
      {
        phase: "Phase 7 — Testing (Backend)",
        items: [
          "Unit tests للـ Fusion matching",
          "Unit tests لقاعدة البيانات",
          "Unit tests لتصدير الملفات",
          "اختبار دقة المطابقة في حالات مختلفة",
        ]
      }
    ],
    tools: ["SQLite3", "SQLAlchemy", "Pandas", "OpenPyXL", "pytest"],
    deliverable: "Fusion Engine + Database Layer جاهزين"
  },
  {
    id: 4,
    name: "عضو 4",
    role: "GUI & Frontend Engineer",
    emoji: "🖥️",
    color: "#ffdd44",
    accent: "#ccaa22",
    description: "مسؤول عن الواجهة الكاملة والتقارير — الوجه اللي هيشوفه الـ examiner",
    phases: ["Phase 6 كامل", "Phase 7 (جزء)", "Phase 8 كامل"],
    tasks: [
      {
        phase: "Phase 6 — GUI الرئيسي (كامل)",
        items: [
          "Main Window بـ PyQt5: Toolbar + 4 أقسام",
          "Road View: عرض الطريق والعربيات في real-time",
          "Audio Monitor: Waveform + dB bars + TDOA",
          "Control Panel: Sliders للإعدادات",
          "Violations Table: جدول مباشر بالمخالفات",
          "Popup notification عند كل مخالفة",
          "Status bar سفلي",
          "ربط الـ GUI بكل modules",
        ]
      },
      {
        phase: "Phase 7 — Analytics Dashboard",
        items: [
          "Bar chart: أعلى 10 مخالفين",
          "Line chart: مستوى الصوت على مدار الوقت",
          "Heatmap: أماكن الإزعاج على الطريق",
          "مقارنة موقع حقيقي vs محسوب",
        ]
      },
      {
        phase: "Phase 8 — Packaging",
        items: [
          "تجميع المشروع كله بـ PyInstaller",
          "تحويل لـ .exe واحد قابل للتشغيل",
          "اختبار على جهاز نظيف",
          "كتابة README وشرح الاستخدام",
          "تجهيز العرض التقديمي للـ examiner",
        ]
      }
    ],
    tools: ["PyQt5", "Matplotlib", "PyInstaller", "CustomTkinter"],
    deliverable: "تطبيق .exe كامل جاهز للتسليم"
  }
];

const TIMELINE = [
  { week: "1-2", tasks: { 1: "Phase 1: Audio Sim", 2: "Phase 1: Video Sim", 3: "—", 4: "تعلم PyQt5" } },
  { week: "3",   tasks: { 1: "GCC-PHAT", 2: "OpenCV Drawing", 3: "DB Schema", 4: "Main Window" } },
  { week: "4",   tasks: { 1: "Localization", 2: "OCR Module", 3: "CRUD Functions", 4: "Road View" } },
  { week: "5",   tasks: { 1: "TDOA Testing", 2: "Video Export", 3: "Fusion Engine", 4: "Audio Monitor" } },
  { week: "6",   tasks: { 1: "تكامل مع Fusion", 2: "تكامل مع Fusion", 3: "Export Excel", 4: "Control Panel" } },
  { week: "7",   tasks: { 1: "Unit Tests", 2: "Unit Tests", 3: "Unit Tests", 4: "Violations Table" } },
  { week: "8",   tasks: { 1: "دعم وتعديل", 2: "دعم وتعديل", 3: "دعم وتعديل", 4: "Analytics" } },
  { week: "9-10",tasks: { 1: "Code Review", 2: "Code Review", 3: "Code Review", 4: ".exe + README" } },
];

const memberColors = { 1: "#00ff88", 2: "#ff9644", 3: "#aa88ff", 4: "#ffdd44" };

export default function TeamDivision() {
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("team");

  const member = MEMBERS.find(m => m.id === selected);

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
          TEAM WORK DISTRIBUTION — 4 MEMBERS
        </div>
        <div style={{
          fontSize: 20, fontWeight: "bold",
          background: "linear-gradient(90deg, #00ff88, #ff9644, #aa88ff, #ffdd44)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          marginBottom: 4
        }}>
          👥 تقسيم العمل على الفريق
        </div>
        <div style={{ fontSize: 10, color: "#4a6080" }}>
          كل عضو عنده module مستقل — يشتغلوا بالتوازي ويتكاملوا في النهاية
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 18 }}>
        {[
          { id: "team", label: "👥 الفريق" },
          { id: "timeline", label: "📅 الجدول الزمني" },
          { id: "integration", label: "🔗 نقاط التكامل" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "7px 14px", borderRadius: 20, fontSize: 11, cursor: "pointer",
            background: tab === t.id ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${tab === t.id ? "rgba(0,255,136,0.35)" : "rgba(255,255,255,0.08)"}`,
            color: tab === t.id ? "#00ff88" : "#4a6080",
            fontFamily: "monospace", transition: "all 0.2s"
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto" }}>

        {/* TEAM TAB */}
        {tab === "team" && (
          <>
            {/* Cards grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12, marginBottom: 16 }}>
              {MEMBERS.map(m => (
                <div
                  key={m.id}
                  onClick={() => setSelected(selected === m.id ? null : m.id)}
                  style={{
                    background: selected === m.id ? `${m.color}0e` : "rgba(255,255,255,0.02)",
                    border: `1px solid ${selected === m.id ? m.color + "55" : "rgba(255,255,255,0.07)"}`,
                    borderRadius: 12,
                    cursor: "pointer",
                    transition: "all 0.25s",
                    overflow: "hidden"
                  }}
                >
                  {/* Card header */}
                  <div style={{
                    padding: "14px 16px",
                    borderBottom: selected === m.id ? `1px solid ${m.color}22` : "1px solid transparent",
                    display: "flex", alignItems: "center", gap: 12
                  }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: 12,
                      background: `${m.color}18`,
                      border: `2px solid ${m.color}44`,
                      display: "flex", alignItems: "center",
                      justifyContent: "center", fontSize: 24, flexShrink: 0
                    }}>{m.emoji}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: "bold", color: m.color }}>{m.name}</div>
                      <div style={{ fontSize: 10, color: "#6080a0", marginTop: 2 }}>{m.role}</div>
                      <div style={{ fontSize: 10, color: "#4a6080", marginTop: 3, lineHeight: 1.4 }}>{m.description}</div>
                    </div>
                    <div style={{
                      fontSize: 12, color: m.color,
                      transform: selected === m.id ? "rotate(90deg)" : "none",
                      transition: "transform 0.2s", flexShrink: 0
                    }}>▶</div>
                  </div>

                  {/* Phases badges */}
                  <div style={{ padding: "8px 16px", display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {m.phases.map(p => (
                      <span key={p} style={{
                        fontSize: 9, padding: "2px 7px", borderRadius: 8,
                        background: `${m.color}12`,
                        border: `1px solid ${m.color}28`,
                        color: m.color
                      }}>{p}</span>
                    ))}
                  </div>

                  {/* Tools */}
                  <div style={{ padding: "4px 16px 10px", display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {m.tools.map(t => (
                      <span key={t} style={{
                        fontSize: 9, padding: "2px 6px", borderRadius: 5,
                        background: "rgba(0,204,255,0.06)",
                        border: "1px solid rgba(0,204,255,0.12)",
                        color: "#6090a0"
                      }}>{t}</span>
                    ))}
                  </div>

                  {/* Expanded details */}
                  {selected === m.id && (
                    <div style={{ padding: "0 16px 16px" }}>
                      {m.tasks.map((task, ti) => (
                        <div key={ti} style={{
                          background: "rgba(0,0,0,0.3)",
                          border: `1px solid ${m.color}18`,
                          borderRadius: 8,
                          padding: "10px 12px",
                          marginBottom: 8
                        }}>
                          <div style={{ fontSize: 11, color: m.color, fontWeight: "bold", marginBottom: 8 }}>
                            {task.phase}
                          </div>
                          {task.items.map((item, ii) => (
                            <div key={ii} style={{
                              display: "flex", gap: 8, padding: "4px 0",
                              borderBottom: ii < task.items.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none"
                            }}>
                              <div style={{
                                width: 15, height: 15, borderRadius: 3,
                                border: `1px solid ${m.color}44`,
                                background: `${m.color}0a`,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 7, color: m.color, flexShrink: 0, marginTop: 1
                              }}>{ii + 1}</div>
                              <span style={{ fontSize: 10, color: "#6080a0", lineHeight: 1.5 }}>{item}</span>
                            </div>
                          ))}
                        </div>
                      ))}

                      {/* Deliverable */}
                      <div style={{
                        background: `${m.color}0a`,
                        border: `1px solid ${m.color}33`,
                        borderRadius: 7,
                        padding: "8px 12px",
                        display: "flex", gap: 8, alignItems: "center"
                      }}>
                        <span style={{ fontSize: 14 }}>🎯</span>
                        <div>
                          <div style={{ fontSize: 9, color: "#4a6080", marginBottom: 2 }}>الـ Deliverable النهائي</div>
                          <div style={{ fontSize: 10, color: m.color, fontWeight: "bold" }}>{m.deliverable}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Summary */}
            <div style={{
              background: "rgba(0,0,0,0.3)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: 10, padding: 14
            }}>
              <div style={{ fontSize: 11, color: "#00ff88", marginBottom: 10, textAlign: "center" }}>
                📊 ملخص التوزيع
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                {MEMBERS.map(m => (
                  <div key={m.id} style={{
                    textAlign: "center",
                    padding: 10,
                    background: `${m.color}08`,
                    border: `1px solid ${m.color}22`,
                    borderRadius: 8
                  }}>
                    <div style={{ fontSize: 20, marginBottom: 4 }}>{m.emoji}</div>
                    <div style={{ fontSize: 11, fontWeight: "bold", color: m.color, marginBottom: 3 }}>{m.name}</div>
                    <div style={{ fontSize: 9, color: "#4a6080", lineHeight: 1.6 }}>
                      {m.tasks.reduce((a, t) => a + t.items.length, 0)} مهمة
                    </div>
                    <div style={{ fontSize: 9, color: "#4a6080" }}>
                      {m.phases.length} مراحل
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* TIMELINE TAB */}
        {tab === "timeline" && (
          <div style={{
            background: "rgba(0,0,0,0.3)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 12, padding: 14, overflowX: "auto"
          }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 500 }}>
              <thead>
                <tr>
                  <th style={{ padding: "8px 10px", fontSize: 10, color: "#4a6080", textAlign: "right", borderBottom: "1px solid #1e2a3a", fontWeight: "normal", whiteSpace: "nowrap" }}>
                    الأسبوع
                  </th>
                  {MEMBERS.map(m => (
                    <th key={m.id} style={{
                      padding: "8px 10px", fontSize: 10, color: m.color,
                      borderBottom: "1px solid #1e2a3a", fontWeight: "bold", textAlign: "center"
                    }}>
                      {m.emoji} {m.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIMELINE.map((row, ri) => (
                  <tr key={ri} style={{ background: ri % 2 === 0 ? "rgba(255,255,255,0.01)" : "transparent" }}>
                    <td style={{
                      padding: "8px 10px", fontSize: 10,
                      color: "#00ccff", fontWeight: "bold",
                      borderBottom: "1px solid #1a2030", whiteSpace: "nowrap"
                    }}>
                      أسبوع {row.week}
                    </td>
                    {MEMBERS.map(m => (
                      <td key={m.id} style={{
                        padding: "7px 10px", textAlign: "center",
                        borderBottom: "1px solid #1a2030"
                      }}>
                        {row.tasks[m.id] !== "—" ? (
                          <div style={{
                            fontSize: 9,
                            padding: "3px 7px",
                            borderRadius: 5,
                            background: `${m.color}12`,
                            border: `1px solid ${m.color}28`,
                            color: m.color,
                            display: "inline-block"
                          }}>
                            {row.tasks[m.id]}
                          </div>
                        ) : (
                          <span style={{ fontSize: 9, color: "#2a3a4a" }}>—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* INTEGRATION TAB */}
        {tab === "integration" && (
          <div>
            <div style={{
              background: "rgba(0,0,0,0.3)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 12, padding: 16, marginBottom: 12
            }}>
              <div style={{ fontSize: 12, color: "#00ccff", marginBottom: 16, textAlign: "center", fontWeight: "bold" }}>
                🔗 كيف الـ 4 أجزاء بتتكامل مع بعض
              </div>

              {/* Flow diagram */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Top row */}
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  {[1, 2].map(id => {
                    const m = MEMBERS.find(x => x.id === id);
                    return (
                      <div key={id} style={{
                        flex: "1 1 200px", maxWidth: 260,
                        background: `${m.color}0e`,
                        border: `2px solid ${m.color}44`,
                        borderRadius: 10, padding: 12, textAlign: "center"
                      }}>
                        <div style={{ fontSize: 22 }}>{m.emoji}</div>
                        <div style={{ fontSize: 11, color: m.color, fontWeight: "bold" }}>{m.name}</div>
                        <div style={{ fontSize: 9, color: "#4a6080", marginTop: 4 }}>{m.role}</div>
                        <div style={{
                          marginTop: 8, padding: "4px 8px",
                          background: `${m.color}18`,
                          borderRadius: 5, fontSize: 9, color: m.color
                        }}>
                          {id === 1 ? "Output: TDOA Position + dB" : "Output: Vehicle List + Plates"}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Arrows down */}
                <div style={{ display: "flex", justifyContent: "center", gap: 100 }}>
                  {[1, 2].map(i => (
                    <div key={i} style={{ textAlign: "center", color: "#2a4a3a" }}>
                      <div style={{ fontSize: 20 }}>↓</div>
                    </div>
                  ))}
                </div>

                {/* Fusion */}
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <div style={{
                    flex: "0 0 300px",
                    background: `${MEMBERS[2].color}0e`,
                    border: `2px solid ${MEMBERS[2].color}55`,
                    borderRadius: 10, padding: 14, textAlign: "center",
                    boxShadow: `0 0 20px ${MEMBERS[2].color}18`
                  }}>
                    <div style={{ fontSize: 22 }}>{MEMBERS[2].emoji}</div>
                    <div style={{ fontSize: 13, color: MEMBERS[2].color, fontWeight: "bold" }}>
                      {MEMBERS[2].name} — Fusion Engine
                    </div>
                    <div style={{ fontSize: 9, color: "#4a6080", margin: "6px 0" }}>
                      يستقبل من عضو 1 و 2 → يطابق → يرسل للـ DB
                    </div>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
                      {["Hungarian Match", "Timestamp Sync", "SQLite DB", "Export Excel"].map(t => (
                        <span key={t} style={{
                          fontSize: 8, padding: "2px 6px", borderRadius: 5,
                          background: `${MEMBERS[2].color}18`,
                          border: `1px solid ${MEMBERS[2].color}28`,
                          color: MEMBERS[2].color
                        }}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Arrow down */}
                <div style={{ textAlign: "center", color: "#2a3a5a", fontSize: 20 }}>↓</div>

                {/* GUI */}
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <div style={{
                    flex: "0 0 300px",
                    background: `${MEMBERS[3].color}0e`,
                    border: `2px solid ${MEMBERS[3].color}55`,
                    borderRadius: 10, padding: 14, textAlign: "center",
                    boxShadow: `0 0 20px ${MEMBERS[3].color}18`
                  }}>
                    <div style={{ fontSize: 22 }}>{MEMBERS[3].emoji}</div>
                    <div style={{ fontSize: 13, color: MEMBERS[3].color, fontWeight: "bold" }}>
                      {MEMBERS[3].name} — GUI & Final App
                    </div>
                    <div style={{ fontSize: 9, color: "#4a6080", margin: "6px 0" }}>
                      بيعرض كل حاجة في واجهة وبيغلف المشروع كـ .exe
                    </div>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
                      {["PyQt5 Main Window", "Real-time Plots", "Analytics", ".exe Package"].map(t => (
                        <span key={t} style={{
                          fontSize: 8, padding: "2px 6px", borderRadius: 5,
                          background: `${MEMBERS[3].color}18`,
                          border: `1px solid ${MEMBERS[3].color}28`,
                          color: MEMBERS[3].color
                        }}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interface contracts */}
            <div style={{
              background: "rgba(0,0,0,0.3)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 12, padding: 14
            }}>
              <div style={{ fontSize: 11, color: "#ffdd44", marginBottom: 12, fontWeight: "bold" }}>
                📋 الاتفاق بين الأعضاء (Interface Contracts)
              </div>
              {[
                {
                  from: "عضو 1 → عضو 3",
                  c1: "#00ff88", c2: "#aa88ff",
                  contract: `audio_result = {\n  'position': float,  # متر على الطريق\n  'dB': float,        # مستوى الصوت\n  'timestamp': float, # وقت الحدث\n  'confidence': float # 0.0 - 1.0\n}`
                },
                {
                  from: "عضو 2 → عضو 3",
                  c1: "#ff9644", c2: "#aa88ff",
                  contract: `vehicle_list = [{\n  'id': int,\n  'plate': str,       # رقم اللوحة\n  'pixel_x': int,     # موقع في الفريم\n  'timestamp': float\n}]`
                },
                {
                  from: "عضو 3 → عضو 4",
                  c1: "#aa88ff", c2: "#ffdd44",
                  contract: `violation = {\n  'plate': str,\n  'dB': float,\n  'position': float,\n  'timestamp': str,\n  'screenshot': bytes\n}`
                },
              ].map(({ from, c1, c2, contract }) => (
                <div key={from} style={{
                  background: "rgba(0,0,0,0.2)",
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: 8, padding: 10, marginBottom: 8
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 5, background: `${c1}18`, border: `1px solid ${c1}28`, color: c1 }}>
                      {from.split(" → ")[0]}
                    </span>
                    <span style={{ color: "#2a4a6a", fontSize: 12 }}>→</span>
                    <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 5, background: `${c2}18`, border: `1px solid ${c2}28`, color: c2 }}>
                      {from.split(" → ")[1]}
                    </span>
                  </div>
                  <pre style={{
                    fontSize: 9, color: "#6aff9a",
                    background: "#060c10", padding: 8, borderRadius: 5,
                    margin: 0, overflowX: "auto", direction: "ltr",
                    lineHeight: 1.6, fontFamily: "monospace"
                  }}>{contract}</pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
