/**
 * FILE: db/seed-dev.ts - fills a DEVELOPMENT database with demo users, works and chapters
 * (`npm run db:seed`). Never run it in production: the passwords are public.
 */
// Demo data for local development: `npm run db:seed`
// Demo accounts (password for all of them: password123):
//   ana@example.com (writer), marco@example.com (writer), lucia@example.com (reader)
import bcrypt from "bcryptjs";
import { config } from "../config.js";
import { migrate } from "./migrate.js";
import { pool } from "./pool.js";

if (config.isProd) {
  console.error("Refusing to seed demo data in production.");
  process.exit(1);
}

const LOREM =
  "The lamp flickered twice and went out. She stood in the dark for a moment, listening to the house settle, " +
  "then reached for the door. Whatever was waiting on the other side had waited a long time already.";

const COVERS = [
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/mohsen-karimi-SBQEIqRx6bw-unsplash.jpg",
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/diego-sanchez-MSi-8HeDSUs-unsplash.jpg",
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/mcgill-library-dIYFTP3vOxY-unsplash.jpg",
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/europeana-MvR30qxn-MM-unsplash.jpg",
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/boston-public-library-fcyB3TjwAOo-unsplash.jpg",
  "https://res.cloudinary.com/tzxqhpqr/image/upload/v1794736580/jason-strull-FSiQFlwnwfw-unsplash.jpg",
];

const works = [
  {
    author: "ana",
    title: "The Last Ember",
    genre: "Fantasy",
    tags: ["magic", "dragons"],
    paid: true,
    synopsis:
      "When the last dragon egg is stolen, a young cartographer is the only one who can follow its trail.",
  },
  {
    author: "ana",
    title: "Moonlit Letters",
    genre: "Romance",
    tags: ["letters", "slow-burn"],
    paid: false,
    synopsis:
      "Two strangers swap letters through a misdelivered mailbox and slowly fall in love.",
  },
  {
    author: "ana",
    title: "Station Nine",
    genre: "Science fiction",
    tags: ["space", "mystery"],
    paid: true,
    synopsis:
      "The crew of a remote station wakes up to find one of them missing and the airlock sealed from inside.",
  },
  {
    author: "marco",
    title: "The Quiet Archive",
    genre: "Mystery",
    tags: ["library", "detective"],
    paid: true,
    synopsis:
      "A retired detective takes a night job at a library and finds a catalogue of crimes that have not happened yet.",
  },
  {
    author: "marco",
    title: "Salt and Iron",
    genre: "Historical",
    tags: ["sea", "war"],
    paid: false,
    synopsis:
      "A shipbuilder's daughter keeps her family afloat while the war closes in on the harbour.",
  },
  {
    author: "marco",
    title: "Blackwater Lane",
    genre: "Horror",
    tags: ["ghosts"],
    paid: true,
    synopsis:
      "Every house on the lane has the same visitor, and none of the neighbours will say who.",
  },
  {
    author: "marco",
    title: "Paper Wings",
    genre: "Young adult",
    tags: ["friendship"],
    paid: false,
    synopsis:
      "Four friends build a plane out of cardboard and promise to fly it before summer ends.",
  },
  {
    author: "marco",
    title: "Verses at Dawn",
    genre: "Poetry",
    tags: ["morning"],
    paid: false,
    synopsis:
      "Short poems written between the first light and the first coffee.",
  },
];

async function main() {
  await migrate({ log: () => {} });
  const client = await pool.connect();
  try {
    const existing = await client.query(
      `SELECT 1 FROM users WHERE lower(email) = 'ana@example.com'`,
    );
    if ((existing.rowCount ?? 0) > 0) {
      console.log("Demo data is already there, nothing to do.");
      return;
    }
    await client.query("BEGIN");

    const hash = await bcrypt.hash("password123", config.bcryptRounds);
    const userIds: Record<string, number> = {};
    for (const [username, display] of [
      ["ana", "Ana Vidal"],
      ["marco", "Marco Ferrer"],
      ["lucia", "Lucía Ortega"],
    ]) {
      const { rows } = await client.query(
        `INSERT INTO users (username, email, password_hash, display_name) VALUES ($1, $2, $3, $4) RETURNING id`,
        [username, `${username}@example.com`, hash, display],
      );
      userIds[username] = rows[0].id;
    }

    const workIds: number[] = [];
    for (const [i, w] of works.entries()) {
      const genre = await client.query(
        "SELECT id FROM genres WHERE name = $1",
        [w.genre],
      );
      const { rows } = await client.query(
        `INSERT INTO works (author_id, genre_id, title, synopsis, cover_url) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          userIds[w.author],
          genre.rows[0].id,
          w.title,
          w.synopsis,
          COVERS[i % COVERS.length],
        ],
      );
      const workId = rows[0].id;
      workIds.push(workId);

      for (const tagName of w.tags) {
        const tag = await client.query(
          `INSERT INTO tags (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
          [tagName],
        );
        await client.query(
          "INSERT INTO work_tags (work_id, tag_id) VALUES ($1, $2)",
          [workId, tag.rows[0].id],
        );
      }

      // Chapters 1-2 free and published; chapter 3 paid (0.99 EUR) when the work is monetized; chapter 4 is a draft.
      const chapters = [
        { n: 1, paid: false, status: "published" },
        { n: 2, paid: false, status: "published" },
        { n: 3, paid: w.paid, status: "published" },
        { n: 4, paid: false, status: "draft" },
      ];
      for (const c of chapters) {
        await client.query(
          `INSERT INTO chapters (work_id, chapter_number, title, content, status, is_paid, price_cents, published_at)
           VALUES ($1, $2, $3, $4, $5::varchar, $6, $7, CASE WHEN $5::varchar = 'published' THEN now() END)`,
          [
            workId,
            c.n,
            `Chapter ${c.n}`,
            `${LOREM}\n\n${LOREM}`,
            c.status,
            c.paid,
            c.paid ? 99 : null,
          ],
        );
      }
    }

    // Some social activity so sorting by likes / followers shows a difference.
    const like = (user: string, workId: number) =>
      client.query(
        "INSERT INTO work_likes (user_id, work_id) VALUES ($1, $2)",
        [userIds[user], workId],
      );
    for (const [i, workId] of workIds.entries()) {
      if (i % 2 === 0) await like("lucia", workId); // Lucía likes every other work
      if (works[i].author === "ana")
        await like("marco", workId); // Marco likes all of Ana's works
      else if (i % 2 === 1) await like("ana", workId); // Ana likes some of Marco's
    }
    await client.query(
      "INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2), ($1, $3), ($4, $3)",
      [userIds.lucia, userIds.ana, userIds.marco, userIds.ana],
    );

    await client.query("COMMIT");
    console.log(
      `Seeded ${works.length} works. Log in with ana@example.com / password123`,
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
