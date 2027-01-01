# Provider outage

What people see and what to do when a company we depend on is down (R0-27, OPS-03, NFR-REL-07).

## First, whatever is down

1. **Find out what is down.** Open `https://<API address>/health`, then `/health/ready`, then the web app. The
   addresses are in `environments.md`.

   | `/health` | `/health/ready` | Web app | Look at |
   | --- | --- | --- | --- |
   | No answer | No answer | No answer | Railway |
   | No answer | No answer | Opens | The API's last deploy, then Railway |
   | `200` | `503` | Opens | Neon |
   | `200` | `200` | Opens | Resend or Brevo, if messages do not arrive |

2. **Open the provider's own status page** (below). If it says nothing is wrong, suspect our last change first: roll the
   last deploy back in Railway.
3. **Post on our status page within 1 hour**, even if you do not know the cause yet.
4. **Do what the provider's part below says.** Do not change settings only to try something: most outages end by
   themselves, and a rushed change can outlast them.

## Post on our status page

NFR-REL-07: customers get the first update within 1 hour.

- **Where:** in HetrixTools, as an announcement on the status page. How, and the page's address: `alerts.md`, Uptime
  monitor and status page. It runs outside Railway, so it stays up when we are down.
- **When:** first within 1 hour, then every hour while it lasts, and once more when it is over.
- **What to say:** what does not work, what still works, and when the next update comes. Never a customer's name, and no
  guess at the cause.

First update:

> We're having a problem with {what does not work}. {What still works} still works. We're working on it. Next update by
> {time} {time zone}.

When it is over:

> {What did not work} has worked again since {time} {time zone}. We're sorry for the trouble.

The monitor sees only the API and the web app. When Resend, Brevo or R2 is down, the page still says that everything is
up, so the post is the only thing that tells customers. On staging the same is true of Neon (`alerts.md`).

## Resend

Email.

- **What users see:** no email arrives. Someone who signs in on a new device, signs up or resets a password waits for a
  code that never comes. Everyone who is signed in, or signs in on a remembered device, can work as usual.
- **What we see:** `new-error` alerts that say `Resend could not be reached` or `Resend answered 5…`. After some hours
  also `job-failed`.
- **What to do:** wait. Emails about work try again by themselves for 4 to 8 hours, then stop and show as failed. Codes
  do not: people have to ask for a new one, so say that in the post. If Resend is up and only we fail, check that our
  key and domain are still valid there.
- **Its status page:** <https://resend-status.com/>

## Brevo

SMS, from Release 1. Not in use yet.

- **What users see:** no SMS arrives. The rest works.
- **What we see:** `new-error` alerts that say `Brevo could not be reached` or `Brevo answered 5…`.
- **What to do:** wait. SMS try again by themselves for 4 to 8 hours. If a shift starts sooner, tell the
  customer's managers to phone their people. If Brevo is up, check our credit there: without any, it refuses every SMS.
- **Its status page:** <https://status.brevo.com/>

## Neon

The database. Nearly everything needs it.

- **What users see:** the web app opens, but nobody can sign in, and pages say that something went wrong on our side.
  Nothing can be saved.
- **What we see:** the `error-rate` alert, and `/health/ready` answers `503`. `/health` still answers `200`.
- **What to do:** wait, and do not restart the API: it connects again by itself. On staging, first check in Neon whether
  the free plan's hours are used up: then the database stays off until the next billing period. If data is lost or
  damaged, stop and restore it (`restore.md`). When it is back, check that `/health/ready` answers `200`,
  sign in, and look for `job-failed` alerts.
- **Its status page:** <https://neonstatus.com/>

## Railway

It runs the API, the web app and the background jobs.

- **What users see:** the web app does not open. A page that was already open says "Can’t connect." and keeps what it
  shows. Nothing can be saved, and no email or SMS goes out.
- **What we see:** the monitor's alert, `site-down`. Our own alerts stay silent, because they run on Railway too.
- **What to do:** wait, and start no deploy while Railway has trouble. When it is back, check `/health/ready` and the web
  app. Jobs that were waiting run by themselves. If Railway expects to be down for more than a day, move the API and
  the web app to another host: both are Docker images, and all their settings are in `environments.md`.
- **Its status page:** <https://status.railway.com/>

## Cloudflare R2

Files. The hourly backups go there (R0-26), and uploaded documents from Release 1. Cloudflare also runs the
DNS of `getokwa.com`.

- **What users see:** nothing, while only backups are there. Later, documents do not open or upload. If Cloudflare's DNS
  is down too, addresses on `getokwa.com` do not open.
- **What we see:** a `job-failed` alert each hour, from `database-backup`.
- **What to do:** wait. The next hour's backup runs by itself. Until then the newest copy outside Neon gets older.
- **Its status page:** <https://www.cloudflarestatus.com/>
