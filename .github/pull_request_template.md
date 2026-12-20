<!-- Title: <ID> short description. One ticket per pull request (CLAUDE.md, Working on a ticket). -->

## Ticket

<ID> (`docs/tickets/<ID>.md`)

## What changed

## Acceptance criteria and their tests

<!-- One line per criterion ID in the ticket. -->

- <ID>.AC1 tested by `<test file>`: <test name>

## Proposed new tickets

<!-- Anything noticed outside the ticket (CLAUDE.md rule 4), or "None". -->

## Review checklist

<!-- The reviewing founder ticks each box: the Definition of done (CLAUDE.md), then the patterns PRD 22 forbids. -->

- [ ] Every acceptance criterion in the ticket is met and has a test named with its ID
- [ ] CI green: types, lint, tests, migrations
- [ ] New tables have `company_id` and a row-level security policy
- [ ] No vendor called outside `packages/vendors`
- [ ] No new user-facing string outside resource files
- [ ] Reviewed and approved by the other founder
- [ ] Access checks done only in the app, with the API trusting the client.
- [ ] Record IDs accepted without checking they belong to the caller's company and sites.
- [ ] Service keys, admin keys or secrets in a web or mobile bundle.
- [ ] Row-level security switched off, or bypassed with a service role for convenience.
- [ ] Public file buckets, or file links that never expire.
- [ ] Trusting values computed by the client, such as hours, prices, roles or the time of a clock event.
- [ ] Accepting whole objects from a request and saving them unfiltered.
- [ ] Endpoints without rate limits, or error messages that reveal internals.
- [ ] Personal data, tokens or absence reasons written to logs.
- [ ] Packages added without checking they exist, are maintained and are the intended one.
- [ ] Duplicated logic. The eligibility rule, coverage calculation and rule checks each exist once, on the server.
