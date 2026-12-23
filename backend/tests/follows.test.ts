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

describe("follows", () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };
  let lucia: { id: number; token: string };

  const follow = (token: string, username = "ana") =>
    api().put(`/api/users/${username}/follow`).set(bearer(token));
  const unfollow = (token: string, username = "ana") =>
    api().delete(`/api/users/${username}/follow`).set(bearer(token));

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser("ana");
    marco = await newUser("marco");
    lucia = await newUser("lucia");
  });
  after(closeDatabase);

  it("needs a login", async () => {
    assert.equal((await api().put("/api/users/ana/follow")).status, 401);
    assert.equal((await api().delete("/api/users/ana/follow")).status, 401);
  });

  it("follows a writer and returns the new follower count", async () => {
    const res = await follow(marco.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { followerCount: 1, following: true });
  });

  it("is idempotent: following twice counts once", async () => {
    await follow(marco.token);
    const again = await follow(marco.token);
    assert.equal(again.status, 200);
    assert.deepEqual(again.body, { followerCount: 1, following: true });
  });

  it('counts different followers, and "following" is true only for the one who follows', async () => {
    await follow(marco.token);
    const second = await follow(lucia.token);
    assert.deepEqual(second.body, { followerCount: 2, following: true });

    // Unfollowing something that is not followed by the caller changes nothing for the others.
    const third = await newUser("carla");
    const res = await unfollow(third.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { followerCount: 2, following: false });
  });

  it("unfollows only my follow, and unfollowing twice is harmless", async () => {
    await follow(marco.token);
    await follow(lucia.token);

    const first = await unfollow(marco.token);
    assert.equal(first.status, 200);
    assert.deepEqual(first.body, { followerCount: 1, following: false });

    const second = await unfollow(marco.token);
    assert.equal(second.status, 200);
    assert.deepEqual(second.body, { followerCount: 1, following: false });
  });

  it("refuses to follow yourself with a 400", async () => {
    const res = await follow(ana.token);
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  });

  it("finds the user ignoring upper and lower case", async () => {
    const res = await follow(marco.token, "ANA");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { followerCount: 1, following: true });
  });

  it("answers 404 for an unknown user and 400 for an invalid username", async () => {
    assert.equal((await follow(marco.token, "nobody")).status, 404);
    assert.equal((await unfollow(marco.token, "nobody")).status, 404);
    assert.equal((await follow(marco.token, "a!")).status, 400);
    assert.equal((await follow(marco.token, "ab")).status, 400);
  });

  it("shows up in the author follower count of the work page", async () => {
    const workId = await createWork(ana.token);
    await createChapter(ana.token, workId, {}, true);

    await follow(marco.token);
    const res = await api().get(`/api/works/${workId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.work.authorFollowerCount, 1);

    assert.equal(res.body.followingAuthor, false); // visitor, no login

    const asMarco = await api()
      .get(`/api/works/${workId}`)
      .set(bearer(marco.token));
    assert.equal(asMarco.body.followingAuthor, true);

    const asAna = await api()
      .get(`/api/works/${workId}`)
      .set(bearer(ana.token));
    assert.equal(asAna.body.followingAuthor, false); // the author never "follows" themself
  });
});
