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
  insertPurchase,
  newUser,
  pool,
  prepareDatabase,
  resetData,
} from "./helpers.js";

const SECRET = "Secret text of the chapter.";

describe("payments", () => {
  let ana: { id: number; token: string }; // the author
  let marco: { id: number; token: string }; // a reader
  let workId: number;
  let freeNo: number;
  let paidNo: number;
  let create: ReturnType<typeof mock.method>; // the fake Stripe call

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser("ana");
    marco = await newUser("marco");
    workId = await createWork(ana.token);
    freeNo = await createChapter(
      ana.token,
      workId,
      { title: "Free one" },
      true,
    );
    paidNo = await createChapter(
      ana.token,
      workId,
      { title: "Paid one", isPaid: true, priceCents: 99 },
      true,
    );

    let n = 0; // each fake session needs its own id (the column is UNIQUE)
    create = mock.method(
      getStripe().checkout.sessions,
      "create",
      (async () => ({
        id: `cs_test_fake_${++n}`,
        url: "https://checkout.stripe.com/fake",
      })) as never,
    );
  });
  afterEach(() => mock.restoreAll()); // put the real function back after each test
  after(closeDatabase);

  const checkout = (token: string | null, body: object) => {
    const req = api().post("/api/payments/checkout");
    return (token ? req.set(bearer(token)) : req).send(body);
  };

  const sessionOf = (chapterNumber: number, status = "pending") =>
    `cs_test_${marco.id}_${workId}_${chapterNumber}_${status}`;

  // Sends a webhook signed like Stripe would sign it.
  const webhook = (type: string, session: object) => {
    const payload = JSON.stringify({
      id: "evt_test_1",
      object: "event",
      type,
      data: { object: session },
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

  // Tests
  it("creates a pending purchase and charges the price stored in the database", async () => {
    // The client tries to cheat by sending its own price: it must be ignored.
    const res = await checkout(marco.token, {
      workId,
      chapterNumber: paidNo,
      priceCents: 1,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.url, "https://checkout.stripe.com/fake");

    const { rows } = await pool.query(
      "SELECT status, amount_cents FROM purchases WHERE user_id = $1",
      [marco.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "pending");
    assert.equal(rows[0].amount_cents, 99);

    const params = create.mock.calls[0]!.arguments[0] as {
      line_items: { price_data: { unit_amount: number } }[];
    };
    assert.equal(params.line_items[0]!.price_data.unit_amount, 99);
  });

  it('a signed "completed" event marks the purchase as paid and unlocks the chapter', async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    const sessionId = `cs_test_${marco.id}_${workId}_${paidNo}_pending`; // the id insertPurchase gives
    const url = `/api/works/${workId}/chapters/${paidNo}`;

    assert.equal((await api().get(url).set(bearer(marco.token))).status, 403); // locked before

    const res = await webhook("checkout.session.completed", {
      id: sessionId,
      object: "checkout.session",
      payment_status: "paid",
    });
    assert.equal(res.status, 200);

    const unlocked = await api().get(url).set(bearer(marco.token));
    assert.equal(unlocked.status, 200); // unlocked after
    assert.equal(unlocked.body.chapter.content, SECRET);
  });

  it("rejects a webhook without a signature or with a wrong one, and changes nothing", async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    const noHeader = await api()
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .send("{}");
    assert.equal(noHeader.status, 400);
    const fake = await api()
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("stripe-signature", "t=1,v1=fake")
      .send("{}");
    assert.equal(fake.status, 400);
    const { rows } = await pool.query("SELECT status FROM purchases");
    assert.equal(rows[0].status, "pending");
  });

  it("requires a logged-in user", async () => {
    const res = await checkout(null, { workId, chapterNumber: paidNo });
    assert.equal(res.status, 401);
    assert.equal(create.mock.callCount(), 0);
  });

  it("refuses to sell a free chapter", async () => {
    const res = await checkout(marco.token, { workId, chapterNumber: freeNo });
    assert.equal(res.status, 400);
    assert.equal(create.mock.callCount(), 0);
  });

  it("answers 404 for a missing work, a missing chapter or a draft", async () => {
    const draftNo = await createChapter(ana.token, workId, {
      isPaid: true,
      priceCents: 99,
    });
    assert.equal(
      (await checkout(marco.token, { workId: 99999, chapterNumber: 1 })).status,
      404,
    );
    assert.equal(
      (await checkout(marco.token, { workId, chapterNumber: 99 })).status,
      404,
    );
    assert.equal(
      (await checkout(marco.token, { workId, chapterNumber: draftNo })).status,
      404,
    );
  });

  it("does not let the author buy their own chapter", async () => {
    const res = await checkout(ana.token, { workId, chapterNumber: paidNo });
    assert.equal(res.status, 409);
  });

  it("refuses a chapter the reader already owns, but a pending purchase does not block a retry", async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    assert.equal(
      (await checkout(marco.token, { workId, chapterNumber: paidNo })).status,
      200,
    ); // abandoned attempt, retry is fine

    await insertPurchase(marco.id, workId, paidNo, "completed");
    assert.equal(
      (await checkout(marco.token, { workId, chapterNumber: paidNo })).status,
      409,
    );
  });

  it("validates the request body", async () => {
    const res = await checkout(marco.token, { workId, chapterNumber: "abc" });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, "chapterNumber");
    assert.equal((await checkout(marco.token, {})).status, 400);
  });

  it("handles a repeated event without side effects", async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    const session = {
      id: sessionOf(paidNo),
      object: "checkout.session",
      payment_status: "paid",
    };

    assert.equal(
      (await webhook("checkout.session.completed", session)).status,
      200,
    );
    assert.equal(
      (await webhook("checkout.session.completed", session)).status,
      200,
    );

    const { rows } = await pool.query(
      "SELECT status FROM purchases WHERE user_id = $1",
      [marco.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "completed");
  });

  it("marks an expired session as failed and lets the reader try again", async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    const res = await webhook("checkout.session.expired", {
      id: sessionOf(paidNo),
      object: "checkout.session",
    });
    assert.equal(res.status, 200);

    const { rows } = await pool.query(
      "SELECT status FROM purchases WHERE user_id = $1",
      [marco.id],
    );
    assert.equal(rows[0].status, "failed");
    assert.equal(
      (await checkout(marco.token, { workId, chapterNumber: paidNo })).status,
      200,
    );
  });

  it("does not complete a purchase when the session is not paid", async () => {
    await insertPurchase(marco.id, workId, paidNo, "pending");
    await webhook("checkout.session.completed", {
      id: sessionOf(paidNo),
      object: "checkout.session",
      payment_status: "unpaid",
    });

    const { rows } = await pool.query(
      "SELECT status FROM purchases WHERE user_id = $1",
      [marco.id],
    );
    assert.equal(rows[0].status, "pending");
  });

  it("requires a login to see the purchase history", async () => {
    const res = await api().get("/api/payments/purchases");
    assert.equal(res.status, 401);
  });

  it("returns an empty list for a reader with no purchases", async () => {
    const res = await api().get("/api/payments/purchases").set(bearer(marco.token));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { items: [] });
  });

  it("lists only my completed purchases", async () => {
    const lucia = await newUser("lucia");
    const secondNo = await createChapter(ana.token, workId, { title: "Paid two", isPaid: true, priceCents: 150 }, true);
    const thirdNo = await createChapter(ana.token, workId, { title: "Paid three", isPaid: true, priceCents: 99 }, true);

    await insertPurchase(marco.id, workId, paidNo, "completed"); // appears
    await insertPurchase(marco.id, workId, secondNo, "completed"); // appears
    await insertPurchase(marco.id, workId, thirdNo, "pending"); // must NOT appear: not paid
    await insertPurchase(lucia.id, workId, paidNo, "completed"); // must NOT appear: someone else's

    const res = await api().get("/api/payments/purchases").set(bearer(marco.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 2);

    const numbers = res.body.items.map((p: { chapter: { number: number } }) => p.chapter.number);
    assert.deepEqual(numbers.sort(), [paidNo, secondNo].sort());

    const item = res.body.items.find((p: { chapter: { number: number } }) => p.chapter.number === paidNo);
    assert.equal(item.work.id, workId);
    assert.equal(item.work.title, "My story"); // the default title createWork gives
    assert.equal(item.chapter.title, "Paid one");
    assert.equal(item.amountCents, 99);
    assert.equal(item.currency, "EUR");
  });

  it("lists the newest purchase first", async () => {
    const secondNo = await createChapter(ana.token, workId, { title: "Paid two", isPaid: true, priceCents: 99 }, true);
    await insertPurchase(marco.id, workId, paidNo, "completed");
    await insertPurchase(marco.id, workId, secondNo, "completed");
    // Make the purchase of paidNo look one day older.
    await pool.query(
      "UPDATE purchases SET created_at = now() - interval '1 day' WHERE chapter_id = (SELECT id FROM chapters WHERE work_id = $1 AND chapter_number = $2)",
      [workId, paidNo],
    );

    const res = await api().get("/api/payments/purchases").set(bearer(marco.token));
    assert.equal(res.body.items[0].chapter.number, secondNo); // the newer one is first
    assert.equal(res.body.items[1].chapter.number, paidNo);
  });
});
