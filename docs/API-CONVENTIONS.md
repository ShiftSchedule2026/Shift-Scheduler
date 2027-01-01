# Workforce scheduling — API conventions

Dec 16, 2026 · @Michael

## Shape

One JSON API over HTTPS serves the web app, the mobile apps and, later, customers' own integrations. It is resource-based REST with a small set of named actions, so both founders' agents write endpoints the same way.

| Topic | Rule |
| --- | --- |
| Base path | `/v1`. The client portal lives under `/v1/portal`, the platform console under `/v1/platform` |
| Resources | Plural, kebab-case nouns: `/v1/shifts`, `/v1/shift-templates`, `/v1/qualification-types` |
| One record | `/v1/shifts/{id}` with the UUID, never the readable code |
| Children | One level deep at most: `/v1/sites/{id}/positions`. Deeper links use filters: `/v1/assignments?shiftId=` |
| Reads and writes | `GET` reads, `POST` creates, `PATCH` changes some fields, `DELETE` archives or removes a draft. No `PUT` |
| Actions | Steps that are not plain edits are `POST` to a verb under the record: `/v1/qualifications/{id}/verify`, `/v1/invites/{id}/resend`. A publish creates a record: `POST /v1/schedule-revisions` |
| Bulk | Multi-select actions take a list in one call and succeed or fail as a whole: `POST /v1/shifts/bulk-move` |
| Versioning | Adding fields or endpoints does not change the version. Removing or renaming anything, or changing a meaning, needs `/v2` for that resource, with `/v1` kept until no supported app uses it |

## Who is calling

Every request answers three questions before any business code runs: who is this person, which company are they acting in, and are they allowed to do this here.

1. **Sign-in.** The web app uses Better Auth's session cookie (HttpOnly, Secure, SameSite=Lax). From R0-12 the browser calls the web app's own address, which passes every `/v1` call on to the API. A call that changes something is refused with `403` when its `Origin` is not the web app's, or when it has cookies and no `Origin` (`OriginGuard`, on every route). The mobile apps send the session token as `Authorization: Bearer`, kept in the phone's secure storage.
2. **Company.** Every company request carries `X-Company-Id`. The API checks the person has an active membership there, then sets the database's company setting for the request. A company the person does not belong to answers `404`, not `403`, so the API never confirms another company exists. Sign-in and the company list (`GET /v1/me/memberships`) need no company header.
3. **Permission.** Each endpoint declares one permission in a single place, as a NestJS guard decorator such as `@Requires('schedule.publish')`. The guard checks the access role against the PRD permission matrix, then the scope: a manager's sites, a client viewer's client. A record outside the caller's scope also answers `404`, and the attempt is written to `security_event`. A route that needs no company says `@SignedIn()`, and one that needs no session `@Public()`. The API does not start while a route says none of the three.

Rules that apply everywhere:

- The server decides who did something, for which company, and when. Fields such as `companyId`, `createdBy`, hours worked or a role are never taken from a request body.
- Nobody approves, corrects or overrides their own record; the service layer checks this, not the screen.
- Deactivating a membership ends that person's access to the company within 1 minute: the guard re-reads membership status at least every 60 seconds.
- Platform staff sign in separately with two-factor required, and act inside a company only through a granted support session (PRD section 17).

## Requests and responses

