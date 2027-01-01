# Key rotation

Every secret the product has, and how to replace each one (R0-27, NFR-SEC-09, OPS-03). It covers staging. Production
gets the same list, with its own values, when it is created.

Never paste a secret into a chat, a ticket, a screenshot or a file in this repository.

## When

- **Once a year**, all of them. Next: December 2027.
- **When someone with access leaves**, all of them, on the same day. First take away their access (Accounts, below).
- **When a secret may have been seen** by anyone it was not meant for: that one, at once. If it is in a commit, removing
  the commit is not enough, because copies stay. Rotate it.

## Every secret

Change one, check it, then change the next. Railway collects changes and applies them only when you press **Deploy**.

| Secret | Where it lives | Who can rotate it | How | Restart |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Railway, `api` > **Variables**, and on `worker` while it is on. It holds the password of `app_api` | Lane A founder | Database passwords, below | Deploy `api`, and `worker` if it is on |
| `DATABASE_AUTH_URL` | Railway, `api` > **Variables**. It holds the password of `app_auth` | Lane A founder | Database passwords, below | Deploy `api` |
| `DATABASE_MIGRATE_URL` | GitHub, **Settings > Environments > staging**. It holds the password of `app_owner`. Never on Railway | Lane A founder | Database passwords, below | Nothing. The next merge to `main` uses it |
| The password of `neondb_owner`, Neon's own administrator | Neon only. Copied from there for a moment, to set up a database | Lane A founder | Neon: branch `staging` > **Roles** > `neondb_owner` > **Reset password**. Copy it nowhere | Nothing |
| `BETTER_AUTH_SECRET` | Railway, `api` > **Variables** | Lane A founder | Make one with `openssl rand -base64 32` and replace the value. It signs everyone out, ends every code sent before it and forgets every remembered device, so do it when few people work | Deploy `api` |
| `RESEND_API_KEY` | Railway, `api` and `worker` > **Variables** | Lane A founder | Resend: create a key with sending access only. Replace it on both services, deploy, send the test message (`environments.md`, Email and SMS), then delete the old key | Deploy `api`, and `worker` if it is on |
| `RESEND_WEBHOOK_SECRET` | Railway, `api` > **Variables** | Lane A founder | Resend: add a second webhook with the same address and events. Replace the value with its signing secret, deploy, then delete the old webhook | Deploy `api` |
| `BREVO_API_KEY` | Railway, `worker` > **Variables**. Not created yet | Lane A founder | Brevo: create a key, replace it, deploy, then delete the old key | Deploy `worker`, if it is on |
| `BREVO_WEBHOOK_TOKEN` | Railway, `api` > **Variables**. Not created yet | Lane A founder | Make up a long random token. Replace it here and in Brevo's webhook, one right after the other | Deploy `api` |
| `RESEND_FULL_ACCESS_KEY` | Nowhere. Made for one check, then deleted | Lane A founder | Resend: check that no key with full access is left | Nothing |
| `BACKUP_DATABASE_URL` | Railway, `worker` > **Variables**. It holds the password of `app_backup`, which can read every company | Lane A founder | Database passwords, below. Then make a backup by hand (`restore.md`, Run it now) | Deploy `worker`, if it is on |
| `BACKUP_ENCRYPTION_KEY` | Railway, `worker` > **Variables**, and a copy in the founders' password manager | Lane A founder | Make one with `openssl rand -base64 32`, replace the value, save it in the password manager too, and make a backup by hand. **Keep the old key in the password manager for 35 days**, with its dates: the backups made with it cannot be read without it. Write the date of the change under Record | Deploy `worker`, if it is on |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Railway, `worker` > **Variables** | Lane A founder | Cloudflare: create a second token for the same bucket (`environments.md`, Backups). Replace both values, deploy, make a backup by hand, then delete the old token | Deploy `worker`, if it is on |
| The webhook URL of the Slack channel `alerts` | HetrixTools, **Contact Lists** > `Default Contact`. Anyone who has it can post in the channel | Lane A founder | Slack: add a second Incoming Webhooks integration to the channel. Paste its URL in HetrixTools, press **Send test notification**, then remove the old integration | Nothing |
| `SEED_PASSWORD`, the private password of the test people on staging | Where both founders agreed to keep it, never here | Either founder | `pnpm db:seed` never changes a login that is already there. Reset the password of each login, by email | Nothing |

### Database passwords

The API cannot open new connections between steps 2 and 4, so people see errors for a few minutes. Do it when few
people work.

1. In Railway or GitHub, open the variable, ready to edit.
2. In Neon, open the project, choose the branch `staging`, then **Roles**. On the role (`app_api`, `app_auth`,
   `app_backup` or `app_owner`) choose **Reset password** and copy the new one. The role keeps its rights.
3. In the address, replace only the password: the part between the second `:` and the `@`. Keep the host as it is.
4. Save it and restart what the table says. For `app_api`, change `worker` too if it is on.
5. Check it: `https://<API address>/health/ready` answers `{"status":"ok"}`, which proves `app_api`. A sign-in proves
   `app_auth`. The job `migrate-staging` of the next merge proves `app_owner`: if it fails, nothing is deployed.
6. If the old password may have been seen, restart the branch's compute in Neon. Until then, connections opened with it
   stay open.

## Accounts

Whoever can open one of these accounts can read or replace its secrets.

- **When someone leaves, remove them from:** GitHub, Railway, Neon, Resend, Brevo, Cloudflare, PostHog, Slack and
  HetrixTools (`alerts.md`).
- **Then look for what outlives them:** personal access tokens and deploy keys in GitHub, API tokens and SSH keys in
  Railway, API keys in Neon, Resend, Brevo, Cloudflare and PostHog. Delete any that nobody can explain.

## Not secrets

They are on Railway beside the secrets, but need no rotation: `POSTHOG_KEY` is public, because every browser gets it.
`EMAIL_FROM_ADDRESS` and `SMS_SENDER_NAME` are on every message. `R2_ENDPOINT` and `R2_BUCKET` say where the backups
are, and open nothing without the keys.

## Record

Write down each rotation, without the value.

| Date | What | Why |
| --- | --- | --- |
| December 2026 | All were created | Staging was set up |
