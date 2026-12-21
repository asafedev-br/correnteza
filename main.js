/** Interface: desenha o pôster, lê os controles e guarda o estado no endereço. */
import { traceLines } from "./src/flow.js";
import { palettes, sanitize, toHash, fromHash, fileName } from "./src/params.js";

const $ = (s) => document.querySelector(s);
const canvas = $("#poster"), ctx = canvas.getContext("2d"), form = $("#form");
const { width: W, height: H } = canvas;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FONT = '900 100px "Big Shoulders Display"';
let state = fromHash(location.hash);
let frame = 0;

/**
 * Mede a palavra, devolve o teste "a tinta das linhas pode entrar aqui?" e a
 * função que carimba as letras. O respiro em volta é o que dá leitura.
 */
function layoutWord(word, gap) {
  const off = new OffscreenCanvas(W, H);
  const c = off.getContext("2d", { willReadFrequently: true });
  const chunks = word.split(/\s+/).filter(Boolean);
  if (!chunks.length) return { blocked: () => false, stamp: () => {} };
  const rows = chunks.map((text) => {
    c.font = FONT;
    const size = Math.min((100 * W * 0.86) / c.measureText(text).width, (H * 0.72) / chunks.length);
    return { text, size };
  });
  // as maiúsculas desta fonte ocupam cerca de 0,8 do corpo
  const total = rows.reduce((sum, r) => sum + r.size * 0.92, 0);
  let y = (H - total) / 2;
  for (const row of rows) {
    y += row.size * 0.92;
    row.y = y - row.size * 0.06;
  }
  const each = (target, paint) => {
    target.textAlign = "center";
    target.textBaseline = "alphabetic";
    target.lineJoin = "round";
    for (const { text, size, y: baseline } of rows) {
      target.font = FONT.replace("100px", `${size}px`);
      paint(text, W / 2, baseline);
    }
  };
  c.lineWidth = gap;
  each(c, (text, x, yy) => {
    c.strokeText(text, x, yy);
    c.fillText(text, x, yy);
  });
  const { data } = c.getImageData(0, 0, W, H);
  return {
    blocked: (x, yy) => data[(Math.min(H - 1, yy | 0) * W + Math.min(W - 1, x | 0)) * 4 + 3] > 40,
    stamp: (color) => {
      ctx.fillStyle = color;
      each(ctx, (text, x, yy) => ctx.fillText(text, x, yy));
    },
  };
}

function render(animate) {
  cancelAnimationFrame(frame);
  const { paper, inks, type } = palettes[state.palette];
  const word = layoutWord(state.word, 56);
  const lines = traceLines({
    width: W, height: H, seed: state.seed, spacing: state.spacing * 1.6, scale: 420, turns: state.turns / 10,
    step: 4, inks: inks.length, attempts: 14000, maxSteps: 260, blocked: word.blocked,
  });
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  word.stamp(type);
  // tinta sobre tinta: multiplica no papel claro, clareia no escuro
  ctx.globalCompositeOperation = state.palette === "noite" ? "screen" : "multiply";
  ctx.lineCap = "round";
  ctx.lineWidth = state.spacing * 0.95;
  const draw = (line, from, to) => {
    ctx.strokeStyle = inks[line.ink];
    ctx.beginPath();
    ctx.moveTo(...line.points[from]);
    for (let i = from + 1; i <= to; i++) ctx.lineTo(...line.points[i]);
    ctx.stroke();
  };
  canvas.setAttribute("aria-label", state.word ? `Pôster com a palavra ${state.word} cercada por linhas de tinta` : "Pôster de linhas de tinta");
  if (!animate || still) return lines.forEach((l) => draw(l, 0, l.points.length - 1));

  // as linhas "correm": cada uma começa num momento e cresce em cerca de 1,6 s
  const start = performance.now();
  const drawn = lines.map(() => 0);
  const tick = (now) => {
    const t = (now - start) / 1600;
    let pending = false;
    lines.forEach((line, i) => {
      const last = line.points.length - 1;
      const to = Math.floor(Math.min(1, Math.max(0, t * 1.6 - (i / lines.length) * 0.6)) * last);
      if (to > drawn[i]) {
        draw(line, drawn[i], to);
        drawn[i] = to;
      }
      if (drawn[i] < last) pending = true;
    });
    if (pending) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

function syncForm() {
  for (const name of ["word", "spacing", "turns", "seed"]) {
    if (form.elements[name] !== document.activeElement) form.elements[name].value = state[name];
  }
  form.elements.palette.value = state.palette;
}

function apply(next, animate = true) {
  state = sanitize({ ...state, ...next });
  $("#status").textContent = "";
  history.replaceState(null, "", toHash(state));
  syncForm();
  render(animate);
}

for (const [key, { label, paper, inks }] of Object.entries(palettes)) {
  const wrap = document.createElement("label");
  const radio = Object.assign(document.createElement("input"), { type: "radio", name: "palette", value: key });
  const stops = [paper, ...inks].map((c, i, all) => `${c} ${(i / all.length) * 100}% ${((i + 1) / all.length) * 100}%`);
  radio.style.background = `conic-gradient(${stops.join(", ")})`;
  wrap.append(radio, label);
  $("#palettes").append(wrap);
}

let wait = 0;
form.addEventListener("input", (event) => {
  clearTimeout(wait);
  const { name, value } = event.target;
  wait = setTimeout(() => apply({ [name]: value }), name === "palette" ? 0 : 220);
});
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("focusout", () => setTimeout(syncForm, 300));
addEventListener("hashchange", () => apply(fromHash(location.hash)));

$("#new").addEventListener("click", () => apply({ seed: Math.floor(Math.random() * 1e6) }));
$("#save").addEventListener("click", () => {
  render(false);
  canvas.toBlob((blob) => {
    if (!blob) return ($("#status").textContent = "Não foi possível gerar a imagem.");
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: fileName(state) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("#status").textContent = `${fileName(state)}, 1200 × 1600.`;
  }, "image/png");
});
$("#share").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(location.origin + location.pathname + toHash(state));
    $("#status").textContent = "Link copiado.";
  } catch {
    $("#status").textContent = "Copie o endereço da barra do navegador.";
  }
});

syncForm();
document.fonts.load(FONT, state.word || "A").finally(() => render(true));
