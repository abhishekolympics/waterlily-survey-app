import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./app.js";

const PASSWORD = "password123";

const answers = {
  full_name: "Pat Doe",
  date_of_birth: "1950-02-28",
  marital_status: "Widowed",
  living_arrangement: "I live alone",
  health_conditions: ["Diabetes"],
  daily_activities_help: 2,
  household_income: 42000,
  ltc_insurance: "Not sure",
};

/** Signs up a new user. The returned agent keeps the session cookie. */
async function signup(email: string) {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/signup")
    .send({ email, password: PASSWORD })
    .expect(201);
  return agent;
}

describe("signup", () => {
  it("creates the user and starts a session", async () => {
    const agent = request.agent(app);
    const res = await agent
      .post("/api/auth/signup")
      .send({ email: " New@Example.com ", password: PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      email: "new@example.com",
    });
    expect(res.headers["set-cookie"][0]).toMatch(/^session=.+HttpOnly/);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user).toEqual(res.body.user);
  });

  it("rejects an email that is already registered", async () => {
    await signup("taken@example.com");
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "TAKEN@example.com", password: PASSWORD });

    expect(res.status).toBe(409);
  });

  it("rejects a short password", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "short@example.com", password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Password must be at least 8 characters");
  });
});

describe("login", () => {
  it("accepts the right password", async () => {
    await signup("login@example.com");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@example.com", password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"]).toBeDefined();
  });

  it.each([
    ["a wrong password", "wrong@example.com", "password124"],
    ["a short wrong password", "wrong@example.com", "x"],
    ["an unknown email", "nobody@example.com", PASSWORD],
  ])("gives the same 401 for %s", async (_case, email, password) => {
    // Repeat runs of this signup get a 409, which is fine.
    await request(app)
      .post("/api/auth/signup")
      .send({ email: "wrong@example.com", password: PASSWORD });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid email or password" });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});

describe("logout", () => {
  it("ends the session, even if the old cookie is sent again", async () => {
    const agent = request.agent(app);
    const res = await agent
      .post("/api/auth/signup")
      .send({ email: "logout@example.com", password: PASSWORD });
    const cookie = res.headers["set-cookie"][0].split(";")[0];

    await request(app).get("/api/auth/me").set("Cookie", cookie).expect(200);
    await agent.post("/api/auth/logout").expect(204);

    await agent.get("/api/auth/me").expect(401);
    // Replaying the token proves the server dropped it, not just the browser.
    await request(app).get("/api/auth/me").set("Cookie", cookie).expect(401);
  });
});

describe("without login", () => {
  it.each([
    ["get", "/api/auth/me"],
    ["get", "/api/surveys/care-intake"],
    ["post", "/api/surveys/care-intake/submissions"],
    ["get", "/api/submissions"],
    ["get", "/api/submissions/1"],
  ] as const)("%s %s returns 401", async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
  });

  it("rejects a made-up session cookie", async () => {
    await request(app)
      .get("/api/submissions")
      .set("Cookie", "session=made-up")
      .expect(401);
  });
});

describe("submission ownership", () => {
  it("returns 404 for another user's submission", async () => {
    const owner = await signup("owner@example.com");
    const other = await signup("other@example.com");

    const created = await owner
      .post("/api/surveys/care-intake/submissions")
      .send({ answers })
      .expect(201);
    const url = `/api/submissions/${created.body.id}`;

    await owner.get(url).expect(200);

    const denied = await other.get(url);
    const missing = await other.get("/api/submissions/999999");
    expect(denied.status).toBe(404);
    expect(denied.body).toEqual(missing.body);

    const list = await other.get("/api/submissions").expect(200);
    expect(list.body.submissions).toEqual([]);
  });
});
