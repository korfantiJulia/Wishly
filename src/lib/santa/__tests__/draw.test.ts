import { describe, expect, it } from "vitest";
import { drawAssignments } from "../draw";

/** Small deterministic random generator, so failures are reproducible. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

function expectValidDraw(
  ids: string[],
  draw: Map<string, string> | null,
  exclusions: [string, string][] = [],
) {
  expect(draw).not.toBeNull();
  const result = draw!;
  expect([...result.keys()].sort()).toEqual([...ids].sort());
  expect([...result.values()].sort()).toEqual([...ids].sort());
  for (const [giver, recipient] of result) {
    expect(recipient).not.toBe(giver);
  }
  for (const [a, b] of exclusions) {
    expect(result.get(a)).not.toBe(b);
    expect(result.get(b)).not.toBe(a);
  }
}

describe("drawAssignments", () => {
  it("gives everyone exactly one recipient, never themselves", () => {
    const ids = ["ann", "bob", "cat", "dan", "eve"];
    for (let seed = 1; seed <= 200; seed++) {
      expectValidDraw(ids, drawAssignments(ids, [], seeded(seed)));
    }
  });

  it("respects excluded pairs in both directions", () => {
    const ids = ["ann", "bob", "cat", "dan"];
    const exclusions: [string, string][] = [
      ["ann", "bob"],
      ["cat", "dan"],
    ];
    for (let seed = 1; seed <= 200; seed++) {
      expectValidDraw(
        ids,
        drawAssignments(ids, exclusions, seeded(seed)),
        exclusions,
      );
    }
  });

  it("returns null when a couple is in a group of three", () => {
    // ann and bob may only give to cat, but cat can receive only once.
    expect(
      drawAssignments(["ann", "bob", "cat"], [["ann", "bob"]], seeded(7)),
    ).toBeNull();
  });

  it("returns null when exclusions make a draw impossible", () => {
    // cat may give to nobody.
    expect(
      drawAssignments(
        ["ann", "bob", "cat"],
        [
          ["cat", "ann"],
          ["cat", "bob"],
        ],
      ),
    ).toBeNull();
  });

  it("returns null for fewer than two people", () => {
    expect(drawAssignments([])).toBeNull();
    expect(drawAssignments(["ann"])).toBeNull();
  });

  it("is random: different seeds give different draws", () => {
    const ids = ["ann", "bob", "cat", "dan", "eve", "fox"];
    const draws = new Set(
      Array.from({ length: 50 }, (_, i) =>
        JSON.stringify([...drawAssignments(ids, [], seeded(i + 1))!]),
      ),
    );
    expect(draws.size).toBeGreaterThan(10);
  });

  it("handles a large group quickly", () => {
    const ids = Array.from({ length: 100 }, (_, i) => `p${i}`);
    const exclusions = Array.from(
      { length: 50 },
      (_, i) => [`p${2 * i}`, `p${2 * i + 1}`] as [string, string],
    );
    expectValidDraw(ids, drawAssignments(ids, exclusions), exclusions);
  });
});
