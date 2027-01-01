# Alerts

What reaches both founders when something breaks, what it means and what to check first (R0-25).

An alert's message starts with its environment, such as `[staging]`. `look` opens that environment's logs in
Railway, and `runbook` opens the alert's entry below.

Everything passes through PostHog: errors as issues in **Error tracking**, and our own alerts as the event
`alert_raised`. `job-failed` comes for each failed job, `audit-chain` for each company, and `failed-sign-ins` at most
once an hour for each of its two thresholds. `error-rate` and `jobs-waiting` come once, and again only after the number
has been back under its threshold.
The thresholds are in `apps/api/src/alerts/thresholds.ts`, except for `new-error`, which is a setting in PostHog.

## The alerts

### new-error

- **Threshold:** the first time an error is seen, or the first time after its issue was closed.
- **Usually means:** a bug in the last deploy, or a page or job used in a way nobody tried.
- **Check first:** the issue in PostHog. `release` is the commit and `requestId` is the request. Search Railway's
  logs for `@requestId:<the id>`: they hold the rest of the request. An error of the web app has no message, because a message
  can quote what someone typed. Its type, route and script are there.

### error-rate

- **Threshold:** more than 5% of one API instance's answers in 5 minutes, and at least 10 errors.
- **Usually means:** the database cannot be reached, or the last deploy is broken.
- **Check first:** the lines with level `error` in Railway's logs, then Neon's status. If it began with a deploy,
  roll that deploy back in Railway.

### jobs-waiting

- **Threshold:** one job name with more than 100 jobs waiting for 10 minutes.
- **Usually means:** each job is slow, often because a vendor is, or far more jobs were queued than usual.
- **Check first:** the job's `Job counts` lines in the `worker` logs. If `waiting` falls, it is catching up. If
  `active` stays 0, restart `worker`.

### job-failed

- **Threshold:** 1 job that ran out of tries.
- **Usually means:** something the job needs has been down for all its tries, or the job has a bug.
- **Check first:** the job's last `Job failed` line in the `worker` logs. The failed job is kept for 7 days.
  For `database-backup`, the next hour tries again by itself. If the alerts go on, no copy is being made.

### failed-sign-ins

- **Threshold:** in 5 minutes, more than 20 failed sign-ins on the whole platform, or 10 for one email address. Tries
  refused for coming too soon count too, and so do wrong sign-in codes. Each of the two alerts at most once an hour.
- **Usually means:** somebody is guessing passwords, or trying a list of leaked ones. For one address it can also be a
  person who forgot theirs.
- **Check first:** the table `security_event` in Neon, where `event` is `sign_in` and `outcome` is not `success`. Many
  rows with one `ip_address` are one attacker. The alert and the table name no email address: the same `email_hash`
  is the same address, and `person_id` is set when it has a login. If a guess was right, a `success` follows from the
  same `ip_address`: that person needs a new password.
  Look at `event` `sign_in_code` too. A failure there came after a right password, so if it was not the person
  themselves, somebody has their password: they need a new one now.

### audit-chain

- **Threshold:** 1 entry in a company's audit log that no longer fits its chain. Checked each night at 03:00 UTC, and
  sent again each night until the chain is whole.
- **Usually means:** someone changed or removed an audit entry directly in the database. The app cannot. It can also be
  a migration that touched `audit_event` or `audit_hash`.
- **Check first:** the entry the alert names, and the one before it: one of them was changed, or one between them was
  removed. Compare them with a Neon restore from before the last quiet night. Treat it as a security incident until it
  is explained: ask who used the `app_owner` address, and do not correct the entry.

### site-down

This one comes from the uptime monitor, not from PostHog.

- **Threshold:** the API or the web app fails two checks in a row, a minute apart.
- **Usually means:** Railway is down, or the last deploy is broken.
- **Check first:** `provider-outage.md`, First, whatever is down. It says how to tell which one it is, and when to post
  on the status page.

## What sends no alert

- **A worker that is off or crashed.** Its checks run inside it, and the monitor cannot see it. On staging it is off on
  purpose (`environments.md`, The worker). Railway shows it as crashed.
- **One API instance that crashes.** The other one answers the monitor. Railway shows it, and restarts it.
- **A closed company's audit log.** Its jobs no longer run.

## Set up PostHog, once

By the Lane A founder, in the project `shift-scheduler-staging`. Both founders need an account in its
organisation, with a verified email address. Never put an address or a phone number in this repository.

