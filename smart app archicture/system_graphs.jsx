import { useEffect, useRef, useState } from "react";

/* ─── DATA ─────────────────────────────────────────────── */
const SYSTEM_NODES = [
  { id: "road",    x: 400, y: 50,  label: "🛣️ الطريق\n100 متر",          color: "#334",   text: "#888",  w: 120, h: 48 },
  { id: "mics",    x: 160, y: 160, label: "🎙️ 20 مايك\nعلى الجانبين",   color: "#003322", border: "#00ff88", text: "#00ff88", w: 140, h: 48 },
  { id: "cam",     x: 640, y: 160, label: "📷 كاميرا\nمرور 4K",          color: "#332200", border: "#ff9644", text: "#ff9644", w: 130, h: 48 },
  { id: "sig",     x: 160, y: 290, label: "📡 إشارة صوتية\n+ ضوضاء",     color: "#002233", border: "#00ccff", text: "#00ccff", w: 140, h: 48 },
  { id: "frames",  x: 640, y: 290, label: "🖼️ فريمات\nفيديو",            color: "#332200", border: "#ff9644", text: "#ff9644", w: 130, h: 48 },
  { id: "tdoa",    x: 160, y: 420, label: "⏱️ GCC-PHAT\nTDOA",          color: "#003322", border: "#00ff88", text: "#00ff88", w: 140, h: 48 },
  { id: "yolo",    x: 640, y: 420, label: "🤖 YOLO\nDetection",          color: "#332200", border: "#ff9644", text: "#ff9644", w: 130, h: 48 },
  { id: "pos",     x: 160, y: 540, label: "📍 موقع العربية\n(متر)",       color: "#003322", border: "#00ff88", text: "#00ff88", w: 140, h: 48 },
  { id: "ocr",     x: 640, y: 540, label: "🔤 OCR\nنمرة اللوحة",         color: "#332200", border: "#ff9644", text: "#ff9644", w: 130, h: 48 },
  { id: "fusion",  x: 400, y: 640, label: "🔗 Fusion Engine\nمطابقة",    color: "#220033", border: "#aa88ff", text: "#aa88ff", w: 160, h: 52 },
  { id: "db",      x: 400, y: 760, label: "🗄️ SQLite DB\nتخزين",        color: "#220033", border: "#aa88ff", text: "#aa88ff", w: 140, h: 48 },
  { id: "gui",     x: 400, y: 870, label: "🖥️ GUI\nواجهة المستخدم",     color: "#333300", border: "#ffdd44", text: "#ffdd44", w: 150, h: 52 },
  { id: "alert",   x: 640, y: 870, label: "⚠️ تنبيه\nمخالفة",           color: "#330000", border: "#ff4444", text: "#ff4444", w: 120, h: 48 },
  { id: "report",  x: 160, y: 870, label: "📊 تقارير\nExcel/Charts",     color: "#333300", border: "#ffdd44", text: "#ffdd44", w: 130, h: 48 },
];

const SYSTEM_EDGES = [
  { from: "road",   to: "mics",   label: "صوت" },
  { from: "road",   to: "cam",    label: "فيديو" },
  { from: "mics",   to: "sig" },
  { from: "cam",    to: "frames" },
  { from: "sig",    to: "tdoa" },
  { from: "frames", to: "yolo" },
  { from: "tdoa",   to: "pos" },
  { from: "yolo",   to: "ocr" },
  { from: "pos",    to: "fusion" },
  { from: "ocr",    to: "fusion" },
  { from: "fusion", to: "db" },
  { from: "db",     to: "gui" },
  { from: "gui",    to: "alert" },
  { from: "gui",    to: "report" },
];

/* Member colours */
const MC = { 1: "#00ff88", 2: "#ff9644", 3: "#aa88ff", 4: "#ffdd44" };

