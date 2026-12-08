import request from "supertest";
import { describe, expect, it } from "vitest";

// Must be set before the app is imported.
process.env.AUTH_RATE_LIMIT = "3";
const { app } = await import("./app.js");

const credentials = { email: "limit@example.com", password: "password123" };
const wrong = { ...credentials, password: "wrong-password" };

const login = (body: object) =>
  request(app).post("/api/auth/login").send(body);

describe("rate limits", () => {
  it("blocks signup after the limit", async () => {
    const signup = () =>
      request(app).post("/api/auth/signup").send(credentials);

    await signup().expect(201);
    await signup().expect(409);
    await signup().expect(409);
    await signup().expect(429);
  });

  it("blocks login after repeated failures, not successes", async () => {
    for (let i = 0; i < 5; i++) await login(credentials).expect(200);
    for (let i = 0; i < 3; i++) await login(wrong).expect(401);

    const res = await login(credentials);
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/Too many attempts/);
  });
});

describe("hardening", () => {
  it("sets security headers and hides Express", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.headers["content-security-policy"]).toBeDefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("rejects an oversized body", async () => {
    const res = await login({ email: "a".repeat(40_000) });
    expect(res.status).toBe(413);
  });
});
