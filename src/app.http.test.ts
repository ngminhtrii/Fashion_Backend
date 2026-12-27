import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "./app";

describe("HTTP API (supertest)", () => {
  it("GET /health returns running status", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/running/i);
    expect(typeof res.body.timestamp).toBe("string");
  });

  it("GET unknown API path returns 404", async () => {
    const res = await request(app).get("/api/v1/__route-not-defined__");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/login rejects empty body with 400", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it("POST /api/v1/auth/login rejects invalid email format with 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "not-an-email", password: "secret" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/register rejects weak payload with 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: "A", email: "bad", password: "123" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/v1/auth/me returns 401 without token", async () => {
    const res = await request(app).get("/api/v1/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/login rejects unknown user when DB is available", async () => {
    if (process.env.RUN_DB_INTEGRATION_TESTS !== "true") {
      return;
    }

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "ci-unknown-user@fashionstore.test",
        password: "WrongPassword1!",
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});