1. **Keep no IP addresses.** In **Settings > Project > Privacy**, turn on **Discard client IP data**. The web app's
   reports come straight from the browser, so PostHog sees the address. It was on when checked on 23 December 2026.
2. **Slack.** Make a free Slack workspace with one private channel, `alerts`. Both founders join it, install Slack on
   their phone and turn on notifications for every message in that channel.
3. **Our alerts, to Slack.** **Destinations > New destination > Slack > Create**. Choose **Connect to Slack** and allow
   it. PostHog does not need the permission to join public channels. In Slack, add the PostHog app to the channel, or it
   cannot post there: click the channel's name, then **Agents and apps > Add agents and apps**. Back in PostHog, choose
   **Refresh channels**, then `alerts`. Under **Add event matcher**, switch the list to **Events**, type `alert_raised`
   and choose **Use event name**. Put `{event.properties.message}` in **Plain text message**, and replace **Blocks** with:

   ```json
   [
     {
       "type": "section",
       "text": {
         "type": "mrkdwn",
         "text": "{event.properties.message}\n{event.properties.look}\n{event.properties.runbook}"
       }
     }
   ]
   ```

4. **New errors, to Slack.** **Error tracking > Configuration > Alerting > New notification > Slack**, to the same
   channel: one for **Issue created**, and one for **Issue reopened**. They show the error's name and message.

   Steps 2 to 4 were done on 23 December 2026, and test messages arrived for `alert_raised` and
   **Issue created**. **Issue reopened** was not tested. The Lane B founder still has to join.

5. **Our alerts, by email.** In **Product analytics**, save a new **Trends** insight that counts `alert_raised`, grouped
   by hour. On it, **Monitor > Alerts > New alert**: more than 0, every hour. Under **E-mail**, pick both founders from
   the list. The email says only that there were alerts. Their text is in Slack.
6. **New errors, by email.** The same, with an insight that counts `$exception`. It counts every error, not only new
   ones. PostHog's own alert for a new error cannot send email.

   Steps 5 and 6 were done on 23 December 2026, for the organisation's two members. **Test delivery**, in the alert,
   emails everyone it notifies, at the address of their PostHog account. It was used for our alerts that day: the email
   reached the Lane A founder, and the other member still has to confirm. It was not used for errors, but
   the live check's emails reached the Lane A founder for both. The free plan allows 5 such alerts.

   A workflow could email each alert at once, with its text. It was not used, because the addresses have to be typed
   into it.

7. **The keys.** `POSTHOG_KEY` on `api`, `web` and `worker` in Railway: see `environments.md`, Settings.

## Live check

After staging runs and the setup above is done. Note the time, then:

```bash
curl -X POST https://<staging-api>/v1/test-error
```

It answers `500` with a `requestId`. The route exists on staging only. Within 2 minutes the error is in PostHog's
error tracking, with that request id, the commit in `release` and the company code `K7QX3M`. Both founders have it
on their phone, and by email within 15 minutes of the hour's end. In Railway's log view, the request's lines show
their level and message. Search there for `@requestId:<the id>`: the id alone finds nothing.

PostHog's lists can take 3 minutes to show the error. The button in the Slack message opens it sooner.

PostHog alerts once for each new error, so close the issue before you try again.

Then check our own alerts: 20 test errors in a row give one of the API's two instances at least 10, so `error-rate`
reaches both founders.

```bash
for i in $(seq 20); do curl -s -o /dev/null -X POST https://<staging-api>/v1/test-error; done
```

| Check | Date | Result |
| --- | --- | --- |
| AC1 in PostHog within 2 minutes, with its id, version and company | 23 December 2026 | Partly. The issue was open and in Slack within 40 seconds. Its id, version and company were right, but could not be read yet after 2 minutes. They could after 3 |
| AC1 both founders alerted, by phone and by email | 23 December 2026 | Partly. It reached the Slack channel, and the Lane A founder by email. Waiting: both phones, the Lane B founder's email, and the Lane B founder joining Slack |
| AC6 `error-rate` reaches both founders, labelled `[staging]` | 23 December 2026 | Partly. Each of the two instances sent one to the Slack channel, with the label, the threshold and both links. The Lane A founder had the email. Waiting: as above |
| AC7 the lines show in Railway's log view | 23 December 2026 | Passed for the API. The worker is off |

## Uptime monitor and status page

A service outside Railway checks the API and the web app every minute, alerts both founders, and shows customers a
public status page (R0-27).

