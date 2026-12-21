/** Estado do pôster guardado no endereço. Tudo que vem de fora é limitado. */
export const palettes = {
  feira: { label: "Rosa e azul", paper: "#f4f5f0", type: "#1b2f8f", inks: ["#ff48a0", "#1d4ed1"] },
  mar: { label: "Mar e sol", paper: "#f6f3e8", type: "#27346b", inks: ["#00838a", "#f2a900", "#27346b"] },
  mata: { label: "Mata", paper: "#f1f4ea", type: "#0b3d27", inks: ["#0f7a45", "#e4572e"] },
  noite: { label: "Noite", paper: "#141833", type: "#f7f5ff", inks: ["#ff6fae", "#5ad1ff", "#ffe14d"] },
};

export const defaults = { word: "MARÉ", seed: 7, palette: "feira", spacing: 9, turns: 14 };
const limit = (value, min, max, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function sanitize(input = {}) {
  return {
    word: typeof input.word === "string" ? Array.from(input.word).slice(0, 12).join("").toLocaleUpperCase("pt-BR") : defaults.word,
    seed: limit(input.seed, 0, 999999, defaults.seed),
    palette: Object.hasOwn(palettes, input.palette) ? input.palette : defaults.palette,
    spacing: limit(input.spacing, 6, 22, defaults.spacing),
    turns: limit(input.turns, 4, 30, defaults.turns),
  };
}

export function toHash(state) {
  return `#${new URLSearchParams(sanitize(state))}`;
}

export function fromHash(hash) {
  return sanitize(Object.fromEntries(new URLSearchParams(hash.replace(/^#/, ""))));
}

export function fileName({ word, seed }) {
  const slug = word.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `correnteza-${slug || "sem-palavra"}-${seed}.png`;
}
