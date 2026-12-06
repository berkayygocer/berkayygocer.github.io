// =================================================================
// Live inverse kinematics demo for the hero section.
// The same math as the Python project, side view (2-link planar arm):
//   theta3 from the law of cosines, theta2 from atan2.
// =================================================================

const canvas = document.getElementById("arm-canvas");
const ctx = canvas.getContext("2d");
const readout = document.getElementById("arm-readout");

// Link lengths in "units" (scaled to the canvas size later)
const L1 = 0.55;  // base height
const L2 = 1.0;   // upper arm
const L3 = 0.8;   // forearm

let mouse = null;          // last mouse position in arm coordinates
let t = 0;                 // time for the automatic figure-8
const trail = [];          // recent end-effector positions

// --- Canvas size (sharp on high-DPI screens) ----------------------
function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

// Pixels per unit and the position of the base on the canvas
function frame() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const scale = Math.min(w / 3.4, h / 2.5);
  return { scale, baseX: w * 0.32, baseY: h * 0.9 };
}

// Convert between canvas pixels and arm coordinates (y points up)
function toArm(px, py) {
  const { scale, baseX, baseY } = frame();
  return { x: (px - baseX) / scale, y: (baseY - py) / scale };
}

function toPx(x, y) {
  const { scale, baseX, baseY } = frame();
  return { x: baseX + x * scale, y: baseY - y * scale };
}

// --- Inverse kinematics (elbow-up) --------------------------------
function inverseKinematics(x, y) {
  const s = y - L1;                          // height relative to the shoulder
  let dist = Math.hypot(x, s);
  const maxReach = L2 + L3 - 1e-6;
  const minReach = Math.abs(L2 - L3) + 1e-6;

  // Clamp unreachable targets to the closest reachable point
  let reachable = true;
  if (dist > maxReach || dist < minReach) {
    reachable = false;
    const k = Math.min(Math.max(dist, minReach), maxReach) / (dist || 1);
    x *= k;
    y = L1 + s * k;
    dist = Math.hypot(x, y - L1);
  }

  const D = (x * x + (y - L1) ** 2 - L2 * L2 - L3 * L3) / (2 * L2 * L3);
  const theta3 = Math.atan2(-Math.sqrt(Math.max(0, 1 - D * D)), D);
  const theta2 = Math.atan2(y - L1, x) -
                 Math.atan2(L3 * Math.sin(theta3), L2 + L3 * Math.cos(theta3));
  return { theta2, theta3, reachable, target: { x, y } };
}

// --- Forward kinematics: joint positions for drawing ---------------
function jointPositions(theta2, theta3) {
  const shoulder = { x: 0, y: L1 };
  const elbow = {
    x: L2 * Math.cos(theta2),
    y: L1 + L2 * Math.sin(theta2),
  };
  const tip = {
    x: elbow.x + L3 * Math.cos(theta2 + theta3),
    y: elbow.y + L3 * Math.sin(theta2 + theta3),
  };
  return { shoulder, elbow, tip };
}

// --- Drawing helpers ----------------------------------------------
function line(a, b, color, width) {
  const A = toPx(a.x, a.y);
  const B = toPx(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  ctx.lineTo(B.x, B.y);
  ctx.stroke();
}

function joint(p, radius) {
  const P = toPx(p.x, p.y);
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(P.x, P.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0d1528";
  ctx.beginPath();
  ctx.arc(P.x, P.y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

// --- Main loop ----------------------------------------------------
function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // Target: the mouse, or an automatic figure-8 when the mouse is away
  t += 0.012;
  const goal = mouse ?? {
    x: 1.15 + 0.45 * Math.sin(t),
    y: 1.1 + 0.35 * Math.sin(2 * t),
  };

  const { theta2, theta3, reachable, target } = inverseKinematics(goal.x, goal.y);
  const { shoulder, elbow, tip } = jointPositions(theta2, theta3);

  // Fading trail of the end-effector
  trail.push(tip);
  if (trail.length > 70) trail.shift();
  for (let i = 1; i < trail.length; i++) {
    ctx.globalAlpha = i / trail.length;
    line(trail[i - 1], trail[i], "#f97316", 2);
  }
  ctx.globalAlpha = 1;

  // Floor and base
  const floor = toPx(0, 0);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floor.y);
  ctx.lineTo(w, floor.y);
  ctx.stroke();
  const { scale } = frame();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(floor.x - 0.32 * scale, floor.y - 0.12 * scale, 0.64 * scale, 0.12 * scale);

  // Links
  line({ x: 0, y: 0 }, shoulder, "#64748b", 16);
  line(shoulder, elbow, "#a78bfa", 13);
  line(elbow, tip, "#2dd4bf", 11);

  // Joints and end-effector
  joint(shoulder, 9);
  joint(elbow, 8);
  const T = toPx(tip.x, tip.y);
  ctx.fillStyle = reachable ? "#f97316" : "#ef4444";
  ctx.beginPath();
  ctx.arc(T.x, T.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // Target crosshair (only when following the mouse)
  if (mouse) {
    const M = toPx(mouse.x, mouse.y);
    ctx.strokeStyle = reachable ? "rgba(56,189,248,0.8)" : "rgba(239,68,68,0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(M.x, M.y, 10, 0, Math.PI * 2);
    ctx.moveTo(M.x - 16, M.y); ctx.lineTo(M.x + 16, M.y);
    ctx.moveTo(M.x, M.y - 16); ctx.lineTo(M.x, M.y + 16);
    ctx.stroke();
  }

  // Live joint angles
  const deg = (r) => {
    const v = Math.round(r * 180 / Math.PI);
    return String(v === 0 ? 0 : v).padStart(4, " ");  // avoid "-0"
  };
  readout.textContent =
    `θ2 = ${deg(theta2)}°   θ3 = ${deg(theta3)}°   ` +
    (mouse ? (reachable ? "tracking target" : "target out of reach") : "auto: figure-8 — move your mouse here");

  requestAnimationFrame(draw);
}

// --- Mouse / touch input -------------------------------------------
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse = toArm(e.clientX - rect.left, e.clientY - rect.top);
});
canvas.addEventListener("pointerleave", () => { mouse = null; });

window.addEventListener("resize", resize);
resize();
draw();

// =================================================================
// Project filters: show only the cards whose data-category matches
// =================================================================
const filterButtons = document.querySelectorAll(".filter");
const projects = document.querySelectorAll(".project, .card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;

    filterButtons.forEach((b) => b.classList.toggle("active", b === button));
    projects.forEach((card) => {
      const categories = (card.dataset.category || "").split(" ");
      const show = selected === "all" || categories.includes(selected);
      card.classList.toggle("is-hidden", !show);
    });
  });
});