The tool is [HetrixTools](https://hetrixtools.com/uptime-monitor/), on its free plan, picked by the Lane A founder on
31 December 2026 and set up on 1 January 2027. **The status page is <https://status.getokwa.com>.**

**Log in to HetrixTools at least once every 90 days.** The free plan asks for it. Put a reminder every 2 months in both
founders' calendars: a monitor that has stopped raises no alert.

| Checks | Staging | Production, once it exists |
| --- | --- | --- |
| API | `https://api-staging.getokwa.com/health`, must answer `200` | `https://<API address>/health/ready`, must answer `200` |
| Web app | `https://web-staging.getokwa.com/`, must answer `200` | `https://<web address>/`, must answer `200` |

**Never point a staging check at `/health/ready`.** It asks the database, so a check every minute would keep Neon awake.
The free plan's 100 hours would last about 17 days, and then Neon turns the database off. So on staging the monitor does
not notice a database that is down, but the `error-rate` alert does, as soon as people use the API.

Railway's own health check stays on `/health` too, in every environment. Railway goes on asking after a deploy and
restarts what fails, so `/health/ready` there would restart a working API whenever the database is down.

In production the monitor must also notice a worker that has stopped. The ticket that creates production decides how.

**How it is set up**, in the Lane A founder's account. To do it again:

1. Create a free account.
2. **Slack.** Add Slack's **Incoming Webhooks** to the private channel `alerts` and copy its webhook URL. It is a secret:
   anyone who has it can post there. Slack calls this kind of webhook legacy and may remove it one day.
3. **Contact Lists**, `Default Contact`. Under **Slack / Discord / Mattermost / RocketChat**, paste the webhook URL and
   enter `#alerts`. The free plan takes one email address, the Lane A founder's. **The Lane B founder is alerted only
   through Slack**, so both founders keep Slack on their phone, with notifications on for every message in `alerts`.
4. **Uptime Monitors > Add Monitor > Website**, one for each staging check in the table, called "API" and "Web app". Check
   every **1 minute** from Amsterdam, London, Frankfurt and Warsaw, time out after 10 seconds, try 3 times, accept only
   `200`, alert after **1 minute**, and keep the target private. HetrixTools refuses `up.railway.app` addresses, so
   staging has its own on `getokwa.com` (`environments.md`).
5. **Status Pages > Create Status Page**, named Okwa, type Uptime, with both monitors.
6. **The page's own address.** In Cloudflare, a `CNAME` from `status` to `reports.hetrixtools.com`, **DNS only**. In
   HetrixTools, **Account > White Label > Add White Label Domain**. It demands a logo, a favicon and a website link. We
   have no logo yet, so both pictures are the plain name. Then, in the status page's **Actions** menu, **Set White Label
   landing page**. The free plan keeps HetrixTools' name in the page's title and footer.
7. Do the live checks.

**Post an update:** in HetrixTools, open the status page's **Actions** menu and
[add an announcement](https://docs.hetrixtools.com/add-an-announcement-to-your-bulk-reports/). Pick what is affected.
What to write, and when: `provider-outage.md`, Post on our status page.

**Live checks.**

1. **The page is live (AC1).** Open the status page in a private window, signed in to nothing. It shows both as up.
2. **A stopped API (AC2).** Note the time. In Railway, `api` > **Deployments**, remove the active deployment. Both
   founders have the alert within 3 minutes, and the status page shows the API as down. Then redeploy it. The alert is
   cleared for both, and the page shows it as up.
3. **A committed key (AC4).** On a new branch that is never merged, commit a made-up key and open a pull request. The
   check `secret-scan` fails, and its log does not show the key. Close the pull request and delete the branch.

| Check | Date | Result |
| --- | --- | --- |
| R0-27.AC1 the status page is live | 1 January 2027 | Passed. Opened signed in to nothing, it shows the API and the web app as up, by name only |
| R0-27.AC2 a stopped API alerts both founders within 3 minutes | 1 January 2027 | Passed. Both founders got it in the Slack channel `alerts`, and both phones showed it. It came about 2 minutes 25 seconds after the API stopped, and the page showed it down. About a minute after the API answered again, Slack said it was up and the page showed it up. |
| R0-27.AC4 a committed key fails CI | 31 December 2026 | Passed. `secret-scan` found the made-up key and failed, and its log does not show it: [the pull request](https://github.com/ShiftSchedule2026/Shift-Scheduler/pull/81), closed and never merged |
