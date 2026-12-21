/** Linhas de corrente que não se cruzam nem entram nas áreas bloqueadas. */
import { mulberry32, createNoise } from "./random.js";

/** Grade de ocupação para consultar "há ponto a menos de d daqui?" sem comparar tudo. */
export function createGrid(distance) {
  const cells = new Map();
  const key = (cx, cy) => cx * 100003 + cy;
  return {
    add(x, y) {
      const k = key(Math.floor(x / distance), Math.floor(y / distance));
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(x, y);
    },
    near(x, y) {
      const cx = Math.floor(x / distance), cy = Math.floor(y / distance);
      for (let i = cx - 1; i <= cx + 1; i++) {
        for (let j = cy - 1; j <= cy + 1; j++) {
          const cell = cells.get(key(i, j));
          if (!cell) continue;
          for (let p = 0; p < cell.length; p += 2) {
            if (Math.hypot(cell[p] - x, cell[p + 1] - y) < distance) return true;
          }
        }
      }
      return false;
    },
  };
}

/**
 * Devolve [{ points: [[x,y],...], ink }]. blocked(x, y) marca onde a tinta não entra.
 */
export function traceLines({ width, height, seed, spacing = 9, scale = 260, turns = 1.4, step = 3, inks = 2, attempts = 6000, maxSteps = 220, blocked = () => false }) {
  const random = mulberry32(seed);
  const noise = createNoise(random);
  const grid = createGrid(spacing);
  const outside = (x, y) => x < 0 || y < 0 || x > width || y > height || blocked(x, y);
  const angle = (x, y) => noise(x / scale, y / scale) * Math.PI * 2 * turns;
  const lines = [];

  for (let a = 0; a < attempts; a++) {
    const sx = random() * width, sy = random() * height;
    if (outside(sx, sy) || grid.near(sx, sy)) continue;
    const walk = (direction) => {
      const out = [];
      // pontos muito recentes da própria linha, para detectar voltas em círculo
      const own = createGrid(step * 0.8);
      let x = sx, y = sy;
      for (let i = 0; i < maxSteps; i++) {
        const t = angle(x, y);
        x += Math.cos(t) * step * direction;
        y += Math.sin(t) * step * direction;
        if (outside(x, y) || grid.near(x, y) || own.near(x, y)) break;
        own.add(x, y);
        out.push([x, y]);
      }
      return out;
    };
    const points = [...walk(-1).reverse(), [sx, sy], ...walk(1)];
    if (points.length < 6) continue;
    for (const [x, y] of points) grid.add(x, y);
    // a cor vem de um segundo ruído, para as tintas formarem manchas
    const ink = Math.min(inks - 1, Math.floor(noise(sx / (scale * 1.7) + 31, sy / (scale * 1.7) + 17) * inks));
    lines.push({ points, ink });
  }
  return lines;
}
