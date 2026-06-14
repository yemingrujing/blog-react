import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password.server";

describe("password", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("hello123");
    expect(hash).not.toBe("hello123");
    expect(hash.startsWith("$2")).toBe(true); // bcrypt 标记

    const ok = await verifyPassword("hello123", hash);
    expect(ok).toBe(true);
  });

  it("rejects wrong password", async () => {
    const hash = await hashPassword("hello123");
    const ok = await verifyPassword("hello456", hash);
    expect(ok).toBe(false);
  });

  it("produces different hashes for the same input (salt)", async () => {
    const h1 = await hashPassword("same");
    const h2 = await hashPassword("same");
    expect(h1).not.toBe(h2);
  });

  it("verifyPassword returns false on malformed hash", async () => {
    const ok = await verifyPassword("anything", "not-a-bcrypt-hash");
    expect(ok).toBe(false);
  });
});