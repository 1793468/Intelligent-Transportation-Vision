import { useState, useEffect, useRef } from "react";

const SPEED_OF_SOUND = 343;
const MIC_PAIRS = 10;
const ROAD_LENGTH = 100;

function AnimatedWave({ delay = 0, color = "#00ff88", amplitude = 20, freq = 2 }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let t = delay * 60;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      for (let x = 0; x < canvas.width; x++) {
        const y = canvas.height / 2 + amplitude * Math.sin((x / canvas.width) * Math.PI * 2 * freq + t * 0.05);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      t++;
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [delay, color, amplitude, freq]);
  return <canvas ref={canvasRef} width={120} height={40} className="rounded" />;
}

function TDOAVisualizer({ vehiclePos }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // Background grid
      ctx.strokeStyle = "rgba(0,255,136,0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const roadY = H / 2;
      const micR = W * 0.15, micL = W * 0.85;
      const carX = W * (vehiclePos / 100);

      // Road
      ctx.fillStyle = "#1a1a2e";
      ctx.fillRect(0, roadY - 18, W, 36);
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(0, roadY); ctx.lineTo(W, roadY); ctx.stroke();
      ctx.setLineDash([]);

      // Sound waves from car (ripples)
      const waveCount = 4;
      for (let i = 0; i < waveCount; i++) {
        const r = ((frame * 1.5 + i * 22) % 90);
        const alpha = 1 - r / 90;
        ctx.beginPath();
        ctx.arc(carX, roadY, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,200,0,${alpha * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Distance lines to mics
      const distR = Math.abs(carX - micR);
      const distL = Math.abs(micL - carX);
      const tdoa = ((distL - distR) / SPEED_OF_SOUND * 1000).toFixed(2);

      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "rgba(255,100,100,0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(carX, roadY); ctx.lineTo(micR, roadY - 18); ctx.stroke();
      ctx.strokeStyle = "rgba(100,150,255,0.6)";
      ctx.beginPath(); ctx.moveTo(carX, roadY); ctx.lineTo(micL, roadY - 18); ctx.stroke();
      ctx.setLineDash([]);

      // Mic R
      ctx.beginPath(); ctx.arc(micR, roadY - 22, 8, 0, Math.PI * 2);
      ctx.fillStyle = distR < distL ? "#ff6464" : "#ff6464aa";
      ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
      ctx.fillText("M-R", micR, roadY - 34);

      // Mic L
      ctx.beginPath(); ctx.arc(micL, roadY - 22, 8, 0, Math.PI * 2);
      ctx.fillStyle = distL < distR ? "#6496ff" : "#6496ffaa";
      ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText("M-L", micL, roadY - 34);

      // Car
      ctx.save();
      ctx.translate(carX, roadY);
      ctx.fillStyle = "#ffd700";
      ctx.fillRect(-12, -6, 24, 12);
      ctx.fillStyle = "#ffaa00";
      ctx.fillRect(-8, -9, 16, 4);
      // sound icon
      ctx.fillStyle = "#ff4444";
      ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("♪", 0, -14);
      ctx.restore();

      // TDOA label
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(W / 2 - 60, H - 28, 120, 22);
      ctx.fillStyle = "#00ff88";
      ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
      ctx.fillText(`Δt = ${tdoa} ms`, W / 2, H - 12);

      // Distance labels
      ctx.fillStyle = "#ff6464"; ctx.font = "9px monospace"; ctx.textAlign = "left";
      ctx.fillText(`d₁=${distR.toFixed(0)}px`, micR + 2, roadY - 5);
      ctx.fillStyle = "#6496ff"; ctx.textAlign = "right";
      ctx.fillText(`d₂=${distL.toFixed(0)}px`, micL - 2, roadY - 5);

      frame++;
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [vehiclePos]);

  return <canvas ref={canvasRef} width={320} height={110} style={{ width: "100%", borderRadius: 8 }} />;
}

function RoadTopView({ activeStep, vehiclePos, setVehiclePos }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = "#0d1117";
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = "rgba(0,255,136,0.04)";
      for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const roadLeft = W * 0.15, roadRight = W * 0.85;
      const roadW = roadRight - roadLeft;

      // Road surface
      const roadGrad = ctx.createLinearGradient(roadLeft, 0, roadRight, 0);
      roadGrad.addColorStop(0, "#1a1f2e");
      roadGrad.addColorStop(0.5, "#222840");
      roadGrad.addColorStop(1, "#1a1f2e");
      ctx.fillStyle = roadGrad;
      ctx.fillRect(roadLeft, 0, roadW, H);

      // Road borders
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(roadLeft, 0); ctx.lineTo(roadLeft, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(roadRight, 0); ctx.lineTo(roadRight, H); ctx.stroke();

      // Center dashes
      ctx.strokeStyle = "#ffdd44"; ctx.lineWidth = 2; ctx.setLineDash([15, 10]);
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);

      // Distance markers
      for (let i = 0; i <= 10; i++) {
        const y = (H / 10) * i;
        ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(roadLeft - 10, y); ctx.lineTo(roadRight + 10, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = "9px monospace"; ctx.textAlign = "right";
        ctx.fillText(`${i * 10}m`, roadLeft - 14, y + 3);
      }

      // Mic pairs
      for (let i = 0; i < MIC_PAIRS; i++) {
        const y = (H / (MIC_PAIRS)) * i + H / (MIC_PAIRS * 2);
        const isActive = activeStep >= 1;
        const carY = (vehiclePos / 100) * H;
        const isNear = Math.abs(carY - y) < H / MIC_PAIRS;

        const micColor = isNear && activeStep >= 2 ? "#ff6464" : (isActive ? "#00ff88" : "#334");
        const glowSize = isNear && activeStep >= 2 ? 12 : 4;

        // Right mic
        ctx.beginPath(); ctx.arc(roadRight + 18, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = micColor; ctx.shadowColor = micColor; ctx.shadowBlur = glowSize;
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();

        // Left mic
        ctx.beginPath(); ctx.arc(roadLeft - 18, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = micColor; ctx.shadowColor = micColor; ctx.shadowBlur = glowSize;
        ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();

        // Connecting line (faint)
        ctx.strokeStyle = isNear && activeStep >= 2 ? "rgba(255,100,100,0.3)" : "rgba(0,255,136,0.08)";
        ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(roadLeft - 12, y); ctx.lineTo(roadRight + 12, y); ctx.stroke();
        ctx.setLineDash([]);

        // Pair label
        ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.font = "8px monospace"; ctx.textAlign = "center";
        ctx.fillText(`P${i + 1}`, roadRight + 32, y + 3);
      }

      // Vehicle
      if (activeStep >= 1) {
        const carX = W / 2;
        const carY = (vehiclePos / 100) * H;

        // Sound waves
        if (activeStep >= 2) {
          for (let r = 0; r < 4; r++) {
            const radius = ((frame * 2 + r * 18) % 70);
            ctx.beginPath();
            ctx.arc(carX, carY, radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255,200,0,${(1 - radius / 70) * 0.6})`;
            ctx.lineWidth = 1.5; ctx.stroke();
          }
        }

        // Car body
        ctx.save(); ctx.translate(carX, carY);
        ctx.shadowColor = "#ffd700"; ctx.shadowBlur = 15;
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(-10, -18, 20, 36);
        ctx.fillStyle = "#ffaa00";
        ctx.fillRect(-7, -22, 14, 8);
        ctx.fillRect(-7, 14, 14, 8);
        ctx.shadowBlur = 0;

        // Noise indicator
        if (activeStep >= 2) {
          ctx.fillStyle = "#ff4444";
          ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center";
          ctx.fillText("🔊", 0, -28);
        }
        ctx.restore();

        // dB badge
        if (activeStep >= 2) {
          ctx.fillStyle = "rgba(255,68,68,0.9)";
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(carX + 14, carY - 36, 42, 18, 4) : ctx.rect(carX + 14, carY - 36, 42, 18);
          ctx.fill();
          ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
          ctx.fillText("92 dB!", carX + 35, carY - 23);
        }
      }

      frame++;
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [activeStep, vehiclePos]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={420}
      style={{ width: "100%", borderRadius: 12, cursor: "ns-resize" }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const y = e.clientY - rect.top;
        setVehiclePos((y / rect.height) * 100);
      }}
    />
  );
}

const STEPS = [
  { id: 0, icon: "🚗", title: "العربية تدخل المسار", desc: "العربية بتدخل الـ 100 متر المراقبة — الكاميرا بتلتقط اللوحة" },
  { id: 1, icon: "🎙️", title: "المايكات تسمع الصوت", desc: "المايكات الأقرب للعربية بتسجل الصوت — كل بير مايكات بيشتغل مستقل" },
  { id: 2, icon: "⏱️", title: "حساب TDOA", desc: "بنحسب الفرق الزمني Δt بين سماع المايك الأيمن والأيسر لنفس الصوت" },
  { id: 3, icon: "📍", title: "تحديد موقع العربية", desc: "من خلال معادلة d = Δt × 343 m/s بنحدد بالضبط العربية فين على الطريق" },
  { id: 4, icon: "🔗", title: "ربط الأوديو بالفيديو", desc: "الموقع المحسوب من الأوديو بيتطابق مع موقع العربية في الكاميرا → نمرة اللوحة" },
  { id: 5, icon: "⚠️", title: "تسجيل المخالفة", desc: "لو الصوت فوق 85 dB → تسجيل تلقائي للمخالفة مع الوقت والنمرة" },
];

export default function AudioDiagram() {
  const [activeStep, setActiveStep] = useState(0);
  const [vehiclePos, setVehiclePos] = useState(35);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoRef = useRef(null);

  useEffect(() => {
    if (autoPlay) {
      autoRef.current = setInterval(() => {
        setActiveStep(s => (s + 1) % STEPS.length);
        setVehiclePos(p => (p + 2) % 100);
      }, 1800);
    } else clearInterval(autoRef.current);
    return () => clearInterval(autoRef.current);
  }, [autoPlay]);

  const tdoa_ms = ((vehiclePos / 100 * 2 - 1) * 50 / SPEED_OF_SOUND * 1000).toFixed(2);
  const position_m = ((vehiclePos / 100) * 100).toFixed(1);

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #060a12 0%, #0d1117 50%, #080d18 100%)",
      fontFamily: "'Courier New', monospace",
      color: "#e0e6f0",
      padding: "20px",
      direction: "rtl"
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{
          display: "inline-block",
          background: "linear-gradient(90deg, #00ff88, #00ccff)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontSize: 22,
          fontWeight: "bold",
          letterSpacing: 1,
          marginBottom: 4
        }}>
          🎙️ نظام كشف الإزعاج المروري
        </div>
        <div style={{ fontSize: 11, color: "#4a6080", letterSpacing: 2 }}>
          AUDIO-VISUAL VEHICLE NOISE DETECTION — TDOA SYSTEM
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>

        {/* Left: Road Top View */}
        <div style={{ flex: "0 0 260px" }}>
          <div style={{
            background: "rgba(0,255,136,0.05)",
            border: "1px solid rgba(0,255,136,0.15)",
            borderRadius: 12,
            padding: 12,
            marginBottom: 12
          }}>
            <div style={{ fontSize: 11, color: "#00ff88", marginBottom: 8, textAlign: "center", letterSpacing: 1 }}>
              ← منظر علوي للطريق — حرك الماوس ↕
            </div>
            <RoadTopView activeStep={activeStep} vehiclePos={vehiclePos} setVehiclePos={setVehiclePos} />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 10, color: "#4a6080" }}>
              <span>🟢 مايكات يسار</span>
              <span>🚗 العربية</span>
              <span>🟢 مايكات يمين</span>
            </div>
          </div>

          {/* Legend */}
          <div style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 8,
            padding: 10,
            fontSize: 10,
            color: "#6080a0"
          }}>
            <div style={{ color: "#00ff88", marginBottom: 6, fontWeight: "bold" }}>📐 توزيع المايكات</div>
            {[
              ["🟩", "مايك يمين الطريق", "10 مايك"],
              ["🟦", "مايك شمال الطريق", "10 مايك"],
              ["↔", "المسافة بين كل بير", "10 متر"],
              ["📏", "إجمالي المسار", "100 متر"],
            ].map(([icon, label, val]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span>{icon} {label}</span>
                <span style={{ color: "#00ff88" }}>{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Steps + TDOA */}
        <div style={{ flex: "1 1 280px", minWidth: 260 }}>

          {/* Steps */}
          <div style={{
            background: "rgba(0,0,0,0.3)",
            border: "1px solid rgba(0,255,136,0.1)",
            borderRadius: 12,
            padding: 12,
            marginBottom: 12
          }}>
            <div style={{ fontSize: 11, color: "#00ff88", marginBottom: 10, letterSpacing: 1 }}>
              ⚙️ خطوات عمل النظام
            </div>
            {STEPS.map((step) => (
              <div
                key={step.id}
                onClick={() => setActiveStep(step.id)}
                style={{
                  display: "flex",
                  gap: 10,
                  padding: "8px 10px",
                  marginBottom: 6,
                  borderRadius: 8,
                  cursor: "pointer",
                  background: activeStep === step.id
                    ? "linear-gradient(90deg, rgba(0,255,136,0.12), rgba(0,204,255,0.08))"
                    : "rgba(255,255,255,0.02)",
                  border: activeStep === step.id
                    ? "1px solid rgba(0,255,136,0.4)"
                    : "1px solid rgba(255,255,255,0.04)",
                  transition: "all 0.2s",
                }}
              >
                <div style={{ fontSize: 18, flexShrink: 0 }}>{step.icon}</div>
                <div>
                  <div style={{
                    fontSize: 12,
                    fontWeight: "bold",
                    color: activeStep === step.id ? "#00ff88" : "#8090a0",
                    marginBottom: 2
                  }}>{step.title}</div>
                  <div style={{ fontSize: 10, color: "#4a6080", lineHeight: 1.4 }}>{step.desc}</div>
                </div>
                <div style={{
                  marginRight: "auto",
                  fontSize: 9,
                  color: activeStep === step.id ? "#00ff88" : "#2a3a4a",
                  alignSelf: "center",
                  fontWeight: "bold"
                }}>0{step.id + 1}</div>
              </div>
            ))}

            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button
                onClick={() => setAutoPlay(p => !p)}
                style={{
                  flex: 1,
                  padding: "7px 0",
                  background: autoPlay ? "rgba(255,100,100,0.15)" : "rgba(0,255,136,0.12)",
                  border: `1px solid ${autoPlay ? "rgba(255,100,100,0.4)" : "rgba(0,255,136,0.3)"}`,
                  borderRadius: 6,
                  color: autoPlay ? "#ff6464" : "#00ff88",
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: "monospace"
                }}
              >
                {autoPlay ? "⏸ إيقاف" : "▶ تشغيل تلقائي"}
              </button>
              <button
                onClick={() => setActiveStep(s => (s + 1) % STEPS.length)}
                style={{
                  flex: 1,
                  padding: "7px 0",
                  background: "rgba(0,204,255,0.08)",
                  border: "1px solid rgba(0,204,255,0.2)",
                  borderRadius: 6,
                  color: "#00ccff",
                  fontSize: 11,
                  cursor: "pointer",
                  fontFamily: "monospace"
                }}
              >
                التالي ←
              </button>
            </div>
          </div>

          {/* TDOA Visualizer */}
          <div style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(100,150,255,0.15)",
            borderRadius: 12,
            padding: 12,
          }}>
            <div style={{ fontSize: 11, color: "#6496ff", marginBottom: 8, letterSpacing: 1 }}>
              ⏱️ مرئية TDOA — بير مايكات واحد
            </div>
            <TDOAVisualizer vehiclePos={vehiclePos} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 10 }}>
              {[
                ["الموقع على الطريق", `${position_m} m`, "#00ff88"],
                ["فرق التوقيت Δt", `${tdoa_ms} ms`, "#ffdd44"],
                ["سرعة الصوت", "343 m/s", "#00ccff"],
                ["دقة التحديد", "± 0.5 m", "#ff9644"],
              ].map(([label, val, col]) => (
                <div key={label} style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 6,
                  padding: "6px 8px",
                }}>
                  <div style={{ fontSize: 9, color: "#4a6080", marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 13, fontWeight: "bold", color: col }}>{val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Signals + Formula */}
        <div style={{ flex: "0 0 220px" }}>

          {/* Signal waveforms */}
          <div style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(0,255,136,0.1)",
            borderRadius: 12,
            padding: 12,
            marginBottom: 12
          }}>
            <div style={{ fontSize: 11, color: "#00ff88", marginBottom: 10, letterSpacing: 1 }}>
              📡 إشارات المايكات
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: "#ff6464", marginBottom: 4 }}>
                🔴 مايك أيمن — سمع أول
              </div>
              <AnimatedWave delay={0} color="#ff6464" amplitude={14} freq={2.5} />
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: "#6496ff", marginBottom: 4 }}>
                🔵 مايك أيسر — سمع تاني (مع تأخير Δt)
              </div>
              <AnimatedWave delay={8} color="#6496ff" amplitude={14} freq={2.5} />
            </div>

            <div style={{
              background: "rgba(255,220,0,0.08)",
              border: "1px solid rgba(255,220,0,0.2)",
              borderRadius: 6,
              padding: 8,
              marginTop: 8
            }}>
              <div style={{ fontSize: 10, color: "#ffdd44", marginBottom: 4 }}>
                ✨ Cross-Correlation
              </div>
              <AnimatedWave delay={0} color="#ffdd44" amplitude={18} freq={1} />
              <div style={{ fontSize: 9, color: "#806040", marginTop: 4 }}>
                GCC-PHAT algorithm — القمة = Δt
              </div>
            </div>
          </div>

          {/* Formula */}
          <div style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(100,150,255,0.15)",
            borderRadius: 12,
            padding: 12,
            marginBottom: 12
          }}>
            <div style={{ fontSize: 11, color: "#6496ff", marginBottom: 10 }}>📐 معادلات التحديد</div>
            {[
              { label: "موقع العربية", formula: "d = Δt × 343", unit: "متر" },
              { label: "مستوى الصوت", formula: "L = 20 log(P/P₀)", unit: "dB" },
              { label: "حد المخالفة", formula: "L > 85 dB", unit: "✓/✗" },
            ].map(({ label, formula, unit }) => (
              <div key={label} style={{
                background: "rgba(100,150,255,0.05)",
                borderRadius: 6,
                padding: "7px 8px",
                marginBottom: 6,
                borderRight: "3px solid rgba(100,150,255,0.3)"
              }}>
                <div style={{ fontSize: 9, color: "#4a6080", marginBottom: 3 }}>{label}</div>
                <div style={{ fontSize: 12, color: "#e0e6ff", fontWeight: "bold", direction: "ltr", textAlign: "left" }}>
                  {formula}
                </div>
                <div style={{ fontSize: 9, color: "#6496ff", textAlign: "left", direction: "ltr" }}>{unit}</div>
              </div>
            ))}
          </div>

          {/* System Status */}
          <div style={{
            background: "rgba(0,0,0,0.4)",
            border: "1px solid rgba(0,255,136,0.1)",
            borderRadius: 12,
            padding: 12
          }}>
            <div style={{ fontSize: 11, color: "#00ff88", marginBottom: 8 }}>📊 حالة النظام</div>
            {[
              { label: "المايكات", val: "20/20", color: "#00ff88", bar: 100 },
              { label: "مستوى الصوت", val: "92 dB", color: "#ff4444", bar: 92 },
              { label: "دقة التحديد", val: "97%", color: "#00ccff", bar: 97 },
              { label: "Latency", val: "12 ms", color: "#ffdd44", bar: 30 },
            ].map(({ label, val, color, bar }) => (
              <div key={label} style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginBottom: 3 }}>
                  <span style={{ color: "#6080a0" }}>{label}</span>
                  <span style={{ color, fontWeight: "bold" }}>{val}</span>
                </div>
                <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 3, height: 3 }}>
                  <div style={{
                    width: `${bar}%`, height: "100%", borderRadius: 3,
                    background: `linear-gradient(90deg, ${color}88, ${color})`,
                    boxShadow: `0 0 6px ${color}66`
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer pipeline */}
      <div style={{
        marginTop: 16,
        background: "rgba(0,0,0,0.3)",
        border: "1px solid rgba(255,255,255,0.05)",
        borderRadius: 12,
        padding: "12px 16px"
      }}>
        <div style={{ fontSize: 10, color: "#4a6080", marginBottom: 10, textAlign: "center", letterSpacing: 2 }}>
          FULL SYSTEM PIPELINE
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
          {[
            { icon: "🎙️", label: "20 مايك", color: "#00ff88" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "⚙️", label: "GCC-PHAT", color: "#00ccff" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "📍", label: "TDOA Position", color: "#ffdd44" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "🔗", label: "Fusion Engine", color: "#ff9644" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "📷", label: "YOLO + OCR", color: "#6496ff" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "⚠️", label: "مخالفة", color: "#ff4444" },
            { icon: "→", label: "", color: "#2a3a4a" },
            { icon: "🗄️", label: "Database", color: "#00ff88" },
          ].map(({ icon, label, color }, i) => (
            <div key={i} style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3
            }}>
              <span style={{ fontSize: label ? 18 : 14, color }}>{icon}</span>
              {label && <span style={{ fontSize: 9, color, whiteSpace: "nowrap" }}>{label}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
