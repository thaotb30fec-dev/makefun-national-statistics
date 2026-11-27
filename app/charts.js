// Canvas charts drawn in code — no libraries, no network.
const COLORS = ["#2563eb", "#0ea5e9", "#f59e0b", "#16a34a", "#dc2626", "#7c3aed", "#0891b2", "#db2777"];

function setup(canvas, heightCss) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || canvas.parentElement.clientWidth || 600;
  const h = heightCss;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = "12px -apple-system, 'Segoe UI', Roboto, sans-serif";
  return { ctx, w, h };
}

// Horizontal bars: items = [{label, value, display}]
export function barChart(canvas, items, opts = {}) {
  const rowH = 30;
  const { ctx, w } = setup(canvas, items.length * rowH + 8);
  const max = Math.max(...items.map((i) => i.value), 1);
  const labelW = opts.labelWidth || 130;
  const valW = opts.valueWidth || 86;
  const barX = labelW + 8;
  const barW = w - barX - valW - 8;
  ctx.textBaseline = "middle";
  items.forEach((it, i) => {
    const y = 8 + i * rowH + rowH / 2;
    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "right";
    ctx.fillText(it.label, labelW, y);
    ctx.fillStyle = "#e2e8f0";
    roundRect(ctx, barX, y - 8, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = COLORS[i % COLORS.length];
    roundRect(ctx, barX, y - 8, Math.max(2, (barW * it.value) / max), 16, 8);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "left";
    ctx.font = "bold 12px -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(it.display, barX + barW + 8, y);
    ctx.font = "12px -apple-system, 'Segoe UI', Roboto, sans-serif";
  });
}

// Line chart: series = [[year, value], ...]; valueFmt formats y labels.
export function lineChart(canvas, series, opts = {}) {
  const { ctx, w, h } = setup(canvas, opts.height || 240);
  const padL = 58, padR = 14, padT = 12, padB = 26;
  const xs = series.map((p) => p[0]);
  const ys = series.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const yPad = (y1 - y0) * 0.12 || 1;
  const lo = y0 - yPad, hi = y1 + yPad;
  const X = (x) => padL + ((x - x0) / (x1 - x0 || 1)) * (w - padL - padR);
  const Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);
  const fmt = opts.valueFmt || ((v) => String(Math.round(v)));
  // gridlines + y labels (4 ticks)
  ctx.strokeStyle = "#e2e8f0";
  ctx.fillStyle = "#64748b";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let t = 0; t <= 3; t++) {
    const v = lo + ((hi - lo) * t) / 3;
    const y = Y(v);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillText(fmt(v), padL - 8, y);
  }
  // x labels (every other year)
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  xs.forEach((x, i) => {
    if (i % 2 === 0) ctx.fillText(String(x), X(x), h - padB + 6);
  });
  // line + area
  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, "rgba(37,99,235,.25)");
  grad.addColorStop(1, "rgba(37,99,235,0)");
  ctx.beginPath();
  series.forEach((p, i) => { i === 0 ? ctx.moveTo(X(p[0]), Y(p[1])) : ctx.lineTo(X(p[0]), Y(p[1])); });
  ctx.lineTo(X(series[series.length - 1][0]), h - padB);
  ctx.lineTo(X(series[0][0]), h - padB);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.beginPath();
  series.forEach((p, i) => { i === 0 ? ctx.moveTo(X(p[0]), Y(p[1])) : ctx.lineTo(X(p[0]), Y(p[1])); });
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#2563eb";
  series.forEach((p) => {
    ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 3, 0, Math.PI * 2); ctx.fill();
  });
}

// Donut: items = [{label, value, display}]; legend drawn beside via HTML.
export function donutChart(canvas, items) {
  const size = 200;
  const { ctx, w } = setup(canvas, size);
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  const cx = w / 2, cy = size / 2, r = 78, inner = 48;
  let a = -Math.PI / 2;
  items.forEach((it, i) => {
    const sweep = (it.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a, a + sweep);
    ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fill();
    a += sweep;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#1e293b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 15px -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("Top 5 share", cx, cy - 8);
  ctx.font = "12px -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillStyle = "#64748b";
  ctx.fillText("of combined GDP", cx, cy + 10);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { COLORS };
