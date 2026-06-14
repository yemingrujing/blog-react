import { describe, expect, it } from "vitest";
import {
  CommentSchema,
  LoginSchema,
  PasswordChangeSchema,
  ProfileSchema,
  RegisterSchema,
} from "./validation";

describe("RegisterSchema", () => {
  it("accepts valid input", () => {
    const r = RegisterSchema.safeParse({
      email: "a@b.com",
      username: "alice_1",
      displayName: "Alice",
      password: "secret123",
    });
    expect(r.success).toBe(true);
  });

  it("rejects bad email", () => {
    const r = RegisterSchema.safeParse({
      email: "not-email",
      username: "alice",
      displayName: "Alice",
      password: "secret123",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path[0]).toBe("email");
    }
  });

  it("rejects short username", () => {
    const r = RegisterSchema.safeParse({
      email: "a@b.com",
      username: "ab",
      displayName: "Alice",
      password: "secret123",
    });
    expect(r.success).toBe(false);
  });

  it("rejects short password", () => {
    const r = RegisterSchema.safeParse({
      email: "a@b.com",
      username: "alice",
      displayName: "Alice",
      password: "short",
    });
    expect(r.success).toBe(false);
  });

  it("rejects invalid username chars", () => {
    const r = RegisterSchema.safeParse({
      email: "a@b.com",
      username: "alice with spaces",
      displayName: "Alice",
      password: "secret123",
    });
    expect(r.success).toBe(false);
  });
});

describe("LoginSchema", () => {
  it("requires both fields", () => {
    expect(
      LoginSchema.safeParse({ emailOrUsername: "", password: "" }).success
    ).toBe(false);
  });

  it("accepts non-empty", () => {
    expect(
      LoginSchema.safeParse({
        emailOrUsername: "alice",
        password: "x",
      }).success
    ).toBe(true);
  });
});

describe("CommentSchema", () => {
  it("rejects too short", () => {
    expect(CommentSchema.safeParse({ content: "a" }).success).toBe(false);
  });

  it("rejects too long", () => {
    expect(
      CommentSchema.safeParse({ content: "x".repeat(1001) }).success
    ).toBe(false);
  });

  it("accepts reasonable content", () => {
    expect(
      CommentSchema.safeParse({ content: "不错的文章" }).success
    ).toBe(true);
  });
});

describe("ProfileSchema", () => {
  it("accepts empty bio", () => {
    expect(
      ProfileSchema.safeParse({ displayName: "Alice", bio: "" }).success
    ).toBe(true);
  });
});

describe("PasswordChangeSchema", () => {
  it("rejects mismatched new passwords", () => {
    const r = PasswordChangeSchema.safeParse({
      currentPassword: "old12345",
      newPassword: "new12345",
      confirmPassword: "different",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path[0]).toBe("confirmPassword");
    }
  });

  it("rejects too-short new password", () => {
    const r = PasswordChangeSchema.safeParse({
      currentPassword: "old12345",
      newPassword: "short",
      confirmPassword: "short",
    });
    expect(r.success).toBe(false);
  });

  it("accepts matching valid passwords", () => {
    const r = PasswordChangeSchema.safeParse({
      currentPassword: "old12345",
      newPassword: "newsecret123",
      confirmPassword: "newsecret123",
    });
    expect(r.success).toBe(true);
  });
});