# Environments

Where the product runs, how staging is set up, and the checks that only live staging can pass (R0-03).

| Environment | Web address | API address | Database | Vendors | Who can change it |
| --- | --- | --- | --- | --- | --- |
| Local | `http://localhost:3000` | `http://localhost:3001` | Postgres 18 from `compose.yaml`, seed data | Fake | Each founder, on their own machine |
| Staging | `https://web-staging.getokwa.com` | `https://api-staging.getokwa.com` | Neon project `shift-scheduler-staging`, branch `staging`, Frankfurt. Seed data only | Test | Code: both founders, by merging to `main`. Settings: the Lane A founder, who owns the Railway and Neon accounts |
| Production | Not created yet: before the first pilot, in its own ticket | Not created yet | Its own Neon project. Never copied to the others (OPS-04) | Real | Both founders, by merging; no change by hand (NFR-MNT-03) |

## How a change reaches staging

1. A merge to `main` starts CI. Its last job, `migrate-staging`, migrates the staging database.
2. Railway waits for the whole run, then builds and deploys `main`. If any job fails, it deploys nothing.
3. A new version takes calls only once its health check passes. Until then the old one serves.

After a failed run, fix it with a new merge, or re-run the failed job. If Railway does not deploy after
a re-run, open the service in Railway, press Cmd + K and choose **Deploy Latest Commit**.

Railway ignores a cancelled run when another GitHub workflow passed on the same commit, and Dependabot's
updates count as one. So do not cancel a run on `main`: the code could deploy without its migration.

## Settings

Railway's settings are in `.railway/railway.ts`. Railway does not read the file by itself. After a change
is merged, the Lane A founder runs `railway config apply` on `main`, reads the list of changes and confirms.

Each app checks its variables when it starts, and stops with the name of any that is missing or wrong.