| Topic | Rule |
| --- | --- |
| Field names | camelCase in JSON (`startsAt`, `workerProfileId`); the database stays snake\_case and the mapping lives in one layer. That layer maps columns, not what is inside a JSON column, so keys in `company.settings` are camelCase in the database too. One exception: the label terms, below |
| Instants | ISO 8601 in UTC with a `Z`: `2027-03-28T00:30:00Z`. The server never sends local times |
| Time zone | Records tied to a place carry `timeZone` (`Europe/Dublin`); apps convert for display. Local wall-clock times appear only where the user typed them, such as template start times (`"07:00"`) |
| Days | `YYYY-MM-DD`, for calendar days such as expiry dates and pay periods |
| Ids | UUID strings. Readable codes come back as `code` for display only |
| Money | Integer minor units with a currency: `{ "amountMinor": 1550, "currency": "EUR" }` |
| Empty values | `null`, never an empty string or a missing key, for fields the record has |
| Labels | The API returns stored values; apps apply the company's labels. Server-written text (emails, SMS, PDFs, exports) applies them itself. In `settings.labels` each key is a term, such as `open_shift`. A term is a name from a fixed list, like the state `past_due`, so it is spelled the same in the database, the API and the `{L:open_shift}` tokens of NOTIFICATIONS.md, and is never converted |
| Single record | The record itself, no wrapper: `{ "id": "…", "code": "K7QX3M-SH-000482", … }` |
| Lists | `{ "data": [ … ], "nextCursor": "…" }`. `nextCursor` is null on the last page |
| Paging | Cursor-based: `?limit=50&cursor=…`. Default 50, maximum 200. No page numbers, which skip or repeat rows when the schedule changes underneath. One exception: `GET /v1/schedule` returns one site's whole period, up to six weeks, in one answer, because hours and gaps worked out from part of it would be wrong |
| Filters | Query parameters named after fields: `?siteId=…&from=2027-03-22&to=2027-03-29` |
| Sorting | `?sort=startsAt,-createdAt`; a leading minus sorts newest first. Each list states its default |
| Partial records | Lists return the fields a list screen needs; the full record comes from `GET /{id}`. No free-form field selection |

## Errors, warnings and overrides

Every error has the same shape, Problem Details (RFC 9457) as `application/problem+json`, with a stable `code` the apps switch on. The words in `title` and `detail` are for people and may change; the `code` never does.

```json
{
  "type": "https://docs.example.com/errors/rule-breach",
  "title": "This shift breaks a working-time rule",
  "status": 422,
  "code": "rule_breach",
  "detail": "Less than 11 hours' rest after the previous shift.",
  "requestId": "req_01J…",
  "issues": [
    { "rule": "min_rest_between_shifts", "severity": "block", "overridable": true, "field": "startsAt", "message": "9 hours' rest; 11 required" }
  ]
}
```

| Status | `code` | When |
| --- | --- | --- |
| 400 | `bad_request` | Body is not valid JSON or a parameter has the wrong type |
| 401 | `not_signed_in` | No session, or it has expired |
| 403 | `forbidden` | The record is in the caller's scope but their role cannot do this |
| 404 | `not_found` | No such record, or outside the caller's company or scope |
| 409 | `version_conflict` | The record changed since the caller loaded it; `current` is the record as it is now, in the shape the endpoint returns it |
| 409 | `idempotency_conflict` | The same idempotency key was reused with a different body |
| 410 | `invite_expired` | The invite was used, revoked or is past 7 days |
| 413 | `payload_too_large` | The request body is over 1 MB; files go through signed upload links, never the API body |
| 422 | `validation_failed` | Fields fail their rules; `issues` lists each field |
| 422 | `code_stopped` | An emailed code had 5 wrong tries, so even the right one is refused now. A new code has to be sent |
| 422 | `not_eligible` | The worker lacks the position, site or a required qualification |
| 422 | `rule_breach` | A working-time or company rule blocks the change |
| 426 | `app_upgrade_required` | The mobile app version is no longer supported |
| 429 | `rate_limited` | Too many requests; `Retry-After` says when to try again |
| 500 | `internal` | Something failed on our side. No detail beyond the `requestId` |
| 503 | `service_unavailable` | The API runs, but something it needs, such as the database, does not answer. Only `GET /health/ready` says this (R0-27) |

### Warnings and overrides

Rule checks (eligibility, working time, availability, minimum notice) give each finding a severity, as the PRD's rule modes set it.

- **Warning:** the change is saved. Writes that run checks return `{ "data": <record>, "warnings": [ … ] }` so the app can show them.
- **Block:** `422` with each finding in `issues`. Nothing is saved.
- **Overridable block:** a caller whose role allows overriding resends the same request with `"override": { "reason": "…" }`. The change saves, and the override and reason go to the audit log.
- **Checking without saving:** forms call the same endpoint with `?validateOnly=true` while the user types, and get the same findings without a save. It works on every write in a company, and the endpoint does nothing for it: the API undoes the transaction. It needs no `Idempotency-Key`. Any other call that asks for it gets `400`, so a check is never saved by mistake.

## Safe writes

Phones drop signal, people double-tap, and two managers edit the same rota. These four rules keep every write correct anyway.

