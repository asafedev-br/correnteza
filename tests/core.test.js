import { describe, it, expect } from "vitest";
import { mulberry32, createNoise } from "../src/random.js";
import { createGrid, traceLines } from "../src/flow.js";
import { sanitize, toHash, fromHash, fileName, defaults } from "../src/params.js";

describe("aleatório", () => {
  it("repete com a mesma semente e muda com outra", () => {
    const a = mulberry32(5), b = mulberry32(5);
    expect([a(), a()]).toEqual([b(), b()]);
    expect(mulberry32(6)()).not.toBe(mulberry32(5)());
  });
  it("ruído fica em [0,1] e é contínuo", () => {
    const n = createNoise(mulberry32(1));
    for (let i = 0; i < 200; i++) {
      const v = n(i * 0.37, i * 0.11);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.abs(n(2.999999, 1) - n(3.000001, 1))).toBeLessThan(1e-4);
  });
});

describe("linhas de corrente", () => {
  it("grade encontra vizinhos entre células", () => {
    const g = createGrid(10);
    g.add(9, 9);
    expect(g.near(11, 11)).toBe(true);
    expect(g.near(30, 30)).toBe(false);
  });
  const blocked = (x, y) => Math.hypot(x - 150, y - 150) < 60;
  const options = { width: 300, height: 300, seed: 3, spacing: 10, inks: 3, blocked };
  const lines = traceLines(options);
  it("é determinístico", () => expect(traceLines(options)).toEqual(lines));
  it("respeita borda, bloqueio e tintas", () => {
    expect(lines.length).toBeGreaterThan(20);
    for (const { points, ink } of lines) {
      expect([0, 1, 2]).toContain(ink);
      for (const [x, y] of points) {
        expect(x >= 0 && x <= 300 && y >= 0 && y <= 300).toBe(true);
        expect(blocked(x, y)).toBe(false);
      }
    }
  });
  it("linhas diferentes guardam a distância", () => {
    const all = lines.flatMap((l, i) => l.points.map(([x, y]) => [x, y, i]));
    let min = Infinity;
    for (const [x, y, i] of all) for (const [u, v, j] of all) if (i !== j) min = Math.min(min, Math.hypot(x - u, y - v));
    expect(min).toBeGreaterThanOrEqual(10);
  });
  it("funciona sem área bloqueada", () => expect(traceLines({ width: 120, height: 120, seed: 2, attempts: 200 }).length).toBeGreaterThan(0));
  it("tudo bloqueado não gera linha", () => expect(traceLines({ width: 50, height: 50, seed: 1, blocked: () => true })).toEqual([]));
});

describe("estado no endereço", () => {
  it("vai e volta, com acento", () => {
    const state = { word: "SÃO JOÃO", seed: 42, palette: "noite", spacing: 12, turns: 20 };
    expect(fromHash(toHash(state))).toEqual(state);
  });
  it("limita entradas hostis", () => {
    expect(sanitize({ word: "a".repeat(99), seed: "-5", palette: "__proto__", spacing: "1e9", turns: "x" })).toEqual({ word: "A".repeat(12), seed: 0, palette: "feira", spacing: 6, turns: 14 });
    expect(sanitize()).toEqual(defaults);
    expect(fromHash("#word=").word).toBe("");
  });
  it("nomeia o arquivo sem acento", () => {
    expect(fileName({ word: "SÃO JOÃO!", seed: 9 })).toBe("correnteza-sao-joao-9.png");
    expect(fileName({ word: "", seed: 1 })).toBe("correnteza-sem-palavra-1.png");
  });
});
