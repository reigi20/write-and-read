import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  api,
  bearer,
  closeDatabase,
  newUser,
  prepareDatabase,
  resetData,
} from "./helpers.js";

describe("PATCH /users/me", () => {
  let ana: { id: number; token: string };

  const patch = (body: object, token = ana.token) =>
    api().patch("/api/users/me").set(bearer(token)).send(body);
  const me = async () =>
    (await api().get("/api/auth/me").set(bearer(ana.token))).body.user;

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser("ana");
  });
  after(closeDatabase);

  it("needs a login", async () => {
    assert.equal(
      (await api().patch("/api/users/me").send({ bio: "hi" })).status,
      401,
    );
  });

  it("updates name, bio and avatar, and never returns the password hash", async () => {
    const res = await patch({
      displayName: "Ana Vidal",
      bio: "I write fantasy.",
      avatarUrl: "https://example.com/ana.jpg",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.displayName, "Ana Vidal");
    assert.equal(res.body.user.bio, "I write fantasy.");
    assert.equal(res.body.user.avatarUrl, "https://example.com/ana.jpg");
    assert.equal(res.body.user.passwordHash, undefined);

    const current = await me(); // the change is really stored
    assert.equal(current.displayName, "Ana Vidal");
    assert.equal(current.bio, "I write fantasy.");
  });

  it("changes only the fields that were sent", async () => {
    await patch({ displayName: "Ana Vidal", bio: "First bio" });
    const res = await patch({ bio: "Second bio" });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.displayName, "Ana Vidal");
    assert.equal(res.body.user.bio, "Second bio");
  });

  it("trims text and stores empty or null bio and avatar as null", async () => {
    const trimmed = await patch({ displayName: "  Ana  " });
    assert.equal(trimmed.body.user.displayName, "Ana");

    await patch({ bio: "Something", avatarUrl: "https://example.com/a.png" });
    const emptied = await patch({ bio: "   ", avatarUrl: "" });
    assert.equal(emptied.body.user.bio, null);
    assert.equal(emptied.body.user.avatarUrl, null);

    await patch({ bio: "Again" });
    const nulled = await patch({ bio: null });
    assert.equal(nulled.body.user.bio, null);
  });

  it("rejects invalid values", async () => {
    assert.equal((await patch({ displayName: "" })).status, 400);
    assert.equal((await patch({ displayName: "x".repeat(61) })).status, 400);
    assert.equal((await patch({ bio: "x".repeat(501) })).status, 400);
    assert.equal(
      (await patch({ avatarUrl: "javascript:alert(1)" })).status,
      400,
    );
    assert.equal((await patch({ avatarUrl: "not a link" })).status, 400);
  });

  it("rejects a request with nothing to change", async () => {
    assert.equal((await patch({})).status, 400);
  });

  it("ignores username and email: they cannot be changed here", async () => {
    const res = await patch({
      username: "hacker",
      email: "hacker@example.com",
      displayName: "Changed",
    });
    assert.equal(res.status, 200);
    const current = await me();
    assert.equal(current.username, "ana");
    assert.equal(current.email, "ana@example.com");
    assert.equal(current.displayName, "Changed");
  });

  it("shows the new bio on the public profile", async () => {
    await patch({ bio: "Public bio" });
    const profile = await api().get("/api/users/ana");
    assert.equal(profile.status, 200);
    assert.equal(profile.body.user.bio, "Public bio");
  });
});