| Variable | App | Where staging's value is |
| --- | --- | --- |
| `PORT` | Both | `.railway/railway.ts` |
| `WEB_ORIGINS` | API, worker | `.railway/railway.ts`: the web app's address. The links in messages open it. The worker needs it once `RESEND_API_KEY` is set |
| `CLIENT_IP_HEADER` | API | `.railway/railway.ts`: `x-real-ip` |
| `NEXT_PUBLIC_API_URL` | Web | `.railway/railway.ts`: the API's address. Written into the app when it is built, so a change needs a new deploy |
| `CATALOGUE_ENABLED` | Web | Not set |
| `VENDOR_MODE` | All | Not set. `fake` keeps everything meant for a vendor in memory |
| `POSTHOG_KEY` | All | Railway, `api`, `web` and `worker` services, Variables, set by hand. Public, not a secret. Until it is set, events, flags, error reports and alerts are fake (R0-28, Live checks; `alerts.md`) |
| `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | API, worker | Railway, both services, set by hand. The key is a secret. Until it is set, emails are fake: see Email and SMS |
| `BREVO_API_KEY`, `SMS_SENDER_NAME` | Worker | Railway, `worker`, set by hand. The key is a secret. Until it is set, SMS are fake |
| `RESEND_WEBHOOK_SECRET`, `BREVO_WEBHOOK_TOKEN` | API | Railway, `api`, set by hand. Secret. Without one, that provider's delivery reports are answered `401` |
| `RESEND_FULL_ACCESS_KEY` | None | Never on Railway or in a file. Typed in for one check, then deleted: see Email and SMS |
| `OUTBOX_PORT` | API, worker | Not set. For local runs: see Email and SMS |
| `RAILWAY_ENVIRONMENT_NAME` | All | Set by Railway itself. The API's test error (`alerts.md`) and the test message (Email and SMS) work only where it is `staging` |
| `RAILWAY_GIT_COMMIT_SHA`, `RAILWAY_PROJECT_ID`, `RAILWAY_ENVIRONMENT_ID` | All | Set by Railway itself. The version in error reports, and the link in alerts |
| `DATABASE_URL` | API, worker | Railway, `api` service, Variables. Secret. On `worker` only while testing jobs: see The worker |
| `DATABASE_AUTH_URL` | API | Railway, `api` service, Variables. Secret. Must sign in as `app_auth` |
| `BETTER_AUTH_SECRET` | API | Railway, `api` service, Variables, set by hand. Secret, at least 32 characters: `openssl rand -base64 32`. Another one for each environment. A new one signs everyone out and ends every code sent before it |
| `BACKUP_DATABASE_URL` | Worker | Railway, `worker`, set by hand. Secret. Must sign in as `app_backup`, which reads every company: the API refuses to start with it. See Backups |
| `BACKUP_ENCRYPTION_KEY` | Worker | Railway, `worker`, set by hand. Secret: `openssl rand -base64 32`. Without it no backup can be read again, so the founders' password manager has a copy |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Worker | Railway, `worker`, set by hand. Secret |
| `R2_ENDPOINT`, `R2_BUCKET` | Worker | Railway, `worker`, set by hand. Not secret. The address must be the one for the EU |
| `RESTORE_DATABASE_URL` | None | Never on Railway or in a file. Typed in for one restore: `restore.md` |
| `PRODUCTION_DATABASE_HOST` | None | Not on Railway. The host name of production's database, in `.env` on each laptop once production exists: `pnpm db:seed` refuses it (R0-08) |
| `SEED_PASSWORD`, `SEED_INBOX` | None | Never on Railway or in a file. Typed in for one run of `pnpm db:seed`: see Seed staging |
| `NODE_ENV` | All | Not set on Railway: the Docker images set `production`, on staging too. `pnpm db:seed` refuses to run with it |
| `DATABASE_MIGRATE_URL` | CI only | GitHub, environment `staging`. Secret. Never on Railway: the API refuses to start with it |

Set these by hand: the domains on `api` and `web`, and automatic deploys off on `worker`.

**Staging's addresses** are custom domains since 1 January 2027, because the uptime monitor refuses `up.railway.app`
(`alerts.md`). Each one is added in Railway under **Settings > Networking**, port 8080, and needs the two records Railway
shows, a `CNAME` and a `TXT`, in Cloudflare. Keep the `CNAME` **DNS only**: through Cloudflare's proxy, the API would
count every caller as the same few addresses. The generated `up.railway.app` addresses still answer, but use the new
ones: `RAILWAY_PUBLIC_DOMAIN` now gives those, so the API refuses the web app's calls from the old address.

Read the list before you confirm. A setting made by hand that the file leaves out shows as `→ null`: applying turns
it off. Say no, and add it to the file first. **Wait for CI** (`checkSuites`) was one until 25 December 2026.

## The worker

`worker` runs the background jobs (R0-20): the API's image, started with `node dist/worker.js`. Keep it off on
staging except while testing jobs. It asks the database for work every 2 seconds, so Neon never sleeps, and the free
plan's 100 CU-hours would last about 17 days. After that Neon suspends the database until the next billing period.

While it is off, the API still queues jobs. They wait up to 14 days and run when it is next on.

- **Set up, once**, after `railway config apply` has created it: `worker` > **Settings > Source**, disable automatic
  deploys. Its first deploy fails because `DATABASE_URL` is missing. That is expected.
- **Turn it on:** add `DATABASE_URL`, the same value as on `api`, under `worker` > **Variables**, or
  `${{api.DATABASE_URL}}`, which points at it without copying the secret. Then open `worker`,
  press Cmd + K and choose **Deploy Latest Commit**. Its log says `Worker started`, then the job counts every minute.
  With `POSTHOG_KEY` set too, it also reports errors and raises job alerts (`alerts.md`).
- **Turn it off:** remove the deployment, then delete `DATABASE_URL` from `worker`. Without the address no later
  deploy can wake the database.

## Backups

The worker stores an encrypted copy of the database in Cloudflare R2 every night (R0-26). How it works, and how to
restore one: `restore.md`. Until all six settings are there, the job fails each night and alerts.

**Set up, once for each environment**, by the Lane A founder:

1. **The bucket.** In Cloudflare, **R2 object storage > Create bucket**, named `okwa-backups-staging`. Under the
   location, choose to **specify a jurisdiction: European Union**. It cannot be changed later. Leave public access off.
2. **Its keys.** On R2's overview, **API Tokens > Manage > Create Account API token**: **Object Read & Write**, for this
   bucket only. Cloudflare shows the two keys once. Put them on `worker` as `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`.
3. **Its address.** On `worker`, `R2_BUCKET` is the bucket's name and `R2_ENDPOINT` is
   `https://<account id>.eu.r2.cloudflarestorage.com`.
4. **The encryption key.** Make one with `openssl rand -base64 32` and put it on `worker` as `BACKUP_ENCRYPTION_KEY`.
   **Save the same key in the founders' password manager**, with the environment and today's date. If Railway is ever lost,
   that copy is the only way to read the backups.