1. **Edit conflicts.** Every editable record carries `version`. A `PATCH` must send the `version` it loaded (`saveVersion`, then `savedOrConflict`); if the record has moved on, the API answers `409 version_conflict` with the current record, and the app shows "This shift changed since you opened it" with a refresh.
2. **Retries.** Any `POST` that creates a record, sends a message, publishes or runs a bulk action requires an `Idempotency-Key` header, a UUID made by the app. The API keeps each key with its request and response for 24 hours: the same key and body get the original response back without doing the work twice; the same key with a different body, or sent to a different address, gets `409 idempotency_conflict`. An endpoint says so with `@Idempotent()`. A key belongs to one person in one company. Only an answer that succeeded is kept, so a refused call can be put right and sent again with its key. Two calls at once do the work once: the second waits for the first.
3. **Offline clock-ins.** The app creates each clock event's `id` itself (UUID version 7) and records `occurredAt` from the device. `POST /v1/clock-events` treats a repeated `id` as the same event, and the server adds `receivedAt`. What a late or out-of-order event means for the shift is decided by the PRD's attendance rules (section 9); the API only guarantees each event lands exactly once.
4. **No half-done work.** One request is one database transaction. Emails, SMS, push, calendar updates and cover waves are written as jobs in the same transaction and sent after it commits, so a failed save never sends a message and a sent message always matches saved data.

Rate limits follow PRD section 18. Every endpoint has a class, counted per person when signed in and per IP address otherwise, across all API instances. Over the limit, the answer is `429 rate_limited` with `Retry-After` in seconds. Emailed codes have limits of their own as well: 3 in 15 minutes and 10 a day for one email address, whether or not it has a login, and 20 an hour for one IP address (R0-10).

| Class | Calls allowed | For |
| --- | --- | --- |
| `auth` | 20 a minute | Sign-in, sign-up, password reset |
| `sms` | 30 an hour | Anything that sends an SMS |
| `invite` | 300 an hour | Sending and accepting invites |
| `export` | 20 an hour | Exports |
| `claim` | 20 a minute | Claiming shifts |
| `default` | 300 a minute | Every endpoint that names no class |

An endpoint names its class with `@RateLimit('export')`; the limits are in `apps/api/src/rate-limit/limits.ts`. Only `/health` and `/health/ready` have none. The IP address is read from the header `CLIENT_IP_HEADER` names, which must be one the hosting platform overwrites on every request.

## Mobile app versions

A web deploy reaches everyone at once; a phone app does not. Workers update late or never, so from Release 5 the API must keep serving app versions that are weeks or months old.

- Every app request sends `X-App-Version` and `X-App-Platform` (ios, android, web).
- The API keeps a minimum supported version per platform in configuration. Below it, every call answers `426 app_upgrade_required` and the app shows an update screen with the store link.
- A change that would break an app version still in use ships as a new endpoint or a new `/v2` resource first. The old one is removed only after the minimum supported version has moved past every app that calls it.
- Small fixes to the apps' JavaScript go out through Expo updates; anything that changes native code, permissions or the API contract needs a store release.
- Analytics records the app version on every session, so the team can see who is still on an old version before raising the minimum.

## Contracts in code

The contract is code, not a document: each endpoint's request and response are Zod schemas in `packages/contracts`, and the API, the web app and the mobile app all import them.

- **One schema per endpoint**, named after it: `CreateShiftRequest`, `ShiftResponse`, `ListShiftsQuery`. Enums such as shift states live here once and are reused by the database checks.
- **The API validates every request and response** against its schema. One decorator declares both: `@Endpoint({ params, query, body, response })` (`apps/api/src/http/endpoint.ts`). A handler takes the whole `@Body()`, `@Query()` or `@Param()`, never one field of it. A response that fails its own schema is a bug: it fails the test it happens in, and in production it is logged as an error and still sent. If its only fault is a field the schema does not declare, that field is left out.
- **Shared building blocks.** Ids, instants, days, money, the list query and the list envelope are in `packages/contracts/src/common.ts`. Every list response is made with `listResponseSchema`, which refuses a field that may be missing. A list reads and writes its cursor with `apps/api/src/http/cursor.ts`.
- **Generated reference.** An OpenAPI 3.1 document, `apps/api/openapi.json`, is generated from the Zod schemas on every build with Zod's own `z.toJSONSchema`, for reviewing pull requests and, later, for customers' integrations. It is committed, and CI fails when it is out of date. Nothing is written by hand.
- **Contract first.** An endpoint another lane depends on is merged as its schemas alone before its code (CLAUDE.md rule 3). A change to a merged schema is also its own small pull request.
- **Client portal.** `/v1/portal` has its own response schemas with an allow-list of fields: coverage and hours by site and day, and worker names only when that client's setting is on. It never reuses the internal schemas, so a new internal field can never leak to a client.
- **Platform console.** `/v1/platform` returns company-level counts and health flags, never personal data, except inside a granted support session.

