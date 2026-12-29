# Seed data

`pnpm db:seed` adds the two companies of `docs/TESTING.md` (Test data) to a migrated database, with
their people and logins. The code is `packages/db/src/seed.ts`.

Everyone is made up. Emails use `example.com`, which nobody can own, and phone numbers come from the
range that the UK's regulator keeps for fiction.

## Sign in

Everyone has the same password, and a confirmed email.

Password: `lantern by the harbour`

**The password is public, so it is for a laptop and CI only.** When either database address is not on
`localhost`, `127.0.0.1` or `::1`, the seed refuses to run without two variables:

- `SEED_PASSWORD`: a private password for everyone, of at least 12 characters.
- `SEED_INBOX`: a real inbox. Each person gets an address of their own in it: with `qa@…`, Niamh Kelly's
  is `qa+niamh.kelly@…`.

On a laptop it ignores both. Never write either one down in this repository. How to seed staging:
`docs/runbooks/environments.md`, Seed staging.

The seed always refuses to run when `NODE_ENV` is `production`, or when an address points at the host in
`PRODUCTION_DATABASE_HOST`.

### Harbour Guard Security

| Name              | Email                         | Role    |
| ----------------- | ----------------------------- | ------- |
| Niamh Kelly       | niamh.kelly@example.com       | owner   |
| Declan Walsh      | declan.walsh@example.com      | admin   |
| Aoife Byrne       | aoife.byrne@example.com       | manager |
| Tomasz Nowak      | tomasz.nowak@example.com      | manager |
| Sean Murphy       | sean.murphy@example.com       | worker  |
| Priya Sharma      | priya.sharma@example.com      | worker  |
| Liam O'Connor     | liam.oconnor@example.com      | worker  |
| Chidi Okafor      | chidi.okafor@example.com      | worker  |
| Ciara Doherty     | ciara.doherty@example.com     | worker  |
| Mateusz Zielinski | mateusz.zielinski@example.com | worker  |
| Eoin Gallagher    | eoin.gallagher@example.com    | worker  |
| Blessing Eze      | blessing.eze@example.com      | worker  |
| Andrei Popescu    | andrei.popescu@example.com    | worker  |
| Sinead Brennan    | sinead.brennan@example.com    | worker  |
| Rafael Souza      | rafael.souza@example.com      | worker  |
| Conor Fitzgerald  | conor.fitzgerald@example.com  | worker  |
| Imran Hussain     | imran.hussain@example.com     | worker  |
| Orla Keane        | orla.keane@example.com        | worker  |

### Meadowbrook Care

| Name             | Email                        | Role    |
| ---------------- | ---------------------------- | ------- |
| Margaret Hughes  | margaret.hughes@example.com  | owner   |
| Grace Adeyemi    | grace.adeyemi@example.com    | manager |
| Joseph Mensah    | joseph.mensah@example.com    | worker  |
| Fatima Begum     | fatima.begum@example.com     | worker  |
| Chidi Okafor     | chidi.okafor@example.com     | worker  |
| Emily Carter     | emily.carter@example.com     | worker  |
| Maricel Santos   | maricel.santos@example.com   | worker  |
| Owen Griffiths   | owen.griffiths@example.com   | worker  |
| Anjali Nair      | anjali.nair@example.com      | worker  |
| Tendai Moyo      | tendai.moyo@example.com      | worker  |
| Hannah Whitfield | hannah.whitfield@example.com | worker  |
| Kwame Boateng    | kwame.boateng@example.com    | worker  |

Chidi Okafor works for both: one login, and a profile with its own phone number in each company.
Helen Doyle, client viewer at Harbour Guard, waits for the client table (R1-04).

## Run it again

A second run adds what is missing and changes nothing else, so it does not undo a changed password or
name. To start again, delete the local database with `docker compose down -v`, then start, migrate and
seed it.

If it stops on `person_email_unique`, someone signed up by hand with a seed person's address. Start
again as above.

## In a test

```ts
import { seed, seedDatabase } from '@app/db/seed';

await seedDatabase(database.env); // from createTestDatabase
await withCompany(seed.as('Aoife Byrne'), (tx) => tx.select().from(membership));
seed.as('Chidi Okafor', 'Meadowbrook Care'); // works for both, so say which
```

`seed.as` gives the person's id, name, email and phone, their company's id and name, their
`membershipId` and `accessRole`. It reads no database and starts no session: to call the API as someone, sign in with
their `email` and `seed.password`, then enter the emailed code, because the device is new (R0-11).

## Add to it

Add rows to `packages/db/src/seed.ts`. Give each one `fixedId('<table>/<name>')` as its id and insert
only what is missing, so that a second run still adds nothing. Change the tables above when people
change: a test compares them with the database.
