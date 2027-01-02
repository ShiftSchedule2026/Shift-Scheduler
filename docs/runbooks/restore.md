# Restore

How to get the database back, and how we know that it works (R0-26, NFR-REL-02, NFR-REL-03, OPS-03).

**Never restore over the live database.** Both ways below make a separate Neon branch. Check it there first, and only
then point the product at it.

Never paste a password, a key or a database address into a chat, a ticket or a screenshot.

## Which copy

| | Neon's own history | The nightly backup in Cloudflare R2 |
| --- | --- | --- |
| Use it when | Data was deleted or damaged, and Neon works | Neon or its project is gone, or the damage is older than Neon's history |
| How far back | Any moment in the restore window (below) | 35 days, one copy a night, made at 02:00 UTC |
| What is lost | What was saved after the moment you choose | Up to a day: everything saved since that copy |

### Neon's restore window

Checked on 1 January 2027 in Neon's own pages: [plans](https://neon.com/docs/introduction/plans) and
[history window](https://neon.com/docs/introduction/restore-window).

| Plan | Window | Used by |
| --- | --- | --- |
| Free | 6 hours, and at most 1 GB of changes | Staging, read from the project's settings on 1 January 2027 |
| Launch | 1 day, until it is set to up to 7 days | Production, once it exists, set to 7 days (`docs/tickets/R0-26.md`) |
| Scale | 1 day, until it is set to up to 30 days | |

NFR-REL-02 allows 15 minutes of lost data. The window holds every change up to now, so each of these plans covers the
last 15 minutes. That is true only while Neon itself has our data: if Neon loses it, the nightly backup is all there is,
and up to a day is lost (PRD D48).

**To set the window:** in Neon, **Settings > Postgres > History window**, then **Save**. It counts for the whole project.

## From Neon's history

1. Note the time. Work out the last moment when the data was right, in UTC.
2. In Neon, open the project, then **Branches > New branch**. The parent is the live branch, `staging`. Name it
   `restore-<date>`. Choose **Branch data and schema from a past point in time**, and set that moment.
3. Set **Auto-delete** to off if this is real. For a rehearsal, leave it at 1 day. Press **Create**.
4. On the new branch, open **SQL Editor** and look at what was lost. Check that what came after that moment is not there.
5. Note the time again, and write both in the table under Rehearsals.
6. If this is real, go on with Switch to the restored database.

## From a backup in R2

This runs inside the `worker` on Railway. It has the keys and the right version of Postgres's tools, so no key and no
customer's data reaches a laptop. You need Railway's command-line tool and an SSH key that Railway knows
(`environments.md`, Email and SMS, says how).

1. **Have the worker on**, with the settings of the backup (`environments.md`, The worker and Backups).
2. **Make the branch.** In Neon, **Branches > New branch**, parent `staging`, with its current data. Name it
   `restore-<date>`. If Neon's project is gone, make a new project with Postgres 18 in Frankfurt instead, and run
   `pnpm db:setup restore` on a laptop: it makes the roles that own the tables. Then delete `.env.restore`, but only after
   Switch to the restored database, which needs it.
3. **Copy its address.** On the new branch press **Connect**, choose the role `neondb_owner` and the database `neondb`,
   and turn **Connection pooling** off.
4. **Open a shell in the worker:** in Railway, `worker` > **Console**, or on a laptop:

   ```bash
   railway ssh --service worker
   ```

5. **Give it the address.** Paste this line first and press Enter. Then paste the address, which stays hidden, and press
   Enter again:

   ```bash
   read -rs RESTORE_DATABASE_URL; export RESTORE_DATABASE_URL
   ```

6. **Restore** the newest backup:

   ```bash
   node dist/backups/restore-backup.js
   ```

   For another night, add its date: `node dist/backups/restore-backup.js 2027-01-31`.

   It makes a second database on the branch, `restored`, and never touches the one that is there. It leaves out the
   default rights that Neon's own administrator, `cloud_admin`, sets in every database: only Neon may set them, and they
   count for none of our tables. It refuses the live
   database's address. At the end it says how long it took, and compares the number of rows of every table in the two.
7. **Read the comparison.** The branch is as new as the moment you made it, and the backup is from 02:00 UTC. So tables
   that changed since then are `DIFFERENT`. Explain each one: on a quiet staging they are only the tables of the jobs
   (`pgboss.`), sign-ins (`auth_`, `security_event`, `remembered_device`) and `rate_limit`.
   In a new project there is nothing to compare with: there, read the numbers under `restored`.
8. Type `exit`. Write the time and the result in the table under Rehearsals.
9. If this is real, go on with the next part. If not, delete the branch in Neon.

**To try again** on the same branch, first run `drop database restored` in its SQL Editor.

**If Railway is down too,** run the same image on a laptop. Build it with the command at the top of
`apps/api/Dockerfile`, start it with `docker run --rm -it api sh`, and give it each variable of `restoreEnvSchema`
(`apps/api/src/env.ts`) as in step 5. The encryption key is in the
founders' password manager. For R2, make new keys in Cloudflare (`environments.md`, Backups).

## Switch to the restored database

Only when it is real. First post on the status page (`provider-outage.md`).

1. In Railway, remove the deployments of `worker` and `api`. What people save from now on would be lost.
2. In each address, change the host to the new branch's, and keep `-pooler` in it where it was. **The passwords:** a
   branch of staging keeps them. A branch of a protected branch, as in production, gets new ones: on the new branch, reset
   the password of `app_api`, `app_auth` and `app_backup`, and put those in. After a restore from R2, change the
   database's name to `restored` too.
   Change `DATABASE_URL`, `DATABASE_AUTH_URL` and `BACKUP_DATABASE_URL` in Railway.
3. GitHub never shows `DATABASE_MIGRATE_URL`. Reset the password of `app_owner` on the new branch, and write the address
   again (`key-rotation.md`, Database passwords).
4. In a new project, every address is new: take the first three from `.env.restore`, and make the role of the backup
   again (below).
5. Deploy `api`, check that `/health/ready` answers `200`, and sign in. Then deploy `worker`.
6. Keep the damaged branch until the cause is known.

## The nightly backup

The job `nightly-backup` runs at 02:00 UTC while the worker is on. It encrypts the dump before it leaves the worker,
stores it as `<environment>/backup-<date>.dump.enc`, then deletes those over 35 days old. While backups fail, it deletes
none. Its settings: `environments.md`, Backups.

- **It worked:** the worker's log says `Backup stored`, with its `object`, `bytes` and `seconds`.
- **It failed:** it is tried 4 more times in two and a half hours. Then both founders get the alert `job-failed`.
  The log line `Job failed` says why.
- **Run it now**, for a night that was missed or to try it. A second backup of the same day replaces the first:

  ```bash
  railway ssh --service worker node dist/backups/nightly-backup.job.js
  ```

- **It has 8 minutes to read the database and 5 to upload.** Staging's 10 MB take seconds. When the database grows past
  that, the backup fails and alerts: make both limits longer, and the 15 minutes that a job may run.

**Its role in the database,** once for each Neon project. It can read every company's rows and change none. Run this in
Neon's SQL Editor, on the live branch:

```sql
create role app_backup login bypassrls;
grant pg_read_all_data to app_backup;
do $$
begin
  execute format('alter role app_backup password %L', gen_random_uuid() || '-Aa1!-' || gen_random_uuid());
end
$$;
```

The last part gives it a password that nobody sees: Neon can only reset a password that exists. Then reload **Roles**, and
take the real one from **app_backup > Reset password**, so that it is never in the editor's history.

## Live checks

1. **The nightly job (R0-26.AC1).** Leave the worker on for three nights. Each morning, Cloudflare shows a new object in
   the bucket, named with the environment and the date.
2. **The bucket is private (R0-26.AC1).** In the bucket's **Settings**, public access is off and there is no custom domain.
   Then ask for a backup without any key. Any answer but `200` is right:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://<account id>.eu.r2.cloudflarestorage.com/<bucket>/staging/backup-<date>.dump.enc
   ```

3. **Both restores (R0-26.AC6).** Follow From Neon's history and From a backup in R2, and time each.
4. **Production's plan (R0-26.AC8).** When production exists, read its window in Neon and write it under Neon's restore
   window.

| Check | Date | Result |
| --- | --- | --- |
| R0-26.AC1 a backup every night | | Waiting |
| R0-26.AC1 the bucket is private | | Waiting |
| R0-26.AC8 production's restore window | | Waiting: production does not exist yet |

## Rehearsals

Before the pilots, then every quarter (`docs/TESTING.md`).

| Date | From | Who | Time it took | Rows compared with the source |
| --- | --- | --- | --- | --- |
| | A backup in R2 (R0-26.AC6) | | | Waiting |
| | Neon's history (R0-26.AC6) | | | Waiting |
