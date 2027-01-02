import "./setup.js";
import assert from "node:assert/strict";
import {
  after,
  afterEach,
  before,
  beforeEach,
  describe,
  it,
  mock,
} from "node:test";
import { getStripe } from "../src/utils/stripe.js";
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

const SECRET = "Secret text of the chapter.";

/**
 * END-TO-END JOURNEY: one story told from the writer's publish to the reader's purchase and beyond.
 * Every step uses the real API, the real database and a really signed Stripe webhook.
 * Only the call that creates the Stripe Checkout page is faked (we cannot reach Stripe in tests).
 */
describe("end to end: publish -> buy -> read", () => {
  let ana: { id: number; token: string }; // writer
  let marco: { id: number; token: string }; // reader

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser("ana");
    marco = await newUser("marco");
    mock.method(getStripe().checkout.sessions, "create", (async () => ({
      id: "cs_test_journey_1",
      url: "https://checkout.stripe.com/fake",
    })) as never);
  });
  afterEach(() => mock.restoreAll());
  after(closeDatabase);

  // A webhook signed like Stripe would sign it.
  const webhook = (type: string, sessionId: string) => {
    const payload = JSON.stringify({
      id: "evt_journey_1",
      object: "event",
      type,
      data: {
        object: {
          id: sessionId,
          object: "checkout.session",
          payment_status: "paid",
        },
      },
    });
    const signature = getStripe().webhooks.generateTestHeaderString({
      payload,
      secret: process.env.STRIPE_WEBHOOK_SECRET!,
    });
    return api()
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("stripe-signature", signature)
      .send(payload);
  };

  it("a reader follows a writer, is told about a new paid chapter, buys it, reads it and comments", async () => {
    // 1. The writer creates a work. Nobody can find it yet: it has no published chapter.
    const workId = await createWork(ana.token, { title: "The Lighthouse" });
    assert.equal((await api().get(`/api/works/${workId}`)).status, 404);

    // 2. The reader follows the writer BEFORE the chapter exists.
    assert.equal(
      (await api().put("/api/users/ana/follow").set(bearer(marco.token)))
        .status,
      200,
    );

    // 3. The writer publishes a PAID chapter (0.99 EUR).
    const paidNo = await createChapter(
      ana.token,
      workId,
      { title: "The storm", isPaid: true, priceCents: 99 },
      true,
    );

    // 4. The work is now public and appears in the reader's "followed authors" list.
    assert.equal((await api().get(`/api/works/${workId}`)).status, 200);
    const followed = await api()
      .get("/api/works/following")
      .set(bearer(marco.token));
    assert.deepEqual(
      followed.body.items.map((w: { id: number }) => w.id),
      [workId],
    );

    // 5. The reader got a notification about the new chapter.
    const notes = await api()
      .get("/api/notifications")
      .set(bearer(marco.token));
    assert.equal(notes.body.unreadCount, 1);
    assert.equal(notes.body.items[0].type, "new_chapter");

    // 6. The chapter is LOCKED: 403 and the text is nowhere in the answer.
    const chapterUrl = `/api/works/${workId}/chapters/${paidNo}`;
    const locked = await api().get(chapterUrl).set(bearer(marco.token));
    assert.equal(locked.status, 403);
    assert.ok(!JSON.stringify(locked.body).includes(SECRET));

    // 7. The reader starts the checkout, trying to cheat with a price of 1 cent. It is ignored.
    const checkout = await api()
      .post("/api/payments/checkout")
      .set(bearer(marco.token))
      .send({ workId, chapterNumber: paidNo, priceCents: 1 });
    assert.equal(checkout.status, 200);
    assert.equal(checkout.body.url, "https://checkout.stripe.com/fake");

    // 8. Paying is not enough yet: until Stripe confirms, the chapter stays locked.
    assert.equal(
      (await api().get(chapterUrl).set(bearer(marco.token))).status,
      403,
    );

    // 9. Stripe confirms with a signed webhook.
    assert.equal(
      (await webhook("checkout.session.completed", "cs_test_journey_1")).status,
      200,
    );

    // 10. Now the reader can read the chapter.
    const unlocked = await api().get(chapterUrl).set(bearer(marco.token));
    assert.equal(unlocked.status, 200);
    assert.equal(unlocked.body.chapter.content, SECRET);

    // 11. The purchase shows in the library with the price stored in the database (99, not 1).
    const library = await api()
      .get("/api/payments/purchases")
      .set(bearer(marco.token));
    assert.equal(library.body.items.length, 1);
    assert.equal(library.body.items[0].amountCents, 99);
    assert.equal(library.body.items[0].work.title, "The Lighthouse");

    // 12. Somebody who did not pay still cannot read it.
    const lucia = await newUser("lucia");
    assert.equal(
      (await api().get(chapterUrl).set(bearer(lucia.token))).status,
      403,
    );

    // 13. The reader comments and the writer is notified.
    const comment = await api()
      .post(`${chapterUrl}/comments`)
      .set(bearer(marco.token))
      .send({ content: "Loved it!" });
    assert.equal(comment.status, 201);
    const anaNotes = await api()
      .get("/api/notifications")
      .set(bearer(ana.token));
    assert.equal(anaNotes.body.items[0].type, "new_comment");
  });
});