const MEMBER_NODES = [
  { id:"m1", x:100, y:80,  label:"🎙️ عضو 1\nAudio Engineer",   color:"#003322", border:MC[1], text:MC[1], w:150, h:52 },
  { id:"m2", x:480, y:80,  label:"📷 عضو 2\nVision Engineer",   color:"#332200", border:MC[2], text:MC[2], w:150, h:52 },
  { id:"m3", x:100, y:580, label:"🔗 عضو 3\nFusion & Backend",  color:"#220033", border:MC[3], text:MC[3], w:155, h:52 },
  { id:"m4", x:480, y:580, label:"🖥️ عضو 4\nGUI & Packaging",  color:"#333300", border:MC[4], text:MC[4], w:155, h:52 },

  // member 1 tasks
  { id:"t1a", x:100, y:210, label:"🎲 Mic Sim\nكلاس مايك", color:"#001a11", border:MC[1]+"88", text:MC[1], w:130, h:42 },
  { id:"t1b", x:100, y:310, label:"📡 إشارة صوتية\n+ Noise", color:"#001a11", border:MC[1]+"88", text:MC[1], w:130, h:42 },
  { id:"t1c", x:100, y:410, label:"⏱️ GCC-PHAT\nTDOA", color:"#001a11", border:MC[1]+"88", text:MC[1], w:130, h:42 },
  { id:"t1d", x:100, y:510, label:"📍 Localization\nموقع الصوت", color:"#001a11", border:MC[1]+"88", text:MC[1], w:130, h:42 },

  // member 2 tasks
  { id:"t2a", x:480, y:210, label:"🚗 Vehicle Sim\nكلاس عربية", color:"#1a1100", border:MC[2]+"88", text:MC[2], w:130, h:42 },
  { id:"t2b", x:480, y:310, label:"🎨 OpenCV Draw\nرسم الطريق", color:"#1a1100", border:MC[2]+"88", text:MC[2], w:130, h:42 },
  { id:"t2c", x:480, y:410, label:"🤖 YOLO Sim\nكشف عربيات", color:"#1a1100", border:MC[2]+"88", text:MC[2], w:130, h:42 },
  { id:"t2d", x:480, y:510, label:"🔤 OCR\nنمرة اللوحة", color:"#1a1100", border:MC[2]+"88", text:MC[2], w:130, h:42 },

  // member 3 tasks
  { id:"t3a", x:100, y:700, label:"🔗 Fusion\nمطابقة", color:"#110022", border:MC[3]+"88", text:MC[3], w:130, h:42 },
  { id:"t3b", x:100, y:800, label:"🗄️ SQLite\nقاعدة بيانات", color:"#110022", border:MC[3]+"88", text:MC[3], w:130, h:42 },
  { id:"t3c", x:100, y:900, label:"📤 Export\nExcel/CSV", color:"#110022", border:MC[3]+"88", text:MC[3], w:130, h:42 },

  // member 4 tasks
  { id:"t4a", x:480, y:700, label:"🪟 Main Window\nPyQt5", color:"#1a1a00", border:MC[4]+"88", text:MC[4], w:130, h:42 },
  { id:"t4b", x:480, y:800, label:"📊 Charts\nMatplotlib", color:"#1a1a00", border:MC[4]+"88", text:MC[4], w:130, h:42 },
  { id:"t4c", x:480, y:900, label:"📦 PyInstaller\n.exe", color:"#1a1a00", border:MC[4]+"88", text:MC[4], w:130, h:42 },

  // shared nodes
  { id:"sh1", x:290, y:530, label:"🔗 Interface\nContracts", color:"#111", border:"#445566", text:"#6688aa", w:130, h:42 },
  { id:"sh2", x:290, y:750, label:"🖥️ Final App\n.exe", color:"#111", border:"#445566", text:"#88aacc", w:130, h:42 },
];

const MEMBER_EDGES = [
  // m1 chain
  { from:"m1",  to:"t1a", color:MC[1] },
  { from:"t1a", to:"t1b", color:MC[1] },
  { from:"t1b", to:"t1c", color:MC[1] },
  { from:"t1c", to:"t1d", color:MC[1] },
  // m2 chain
  { from:"m2",  to:"t2a", color:MC[2] },
  { from:"t2a", to:"t2b", color:MC[2] },
  { from:"t2b", to:"t2c", color:MC[2] },
  { from:"t2c", to:"t2d", color:MC[2] },
  // m1+m2 → interface
  { from:"t1d", to:"sh1", color:MC[1], dash:true },
  { from:"t2d", to:"sh1", color:MC[2], dash:true },
  // interface → m3
  { from:"sh1", to:"m3",  color:MC[3], dash:true },
  // m3 chain
  { from:"m3",  to:"t3a", color:MC[3] },
  { from:"t3a", to:"t3b", color:MC[3] },
  { from:"t3b", to:"t3c", color:MC[3] },
  // m4 chain
  { from:"m4",  to:"t4a", color:MC[4] },
  { from:"t4a", to:"t4b", color:MC[4] },
  { from:"t4b", to:"t4c", color:MC[4] },
  // m3+m4 → final
  { from:"t3b", to:"sh2", color:MC[3], dash:true },
  { from:"t4c", to:"sh2", color:MC[4], dash:true },
];

/* ─── HELPERS ───────────────────────────────────────────── */
function nodeCenter(n) { return { x: n.x + n.w / 2, y: n.y + n.h / 2 }; }

function edgePath(a, b) {
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2;
  const bx = b.x + b.w / 2, by = b.y + b.h / 2;
  const dy = by - ay;
  return `M ${ax} ${ay + a.h / 2} C ${ax} ${ay + dy * 0.55}, ${bx} ${by - dy * 0.55}, ${bx} ${by - b.h / 2}`;
}

