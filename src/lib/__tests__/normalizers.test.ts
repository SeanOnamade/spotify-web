import { describe, it, expect } from "vitest";
import {
  normalizeTempo,
  normalizeKey,
  normalizeLoudness,
  normalizePopularity,
  getDecade,
  getDecadeNormalized,
  keyDistance,
  genreSimilarity,
} from "../normalizers";

describe("normalizeTempo", () => {
  it("normalizes 0 BPM to 0", () => {
    expect(normalizeTempo(0)).toBe(0);
  });

  it("normalizes 220 BPM to 1", () => {
    expect(normalizeTempo(220)).toBe(1);
  });

  it("normalizes 120 BPM to ~0.545", () => {
    expect(normalizeTempo(120)).toBeCloseTo(120 / 220, 3);
  });

  it("clamps values above 220", () => {
    expect(normalizeTempo(300)).toBe(1);
  });
});

describe("normalizeKey", () => {
  it("normalizes key 0 to 0", () => {
    expect(normalizeKey(0)).toBe(0);
  });

  it("normalizes key 11 to 1", () => {
    expect(normalizeKey(11)).toBe(1);
  });
});

describe("normalizeLoudness", () => {
  it("normalizes -60 dB to 0", () => {
    expect(normalizeLoudness(-60)).toBe(0);
  });

  it("normalizes 0 dB to 1", () => {
    expect(normalizeLoudness(0)).toBe(1);
  });

  it("normalizes -30 dB to 0.5", () => {
    expect(normalizeLoudness(-30)).toBe(0.5);
  });
});

describe("normalizePopularity", () => {
  it("normalizes 0 to 0", () => {
    expect(normalizePopularity(0)).toBe(0);
  });

  it("normalizes 100 to 1", () => {
    expect(normalizePopularity(100)).toBe(1);
  });

  it("normalizes 50 to 0.5", () => {
    expect(normalizePopularity(50)).toBe(0.5);
  });
});

describe("getDecade", () => {
  it("returns 2020 for 2023-01-01", () => {
    expect(getDecade("2023-01-01")).toBe(2020);
  });

  it("returns 1990 for 1995-06-15", () => {
    expect(getDecade("1995-06-15")).toBe(1990);
  });

  it("returns 2000 for 2000-01-01", () => {
    expect(getDecade("2000-01-01")).toBe(2000);
  });
});

describe("getDecadeNormalized", () => {
  it("returns 0 for 1950s", () => {
    expect(getDecadeNormalized("1955-01-01")).toBe(0);
  });

  it("returns 1 for 2030s", () => {
    expect(getDecadeNormalized("2035-01-01")).toBe(1);
  });
});

describe("keyDistance", () => {
  it("returns 0 for same key", () => {
    expect(keyDistance(0, 0)).toBe(0);
    expect(keyDistance(5, 5)).toBe(0);
  });

  it("returns max distance (1) for unknown key (-1)", () => {
    expect(keyDistance(-1, 5)).toBe(1);
    expect(keyDistance(5, -1)).toBe(1);
  });

  it("returns non-zero for different keys", () => {
    expect(keyDistance(0, 7)).toBeGreaterThan(0);
  });

  it("C and G are adjacent on circle of fifths (distance 1/6)", () => {
    expect(keyDistance(0, 7)).toBeCloseTo(1 / 6, 3);
  });

  it("is symmetric", () => {
    expect(keyDistance(0, 5)).toBe(keyDistance(5, 0));
    expect(keyDistance(3, 9)).toBe(keyDistance(9, 3));
  });

  it("max distance is 1 (diameter of circle = 6 steps / 6)", () => {
    expect(keyDistance(0, 6)).toBe(1);
  });
});

describe("genreSimilarity", () => {
  it("returns 1 when both empty", () => {
    expect(genreSimilarity([], [])).toBe(1);
  });

  it("returns 0 when one is empty", () => {
    expect(genreSimilarity(["rock"], [])).toBe(0);
    expect(genreSimilarity([], ["rock"])).toBe(0);
  });

  it("returns 1 for identical genre lists", () => {
    expect(genreSimilarity(["rock", "pop"], ["rock", "pop"])).toBe(1);
  });

  it("returns 0 for completely different genres", () => {
    expect(genreSimilarity(["rock"], ["jazz"])).toBe(0);
  });

  it("returns correct Jaccard score for partial overlap", () => {
    // intersection = 1 (rock), union = 3 (rock, pop, jazz)
    expect(genreSimilarity(["rock", "pop"], ["rock", "jazz"])).toBeCloseTo(
      1 / 3,
      3
    );
  });

  it("is case insensitive", () => {
    expect(genreSimilarity(["Rock"], ["rock"])).toBe(1);
  });
});
