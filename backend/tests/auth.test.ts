import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  api,
  closeDatabase,
  prepareDatabase,
  registerUser,
  resetData,
} from "./helpers.js";

describe("authentication", () => {
  before(prepareDatabase);
  beforeEach(resetData);
  after(closeDatabase);

  it("GET /api/health reports the API and the database are up", async () => {
    const res = await api().get("/api/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: "ok", database: "up" });
  });

  describe("POST /api/auth/register", () => {
    it("creates the account and returns a token, never the password hash", async () => {
      const res = await registerUser();
      assert.equal(res.status, 201);
      assert.equal(res.user.username, "ana");
      assert.equal(res.user.displayName, "ana");
      assert.ok(res.token);
      assert.equal("passwordHash" in res.user, false);
      assert.equal("password_hash" in res.user, false);
    });

    it("rejects a second account with the same email (case-insensitive) with 409", async () => {
      await registerUser();
      const res = await registerUser({
        username: "ana2",
        email: "ANA@example.com",
      });
      assert.equal(res.status, 409);
      assert.equal(res.error.code, "CONFLICT");
      assert.equal(res.error.details.field, "email");
    });

    it("rejects a duplicate username with 409", async () => {
      await registerUser();
      const res = await registerUser({
        username: "Ana",
        email: "other@example.com",
      });
      assert.equal(res.status, 409);
      assert.equal(res.error.details.field, "username");
    });

    it("rejects invalid data with 400 and a list of field errors", async () => {
      const res = await api()
        .post("/api/auth/register")
        .send({ username: "a!", email: "nope", password: "short" });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, "VALIDATION_ERROR");
      const fields = res.body.error.details
        .map((d: { field: string }) => d.field)
        .sort();
      assert.deepEqual(fields, ["email", "password", "username"]);
    });

    it("rejects a body that is not valid JSON with 400", async () => {
      const res = await api()
        .post("/api/auth/register")
        .set("Content-Type", "application/json")
        .send("{oops");
      assert.equal(res.status, 400);
    });
  });

  describe("POST /api/auth/login", () => {
    it("logs in with the right credentials", async () => {
      const { credentials } = await registerUser();
      const res = await api()
        .post("/api/auth/login")
        .send({ email: credentials.email, password: credentials.password });
      assert.equal(res.status, 200);
      assert.ok(res.body.token);
      assert.equal(res.body.user.email, "ana@example.com");
    });

    it("answers the same 401 for a wrong password and an unknown email", async () => {
      const { credentials } = await registerUser();
      const wrongPassword = await api()
        .post("/api/auth/login")
        .send({ email: credentials.email, password: "wrong-password" });
      const unknownEmail = await api()
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: "password123" });
      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownEmail.status, 401);
      assert.deepEqual(wrongPassword.body, unknownEmail.body);
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the current user for a valid token", async () => {
      const { token } = await registerUser();
      const res = await api()
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.user.username, "ana");
    });

    it("answers 401 without a token and with a garbage token", async () => {
      assert.equal((await api().get("/api/auth/me")).status, 401);
      const res = await api()
        .get("/api/auth/me")
        .set("Authorization", "Bearer not.a.token");
      assert.equal(res.status, 401);
      assert.equal(res.body.error.code, "UNAUTHORIZED");
    });
  });

  describe("endpoints of the contract that are not built yet", () => {
    it("ask for a login first (401), then answer 501 when logged in", async () => {
      assert.equal((await api().patch("/api/users/me")).status, 401);
      const { token } = await registerUser();
      const res = await api()
        .patch("/api/users/me")
        .set("Authorization", `Bearer ${token}`);
      assert.equal(res.status, 501);
      assert.equal(res.body.error.code, "NOT_IMPLEMENTED");
    });

    it('"/mine" is not mistaken for a work id', async () => {
      assert.equal((await api().get("/api/works/mine")).status, 401);
    });
  });

  it("unknown routes answer 404 in the standard error shape", async () => {
    const res = await api().get("/api/does-not-exist");
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, "NOT_FOUND");
  });
});