5. **The database address.** Make the role `app_backup` (`restore.md`, The nightly backup). In Neon press **Connect**,
   choose that role, and turn **Connection pooling** off. In the address, change `sslmode=require` to
   `sslmode=verify-full`. Put it on `worker` as `BACKUP_DATABASE_URL`.
6. Turn the worker on (above), then make the first backup by hand (`restore.md`, Run it now).

**In production also protect the database**, before the first customer's data is in it (PRD D48). Staging cannot: Neon's
free plan has no protected branches.

1. In Neon, put the project on the **Launch** plan and set a spending limit. Set the restore window to 7 days
   (`restore.md`, Neon's restore window).
2. In **Branches**, open production's branch and press **Protect**, or choose **Set as protected** in its **⋮** menu. Neon
   then refuses to delete the branch or its project.
3. Turn on two-step sign-in for every account that can open the project, if Neon offers it, and take admin access away
   from anyone who does not need it.
4. Try to delete the branch. Neon must refuse.

A branch made from a protected one gets new passwords: `restore.md`, Switch to the restored database, allows for that.

## Email and SMS

`sendEmail` and `sendSms` (R0-21) are fake until their key is set, or while `VENDOR_MODE` is `fake`.

**Local runs.** Open `http://127.0.0.1:3002` for every email and SMS the API sent since it started, and
`http://127.0.0.1:3003` for the worker's. Nothing is really sent.

**Resend**, by the Lane A founder. Done on 29 December 2026 for `getokwa.com`, in Resend's Ireland region.
`EMAIL_FROM_ADDRESS` is `notifications@getokwa.com`.

1. Verify the domain, and turn open and click tracking off in its settings.
2. Create a key with sending access only. Set it and `EMAIL_FROM_ADDRESS` on `api` and `worker`.
3. Add a webhook to `https://<API address>/v1/webhooks/resend` with the events `email.delivered`, `email.bounced`,
   `email.failed` and `email.suppressed`. Set its signing secret on `api` as `RESEND_WEBHOOK_SECRET`.
4. Check the tracking settings, now and after any change to the domain. Only a key with full access can read them, so
   create one for this check. Run `pnpm build`, then this in zsh, the Mac's own shell. It asks for the key, so the key is
   never saved in a file or in the shell's history:

   ```bash
   read -rs "KEY?Paste the key, then press Enter: " && RESEND_FULL_ACCESS_KEY="$KEY" EMAIL_FROM_ADDRESS=notifications@getokwa.com node packages/vendors/dist/check-email-domain.js; unset KEY
   ```

   It says that both are off, or which one to turn off. Then delete that key in Resend.

**Check the whole pipeline** (R0-22.AC10, the exit check of epic 0.6). It needs steps 1 to 3 above, the worker's
`WEB_ORIGINS` (`railway config apply`), the worker on (The worker, above), and an SSH key that Railway knows. Without
one, create it with `ssh-keygen -t ed25519`, then run `railway ssh keys add`.

1. From the repository's folder, send the internal test message to your own address:

   ```bash
   railway ssh --service worker node dist/notifications/send-test-message.js <your address>
   ```

   It makes a company for this check on staging, with your address on one person, and keeps both for the next time.
2. The email arrives within a minute, from "Harbour Guard Security via Okwa" at `EMAIL_FROM_ADDRESS`. Read
   it on a phone too.
3. In Neon, on the `staging` branch, the newest row of `notification` says `delivered`:

   ```sql
   select state, error, sent_at from notification order by created_at desc limit 1;
   ```

   `sent` means that Resend's webhook has not arrived: check step 3 of Resend. `queued` means that the worker is off.
4. Turn the worker off again.

**Brevo**, before the first real SMS in Release 1. Not tried yet: it needs the account and Brevo's written answer
(SCOPE.md, Release 0 checklist).

1. Create an API key. Set it and `SMS_SENDER_NAME` on `worker`.
2. Make up a long random token and set it on `api` as `BREVO_WEBHOOK_TOKEN`.
3. Create a webhook with [Brevo's API](https://developers.brevo.com/reference/create-webhook): type `transactional`,
   channel `sms`, address `https://<API address>/v1/webhooks/brevo`, and that token as its `bearer` authentication. It
   must send the delivered, soft bounce, hard bounce, rejected and blacklisted events. Brevo's page does not say which
   event names SMS takes, nor whether it repeats a report we missed, so check both with a first real SMS.

**What the limits do.** A company can send 100 SMS in any 24 hours, to UK and Irish mobiles only. Past that `sendSms`
refuses. The numbers and prices are in `packages/vendors/src/sms-rules.ts`: check the prices against Brevo's bill.

## Set up staging, once

Done on 23 December 2026: the API and the web app run, and the worker is off.

Never paste a password or a database address into a chat, a ticket or a screenshot.

**1. Database roles.** In Neon, open the project, choose the `staging` branch, click **Connect**, pick the role
`neondb_owner` and copy the address. Then run this and paste it in; it stays hidden:

```bash
pnpm db:setup staging
```

It creates the three roles, migrates the database and writes their addresses to `.env.staging`, which git
ignores. If it fails, run it again: it keeps the same passwords.

**2. GitHub.** In the repository's **Settings > Environments**, create `staging`. Under **Deployment branches and
tags** choose **Selected branches and tags** and add `main`. The secret is added in the first live check.

**3. Railway's command-line tool.** In the repository's folder:

```bash
brew install railway
```

```bash
railway login
```

```bash
railway link
```

Choose the project `shift-scheduler-staging` and the environment `staging`. Before the next step, connect GitHub
in Railway and give its GitHub app access to this repository only.

```bash
railway config apply
```

It creates the services `api`, `worker` and `web`. The first deploys fail, because the next step is missing.

**4. Railway's website.** Railway collects changes and applies them only when you press **Deploy**.

- `api` > **Variables**: add `DATABASE_URL` and `DATABASE_AUTH_URL` from `.env.staging`, and a new `BETTER_AUTH_SECRET` (Settings, above).
- `api` and `web` > **Settings > Networking**: **Generate Domain**, port `8080`.
- `api` and `web` > **Settings > Source**: check that **Wait for CI** is on. The file sets it.
- `worker`: see The worker, above.

**5. Clean up.** After the secret is in GitHub (first live check), delete `.env.staging`.

Staging needs Railway's Hobby plan ($5 a month plus use) once the trial's 30 days or $5 run out.

## Seed staging, once

Done on 29 December 2026.

It adds the two test companies, with a private password for everyone (R0-30). A founder does it, from a laptop, in
zsh, the Mac's own shell. Both founders first agree which inbox gets the seed people's emails and where the private
password is kept. Write neither here: this repository is treated as public.

The password: 20 or more letters and digits, new, and nothing else, so that it can be pasted into the check below.
The inbox must accept `+` addresses: a message to `<name>+test@<domain>` arrives at `<name>@<domain>`.

**1. Seed.** Copy `DATABASE_URL` and `DATABASE_AUTH_URL` from Railway, `api` > **Variables**. In the repository's folder,
on an up-to-date `main` and after `pnpm install`, paste all of this at once. It asks for four things and shows none of
them, so nothing is saved in a file or in the shell's history:

```bash
(
  read -rs "api?DATABASE_URL, then Enter: "; echo
  read -rs "auth?DATABASE_AUTH_URL, then Enter: "; echo
  read -rs "password?The private password, then Enter: "; echo
  read -rs "inbox?The inbox's address, then Enter: "; echo
  DATABASE_URL="$api" DATABASE_AUTH_URL="$auth" SEED_PASSWORD="$password" SEED_INBOX="$inbox" pnpm db:seed
)
```

It ends with `The two seed companies are ready`. If it stops, the message says why. Correct that and run it again with
the same password and inbox: it adds what is missing and never changes a login that is already there.

**2. Check.** Paste this at once. It signs in as Niamh Kelly through the API, with the private password and then the
public one:

```bash
(
  site=https://web-staging.getokwa.com
  auth=https://api-staging.getokwa.com/v1/auth
  cookies=$(mktemp)
  read -rs "inbox?The inbox's address, then Enter: "; echo
  read -rs "password?The private password, then Enter: "; echo
  post() { curl -s -o /dev/null -w "$1: %{http_code}\n" -b "$cookies" -c "$cookies" -H "Origin: $site" -H 'Content-Type: application/json' --data @- "$auth/$2"; }
  login() { printf '{"email":"%s","password":"%s"}' "${inbox%@*}+niamh.kelly@${inbox#*@}" "$1"; }
  login "$password" | post 'Private password' sign-in
  read -r "code?The code from the email, then Enter: "
  printf '{"code":"%s"}' "$code" | post 'Code' sign-in/code
  login 'lantern by the harbour' | post 'Public password' sign-in
  rm -f "$cookies"
)
```

Right is `Private password: 200`, `Code: 200` and `Public password: 401`. The code reaches the inbox within a minute and
works for 10 (R0-11). If the public password answers `200`, anyone can sign in: stop and raise it.

**3. Record** the date and the result in the table under Live checks, without the inbox.

## Live checks

Watch the API while something changes. It prints every change and counts the misses:

```bash
node scripts/watch-staging.ts https://<staging-api>/health 60
```

1. **A failed run deploys nothing (AC2, AC7).** Merge R0-03 before the GitHub secret exists. `migrate-staging` fails,
   and Railway shows the deploy as skipped. Then add the secret `DATABASE_MIGRATE_URL` from `.env.staging` to the
   GitHub environment `staging`, re-run the failed job, and deploy.
2. **A merge deploys by itself (AC1).** At the next merge, note the time of the merge and the time `/health`
   answers from the new deploy: 10 minutes at most.
3. **A cancelled run deploys nothing (AC2).** Cancel the CI run of a merge that has no migration. Railway skips it.
   Then re-run it.
4. **One instance stops (AC5).** Start the watch. In Railway, `api` > **Settings > Scale**, go from 2 replicas to 1
   and press **Deploy**. No misses. Go back to 2.
5. **A bad deploy (AC6).** Start the watch for 300 seconds. In `api` > **Settings > Deploy**, change the health check
   path to `/broken` and deploy. The deploy fails and there are no misses. Change it back to `/health`.
6. **A forged address (AC10).** No endpoint counts calls before sign-in (R0-09), so check the header itself. Add a
   temporary service from the Docker image `traefik/whoami`, generate a domain on port `80`, and run:

   ```bash
   curl -s -H 'X-Real-IP: 203.0.113.9' -H 'X-Forwarded-For: 203.0.113.9' https://<temporary service>
   ```

   `X-Real-Ip` must be your own address, not `203.0.113.9`. Open the same page on a phone with Wi-Fi off: the address
   must be a different one. Then delete the service. If either fails, stop and raise it: sign-in limits
   could be dodged, or shared by everyone. The next check repeats this with real sign-in calls.
7. **Sign-in counts the real caller (R0-09, and the rest of AC10).** Each call below claims another address. The first
   20 answer `401` and the rest `429`. If all are `401`, the limit can be dodged: stop and raise it.

   ```bash
   for i in $(seq 22); do curl -s -o /dev/null -w '%{http_code}\n' -H "X-Real-IP: 203.0.113.$i" -H "X-Forwarded-For: 203.0.113.$i" -H 'Content-Type: application/json' -d "{\"email\":\"check$i@example.com\",\"password\":\"not a real password\"}" https://<staging-api>/v1/auth/sign-in; done
   ```

   Within the same minute, run it once more from another network, such as a phone's hotspot. It starts with `401`: that
   caller is counted alone. In Neon, `security_event` shows both real addresses and none that starts `203.0.113`. The
   check also raises the `failed-sign-ins` alert, which is right.

| Check | Date | Result |
| --- | --- | --- |
| AC1 a merge deploys within 10 minutes | 23 December 2026 | It deployed by itself, but took about 12.5 minutes. CI waited 8 of them for GitHub to start its jobs. Check again at a quieter time |
| AC2, AC7 a failed migration deploys nothing | | Waiting |
| AC2 a cancelled run deploys nothing | | Waiting |
| AC5 one instance stops | | Waiting |
| AC6 a bad deploy | | Waiting |
| AC10 a forged address | | Waiting |
| R0-22.AC10 a real email | 29 December 2026 | Passed. The test message left 2 seconds after it was queued and arrived. Resend's webhook moved its `notification` row to `delivered` |
| R0-21.AC9 no tracking in emails | 29 December 2026 | Passed. Open and click tracking are off for `getokwa.com` |
| R0-09 sign-in counts the real caller | 29 December 2026 | Passed. With forged addresses, 20 calls answered `401` and the rest `429`. 34 seconds after a phone's hotspot reached its limit, another network still got `401`. `security_event` holds both real addresses and no forged one |
| R0-30.AC7 staging is seeded, and only the private password signs in | 29 December 2026 | Passed. Niamh Kelly signed in with the private password (`200`) and the emailed code (`200`). The public password was refused (`401`) |