## Release 1 endpoints, as examples

These show the conventions applied to Release 1; each ticket defines its own endpoints in this style, and its schemas are the final word.

| Method and path | Permission | Notes |
| --- | --- | --- |
| `POST /v1/companies` | Signed in | Sign-up: creates the company, its code and the owner membership |
| `GET /v1/me/memberships` | Signed in | The person's companies; no company header |
| `PATCH /v1/company/settings` | `company.settings` | Labels, client layer, qualifications module and other settings |
| `GET /v1/sites` | `schedule.view` | A manager gets only their own sites |
| `POST /v1/sites`; `PATCH`, `DELETE /v1/sites/{id}` | `setup.sites` | `DELETE` archives |
| `GET /v1/clients` | `schedule.view` | A manager gets only the names of their own sites' clients, without contact details |
| `POST /v1/clients`; `PATCH`, `DELETE /v1/clients/{id}` | `setup.clients` | Refused with `validation_failed` while the client layer is off |
| `GET /v1/positions` | `schedule.view` | A manager gets every position, and only their own sites among those that use it |
| `POST /v1/positions`; `PATCH`, `DELETE /v1/positions/{id}` | `setup.positions` | `DELETE` archives |
| `GET`, `POST /v1/people`; `PATCH /v1/people/{membershipId}` | `people.edit` | Membership and worker profile together |
| `POST /v1/people/{membershipId}/invites` | `people.edit` | Sends by email or SMS; `Idempotency-Key` required |
| `POST /v1/invites/accept` | Signed in | Token in the body; no company header |
| `GET /v1/qualification-types` | `schedule.view` | A manager gets every type. Hidden when the module is off |
| `POST /v1/qualification-types` | `setup.qualifications` | Hidden when the module is off |
| `POST /v1/people/{membershipId}/qualifications` | Worker for own, `people.edit` for others | A worker's upload arrives as `awaiting_check` |
| `POST /v1/qualifications/{id}/verify` | `people.edit` | Refused on one's own record |
| `GET`, `POST /v1/shift-templates` | `schedule.edit` |  |
| `GET /v1/schedule?siteId=&from=&to=` | `schedule.view` | The grid's read: people, shifts, assignments and work elsewhere. Six weeks at most, not paged |
| `GET /v1/shifts?siteId=&from=&to=` | `schedule.view` | Managers get drafts; workers use `/v1/me/schedule` |
| `POST /v1/shifts`; `PATCH`, `DELETE /v1/shifts/{id}` | `schedule.edit` | Returns `warnings`; supports `?validateOnly=true` and `override` |
| `POST /v1/shifts/bulk-move`, `/bulk-assign`, `/bulk-delete` | `schedule.edit` | All or nothing |
| `POST /v1/shifts/copy-week` | `schedule.edit` | Lists skipped shifts with reasons |
| `POST /v1/assignments`; `DELETE /v1/assignments/{id}` | `schedule.edit` | Clash and eligibility checked |
| `GET /v1/schedule-revisions/preview?siteId=&from=&to=` | `schedule.publish` | The summary shown before publishing |
| `POST /v1/schedule-revisions` | `schedule.publish` | Publish; `Idempotency-Key` required |
| `POST /v1/schedule-revisions/discard` | `schedule.edit` | Reverts drafts in the period |
| `GET /v1/me/schedule?from=&to=` | Worker | Published shifts only |
| `GET /v1/me/notifications`; `POST /v1/me/notifications/{id}/read` | Signed in | Inbox |
| `POST /v1/imports`; `POST /v1/imports/{id}/preview`, `/run`, `/undo` | `people.edit` and `schedule.edit` | Import wizard |
| `GET /v1/exports/shifts.csv` | `schedule.view` | Runs as a job for large periods |
| `GET /v1/audit-events?recordType=&recordId=` | `audit.view` | Owners and admins |