function Graph({ nodes, edges, width, height, title, subtitle }) {
  const [hovered, setHovered] = useState(null);
  const nodeMap = Object.fromEntries(nodes.map(n => [n.id, n]));

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 14, fontWeight: "bold", color: "#c8d8e8" }}>{title}</div>
        <div style={{ fontSize: 10, color: "#4a6080", marginTop: 2 }}>{subtitle}</div>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", maxWidth: width, display: "block", margin: "0 auto" }}
      >
        <defs>
          {["#00ff88","#ff9644","#aa88ff","#ffdd44","#00ccff","#ff4444","#888","#6688aa"].map(c => (
            <marker key={c} id={`arr-${c.replace("#","")}`}
              markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <polygon points="0 0,7 3.5,0 7" fill={c} opacity="0.8" />
            </marker>
          ))}
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* grid */}
        {Array.from({ length: Math.ceil(width / 40) }).map((_, i) => (
          <line key={`vg${i}`} x1={i*40} y1={0} x2={i*40} y2={height}
            stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
        ))}
        {Array.from({ length: Math.ceil(height / 40) }).map((_, i) => (
          <line key={`hg${i}`} x1={0} y1={i*40} x2={width} y2={i*40}
            stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
        ))}

        {/* edges */}
        {edges.map((e, i) => {
          const a = nodeMap[e.from], b = nodeMap[e.to];
          if (!a || !b) return null;
          const col = e.color || "#334455";
          const arrId = `arr-${col.replace("#","")}`;
          return (
            <g key={i}>
              <path d={edgePath(a, b)}
                stroke={col} strokeWidth={e.dash ? 1.5 : 2}
                strokeDasharray={e.dash ? "6 4" : undefined}
                fill="none" opacity={0.7}
                markerEnd={`url(#${arrId})`}
              />
              {e.label && (() => {
                const mx = (a.x+a.w/2+b.x+b.w/2)/2;
                const my = (a.y+a.h/2+b.y+b.h/2)/2;
                return (
                  <text x={mx+6} y={my} fill={col} fontSize="9" opacity="0.8">{e.label}</text>
                );
              })()}
            </g>
          );
        })}

        {/* nodes */}
        {nodes.map(n => {
          const isH = hovered === n.id;
          const lines = n.label.split("\n");
          const bCol = n.border || "#445566";
          return (
            <g key={n.id}
              onMouseEnter={() => setHovered(n.id)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              {isH && (
                <rect x={n.x-4} y={n.y-4} width={n.w+8} height={n.h+8}
                  rx="12" fill={bCol} opacity="0.12" filter="url(#glow)" />
              )}
              <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="8"
                fill={n.color || "#111"}
                stroke={bCol}
                strokeWidth={isH ? 2 : 1.5}
                opacity={isH ? 1 : 0.92}
              />
              {lines.map((line, li) => (
                <text key={li}
                  x={n.x + n.w / 2}
                  y={n.y + (n.h / 2) + (li - (lines.length - 1) / 2) * 14}
                  textAnchor="middle" dominantBaseline="middle"
                  fill={n.text || "#c8d8e8"}
                  fontSize={li === 0 ? "11" : "9"}
                  fontWeight={li === 0 ? "bold" : "normal"}
                  fontFamily="'Courier New', monospace"
                />
              ))}
              {lines.map((line, li) => (
                <text key={`t${li}`}
                  x={n.x + n.w / 2}
                  y={n.y + (n.h / 2) + (li - (lines.length - 1) / 2) * 14 + 1}
                  textAnchor="middle" dominantBaseline="middle"
                  fill={n.text || "#c8d8e8"}
                  fontSize={li === 0 ? "11" : "9"}
                  fontWeight={li === 0 ? "bold" : "normal"}
                  fontFamily="'Courier New', monospace"
                >{line}</text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─── LEGEND ─────────────────────────────────────────────── */
function Legend({ items }) {
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", marginTop: 10 }}>
      {items.map(({ color, label }) => (
        <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 24, height: 3, background: color, borderRadius: 2 }} />
          <span style={{ fontSize: 10, color: "#6080a0" }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── APP ─────────────────────────────────────────────────── */
export default function Graphs() {
  const [tab, setTab] = useState("system");

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080c14",
      fontFamily: "'Courier New', monospace",
      color: "#c8d8e8",
      padding: "18px 14px",
      direction: "rtl"
    }}>
      {/* header */}
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div style={{ fontSize: 10, color: "#2a4060", letterSpacing: 3, marginBottom: 4 }}>
          SYSTEM & TEAM GRAPHS
        </div>
        <div style={{
          fontSize: 20, fontWeight: "bold",
          background: "linear-gradient(90deg,#00ff88,#ff9644,#aa88ff,#ffdd44)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
        }}>
          📊 جرافات المشروع الكاملة
        </div>
      </div>

      {/* tabs */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 18 }}>
        {[
          { id: "system", label: "🔄 System Flow" },
          { id: "team",   label: "👥 Team Contribution" },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "8px 20px", borderRadius: 20, fontSize: 12, cursor: "pointer",
            background: tab === t.id ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${tab === t.id ? "rgba(0,255,136,0.4)" : "rgba(255,255,255,0.08)"}`,
            color: tab === t.id ? "#00ff88" : "#4a6080",
            fontFamily: "monospace", transition: "all 0.2s"
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 880, margin: "0 auto" }}>

        {tab === "system" && (
          <div style={{
            background: "rgba(0,0,0,0.35)",
            border: "1px solid rgba(0,255,136,0.1)",
            borderRadius: 14, padding: 16
          }}>
            <Graph
              nodes={SYSTEM_NODES}
              edges={SYSTEM_EDGES}
              width={800} height={980}
              title="🔄 System Flow — مراحل السيستم كاملة"
              subtitle="من الطريق ← المايكات والكاميرا ← المعالجة ← Fusion ← GUI"
            />
            <Legend items={[
              { color: "#00ff88", label: "Audio Track" },
              { color: "#ff9644", label: "Video Track" },
              { color: "#aa88ff", label: "Fusion & DB" },
              { color: "#ffdd44", label: "GUI & Output" },
            ]} />

            {/* Stage labels */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8, marginTop: 16 }}>
              {[
                { color:"#00ff88", stage:"Audio Track", desc:"مايكات → إشارة → GCC-PHAT → موقع بالمتر" },
                { color:"#ff9644", stage:"Video Track", desc:"كاميرا → فريمات → YOLO → OCR → نمرة اللوحة" },
                { color:"#aa88ff", stage:"Fusion + DB", desc:"ربط الموقع بالنمرة → تخزين في SQLite" },
                { color:"#ffdd44", stage:"GUI + Output", desc:"عرض مباشر + تنبيهات + تقارير + export" },
              ].map(({ color, stage, desc }) => (
                <div key={stage} style={{
                  padding: "8px 12px", borderRadius: 8,
                  background: `${color}08`,
                  border: `1px solid ${color}22`
                }}>
                  <div style={{ fontSize: 11, color, fontWeight: "bold", marginBottom: 3 }}>{stage}</div>
                  <div style={{ fontSize: 10, color: "#4a6080", lineHeight: 1.5 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "team" && (
          <div style={{
            background: "rgba(0,0,0,0.35)",
            border: "1px solid rgba(100,150,255,0.1)",
            borderRadius: 14, padding: 16
          }}>
            <Graph
              nodes={MEMBER_NODES}
              edges={MEMBER_EDGES}
              width={720} height={1000}
              title="👥 Team Contribution — شغل كل عضو في السيستم"
              subtitle="كل عضو عنده pipeline مستقل — يتكاملوا في الـ Interface Contracts"
            />
            <Legend items={[
              { color: MC[1], label: "عضو 1 — Audio & TDOA" },
              { color: MC[2], label: "عضو 2 — Vision & OCR" },
              { color: MC[3], label: "عضو 3 — Fusion & DB" },
              { color: MC[4], label: "عضو 4 — GUI & .exe" },
            ]} />

            {/* Member summary */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8, marginTop: 16 }}>
              {[
                { id:1, emoji:"🎙️", name:"عضو 1",  modules:["Mic Simulation","Signal Gen","GCC-PHAT","Localization"] },
                { id:2, emoji:"📷", name:"عضو 2",  modules:["Vehicle Sim","OpenCV Draw","YOLO Sim","OCR Module"] },
                { id:3, emoji:"🔗", name:"عضو 3",  modules:["Fusion Engine","SQLite DB","Export Excel"] },
                { id:4, emoji:"🖥️", name:"عضو 4",  modules:["PyQt5 GUI","Matplotlib","PyInstaller .exe"] },
              ].map(({ id, emoji, name, modules }) => (
                <div key={id} style={{
                  padding: "10px 12px", borderRadius: 8,
                  background: `${MC[id]}08`,
                  border: `1px solid ${MC[id]}22`
                }}>
                  <div style={{ fontSize: 12, color: MC[id], fontWeight: "bold", marginBottom: 6 }}>
                    {emoji} {name}
                  </div>
                  {modules.map(m => (
                    <div key={m} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                      <div style={{ width: 4, height: 4, borderRadius: "50%", background: MC[id], flexShrink:0 }} />
                      <span style={{ fontSize: 10, color: "#6080a0" }}>{m}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
