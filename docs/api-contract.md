# Write & Read - API contract (v0.2)

Base path `/api`. JSON in and out. Authenticated endpoints need `Authorization: Bearer <jwt>`.
Money is always an integer in **cents** (EUR). Errors always have this shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [{ "field": "email", "message": "…" }] } }
```

Codes: `VALIDATION_ERROR` 400, `BAD_REQUEST` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409,
`PAYLOAD_TOO_LARGE` 413, `RATE_LIMITED` 429, `NOT_IMPLEMENTED` 501, `INTERNAL_ERROR` 500.

**Status:** ✅ working · 🚧 contract fixed, returns 501 until the phase shown.

## System
| | Method & path | Auth | Notes |
|---|---|---|---|
| ✅ | `GET /health` | – | `{status, database}`; 503 if the DB is down |

## Authentication
| | Method & path | Auth | Request → Response |
|---|---|---|---|
| ✅ | `POST /auth/register` | – | `{username, email, password, displayName?}` → 201 `{user, token}`; 409 with `details.field` = `username`/`email` |
| ✅ | `POST /auth/login` | – | `{email, password}` → `{user, token}`; same 401 for wrong password and unknown email |
| ✅ | `GET /auth/me` | ✔ | → `{user}` |

## Catalogue
| | Method & path | Auth | Notes |
|---|---|---|---|
| ✅ | `GET /genres` | – | `{items:[{id,name}]}` |
| ✅ | `GET /works?genre=&tag=&q=&sort=likes\|followers\|recent&page=&limit=` | – | Paginated `{items,page,limit,total,totalPages}`. Only works with ≥1 published chapter are listed |
| ✅ | `GET /works/:id` | optional | `{work, chapters}`. Visitors see published chapters only (no text); a work with nothing published is 404 for everyone except its author |
| 🚧 P7 | `PUT/DELETE /works/:id/like` | ✔ | Idempotent |

## Writer area (works)
| | Method & path | Auth | Notes |
|---|---|---|---|
| ✅ | `POST /works` | ✔ | `{title, genreId, synopsis?, coverUrl?, tags?}` → 201 `{work}`. Tags are lowercased and de-duplicated (max 10). `coverUrl` must be http(s). Unknown genre → 400 on `genreId` |
| ✅ | `GET /works/mine` | ✔ | `{items}`: own works, drafts included, each with `draftChapterCount` |
| ✅ | `PATCH /works/:id` | ✔ author | Any of `title, genreId, synopsis (nullable), coverUrl (nullable), status (ongoing\|completed), tags` (tags are replaced). Empty body → 400; not the author → 403 |
| ✅ | `DELETE /works/:id` | ✔ author | 204. Chapters, tags and likes go with it. **409 if any chapter has been purchased** |

## Chapters (`/works/:workId/chapters`)
| | Method & path | Auth | Notes |
|---|---|---|---|
| ✅ | `GET /` | optional | `{items}`: number, title, status, isPaid, priceCents, publishedAt - never the text. Visitors: published only |
| ✅ | `POST /` | ✔ author | `{title, content, isPaid?, priceCents?}` → 201 `{chapter}`. Created as a **draft** with the next number automatically |
| ✅ | `GET /:number` | optional | `{chapter, prevNumber, nextNumber}` - **the paywall**, see below |
| ✅ | `PATCH /:number` | ✔ author | Any of `title, content, isPaid, priceCents`. Switching to free clears the price |
| ✅ | `POST /:number/publish` | ✔ author | Draft → published, sets `publishedAt`. Repeating it changes nothing |
| ✅ | `DELETE /:number` | ✔ author | 204. **409 if the chapter has been purchased**. Numbers are never reused |
| 🚧 P7 | `GET/POST /:number/comments` | optional / ✔ | |

**Price rule:** a free chapter has no price; a paid chapter has `priceCents` between 50 (0.50 EUR, Stripe's minimum) and 50000.

### The paywall (`GET /:number`)
| Who is asking | Chapter | Result |
|---|---|---|
| The author | any (drafts and paid included) | 200 with text |
| Anyone | published and free | 200 with text |
| Reader with a **completed** purchase | published and paid | 200 with text |
| Visitor / reader without purchase (or only a *pending* one) | published and paid | **403** `FORBIDDEN`, `details: {chapterNumber, priceCents, currency, loginRequired}`, no text |
| Anyone except the author | draft | 404 (looks like it does not exist) |

## Payments (Stripe test mode)
| | Method & path | Auth | Notes |
|---|---|---|---|
| 🚧 P6 | `POST /payments/checkout` | ✔ | `{workId, chapterNumber}` → `{url}` (Stripe Checkout) |
| 🚧 P6 | `GET /payments/purchases` | ✔ | Purchase history |
| 🚧 P6 | `POST /payments/webhook` | Stripe signature | Source of truth; idempotent by `stripe_session_id`. Mounted with a raw body, outside `express.json()` |

## Social
| | Method & path | Auth |
|---|---|---|
| 🚧 P7 | `PATCH /users/me`, `GET /users/:username` | ✔ / – |
| 🚧 P7 | `PUT/DELETE /users/:username/follow` | ✔ |
| 🚧 P7 | `GET /notifications`, `POST /notifications/read-all`, `POST /notifications/:id/read` | ✔ |
| 🚧 P8 | `GET /library` | ✔ |
