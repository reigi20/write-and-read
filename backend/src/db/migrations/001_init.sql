-- Write & Read: initial schema (see the database design chapter of the report).
-- Money is stored as integer cents. Timestamps are TIMESTAMPTZ.

CREATE TABLE users (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      VARCHAR(30)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name  VARCHAR(60)  NOT NULL,
  bio           TEXT,
  avatar_url    VARCHAR(500),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Case-insensitive uniqueness: "Ana" and "ana" are the same username.
CREATE UNIQUE INDEX users_username_lower_idx ON users (lower(username));
CREATE UNIQUE INDEX users_email_lower_idx    ON users (lower(email));

CREATE TABLE genres (
  id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE tags (
  id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE works (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id  BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  genre_id   INT          NOT NULL REFERENCES genres (id),
  title      VARCHAR(150) NOT NULL,
  synopsis   TEXT,
  cover_url  VARCHAR(500),
  status     VARCHAR(10)  NOT NULL DEFAULT 'ongoing' CHECK (status IN ('ongoing', 'completed')),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX works_author_idx ON works (author_id);
CREATE INDEX works_genre_idx  ON works (genre_id);

CREATE TABLE work_tags (
  work_id BIGINT NOT NULL REFERENCES works (id) ON DELETE CASCADE,
  tag_id  INT    NOT NULL REFERENCES tags (id)  ON DELETE CASCADE,
  PRIMARY KEY (work_id, tag_id)
);

CREATE TABLE chapters (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  work_id        BIGINT       NOT NULL REFERENCES works (id) ON DELETE CASCADE,
  chapter_number INT          NOT NULL CHECK (chapter_number > 0),
  title          VARCHAR(150) NOT NULL,
  content        TEXT         NOT NULL,                      -- Markdown
  status         VARCHAR(10)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_paid        BOOLEAN      NOT NULL DEFAULT false,
  price_cents    INT,
  published_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (work_id, chapter_number),
  -- A free chapter has no price; a paid chapter must have a positive price.
  CONSTRAINT chapters_price_rule CHECK (
    (is_paid = false AND price_cents IS NULL) OR (is_paid = true AND price_cents > 0)
  )
);
CREATE INDEX chapters_work_status_idx ON chapters (work_id, status);

CREATE TABLE purchases (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id           BIGINT       NOT NULL REFERENCES users (id),
  chapter_id        BIGINT       NOT NULL REFERENCES chapters (id) ON DELETE RESTRICT,
  amount_cents      INT          NOT NULL CHECK (amount_cents > 0),
  currency          CHAR(3)      NOT NULL DEFAULT 'EUR',
  stripe_session_id VARCHAR(255) NOT NULL UNIQUE,            -- makes duplicate webhooks harmless
  status            VARCHAR(10)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- A reader can own a chapter only once, but a failed attempt does not block a retry.
CREATE UNIQUE INDEX purchases_one_completed_idx ON purchases (user_id, chapter_id) WHERE status = 'completed';
CREATE INDEX purchases_user_idx ON purchases (user_id);

CREATE TABLE comments (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chapter_id BIGINT      NOT NULL REFERENCES chapters (id) ON DELETE CASCADE,
  user_id    BIGINT      NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
  content    TEXT        NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX comments_chapter_idx ON comments (chapter_id);

CREATE TABLE follows (
  follower_id BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  followed_id BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followed_id),
  CHECK (follower_id <> followed_id)
);
CREATE INDEX follows_followed_idx ON follows (followed_id);

CREATE TABLE work_likes (
  user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  work_id    BIGINT      NOT NULL REFERENCES works (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, work_id)
);
CREATE INDEX work_likes_work_idx ON work_likes (work_id);

CREATE TABLE notifications (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,  -- recipient
  type       VARCHAR(20) NOT NULL CHECK (type IN ('new_chapter', 'new_comment')),
  chapter_id BIGINT      REFERENCES chapters (id) ON DELETE CASCADE,
  comment_id BIGINT      REFERENCES comments (id) ON DELETE CASCADE,
  is_read    BOOLEAN     NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_read_idx ON notifications (user_id, is_read);
