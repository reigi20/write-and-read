import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  api,
  bearer,
  closeDatabase,
  createChapter,
  createWork,
  newUser,
  prepareDatabase,
  resetData,
} from "./helpers.js";

describe("works from followed authors", () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };
  let lucia: { id: number; token: string };

  const following = (token: string) =>
    api().get("/api/works/following").set(bearer(token));
  const follow = (token: string, username: string) =>
    api().put(`/api/users/${username}/follow`).set(bearer(token));

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser("ana");
    marco = await newUser("marco");
    lucia = await newUser("lucia");
  });
  after(closeDatabase);

  it("needs a login", async () => {
    const res = await api().get("/api/works/following");
    assert.equal(res.status, 401);
  });

  it("is empty when you follow nobody", async () => {
    const res = await following(lucia.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.items, []);
  });

  it("lists the published works of the authors you follow", async () => {
    const workId = await createWork(ana.token, { title: "Ana's story" });
    await createChapter(ana.token, workId, {}, true);
    await follow(lucia.token, "ana");

    const res = await following(lucia.token);
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].id, workId);
    assert.equal(res.body.items[0].title, "Ana's story");
  });

  it("does not list works of authors you do not follow", async () => {
    const anaWork = await createWork(ana.token, { title: "Ana's story" });
    await createChapter(ana.token, anaWork, {}, true);
    const marcoWork = await createWork(marco.token, { title: "Marco's story" });
    await createChapter(marco.token, marcoWork, {}, true);
    await follow(lucia.token, "ana"); // only Ana

    const res = await following(lucia.token);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].id, anaWork);
  });

  it("does not list works that have only drafts", async () => {
    const workId = await createWork(ana.token, { title: "Draft only" });
    await createChapter(ana.token, workId); // draft, not published
    await follow(lucia.token, "ana");

    const res = await following(lucia.token);
    assert.deepEqual(res.body.items, []);
  });

  it("stops listing a writer after you unfollow", async () => {
    const workId = await createWork(ana.token);
    await createChapter(ana.token, workId, {}, true);
    await follow(lucia.token, "ana");
    await api().delete("/api/users/ana/follow").set(bearer(lucia.token));

    const res = await following(lucia.token);
    assert.deepEqual(res.body.items, []);
  });
});
