import { describe, it, expect } from "vitest";
import { encodeBase62 } from "./base62.js";
import { generateId } from "./snowflake.js";

describe("base62", () => {
  it("encodes known values", () => {
    expect(encodeBase62(0)).toBe("0");
    expect(encodeBase62(61)).toBe("z");
    expect(encodeBase62(62)).toBe("10");
  });
});

describe("snowflake", () => {
  it("generates unique, strictly increasing ids", () => {
    const ids = Array.from({ length: 50_000 }, () => generateId());
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id, index) => index === 0 || id > ids[index - 1])).toBe(
      true
    );
  });
});
