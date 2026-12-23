# Alerts

What reaches both founders when something breaks, what it means and what to check first (R0-25).

An alert's message starts with its environment, such as `[staging]`. `look` opens that environment's logs in
Railway, and `runbook` opens the alert's entry below.

Everything passes through PostHog: errors as issues in **Error tracking**, and our own alerts as the event
`alert_raised`. `job-failed` comes for each failed job. `error-rate` and `jobs-waiting` come once, and again only after
the number has been back under its threshold.
The thresholds are in `apps/api/src/alerts/thresholds.ts`, except for `new-error`, which is a setting in PostHog.

## The alerts

### new-error

- **Threshold:** the first time an error is seen, or the first time after its issue was closed.
- **Usually means:** a bug in the last deploy, or a page or job used in a way nobody tried.
- **Check first:** the issue in PostHog. `release` is the commit and `requestId` is the request. Search Railway's
  logs for that id: they hold the rest of the request. An error of the web app has no message, because a message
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

## What sends no alert

- **A worker that is off.** Its checks run inside it. On staging it is off on purpose (`environments.md`, The
  worker). R0-27's monitor watches the API and the web app from outside.
- **An API or worker that crashes or does not start.** Railway shows it as crashed.
- **Failed sign-ins**, until R0-09, and **a break in the audit log**, until R0-19. Each adds its alert here.

## Set up PostHog, once

By the Lane A founder, in the project `shift-scheduler-staging`. Both founders need an account in its
organisation, with a verified email address. Never put an address or a phone number in this repository.

1. **Keep no IP addresses.** In the project's settings, turn on discarding client IP data. The web app's
   reports come straight from the browser, so PostHog sees the address.
2. **WhatsApp.** Follow "Set up WhatsApp, once" below. It gives the web address, the token and the template for the next
   two steps. WhatsApp sends to one person at a time, so each of those steps is done twice, once for each founder.
3. **Our alerts, to WhatsApp.** Add a webhook destination for the event `alert_raised`, with the request below. Its two
   values are `{event.properties.message}` and `{event.properties.look}`.
4. **New errors, to WhatsApp.** **Error tracking > Alerts**: when an issue is created, and when one is reopened, call the
   same web address with the same request. PostHog's documentation does not say whether this alert's request can be
   changed. If it cannot, add a webhook destination for the event `$exception` instead, and limit it in its trigger
   options to once a day for each `$issue_name`. Its values are `{event.properties.$issue_name}` and the address of
   PostHog's error tracking page.
5. **Our alerts, by email.** Add a workflow that starts on each `alert_raised` and emails both founders with the same
   text. PostHog's test sender reaches members of the organisation without a domain of our own. If the free plan
   refuses it, use an insight that counts `alert_raised`, with an hourly alert by email when it is more than 0.
6. **New errors, by email.** An insight that counts `$exception`, with an hourly alert by email when it is more than 0.
   PostHog's own alert for a new error cannot send email.
7. **The keys.** `POSTHOG_KEY` on `api`, `web` and `worker` in Railway: see `environments.md`, Settings.

## Set up WhatsApp, once

PostHog calls Meta's WhatsApp Cloud API itself, so our code and Railway hold nothing for it. The token and both phone
numbers stay in Meta and PostHog: never put them in this repository, a chat or a screenshot.

1. On `developers.facebook.com`, create an app with WhatsApp. Meta gives it a test phone number to send from, which
   needs no payment method. Your own numbers only receive. A number already used in the WhatsApp app cannot send.
2. Add both founders' numbers as recipients, and send each the sample message from the app's WhatsApp setup page.
3. Create a **utility** template named `founder_alert`, in English, with this text. Meta can take a day to approve it.

   ```text
   Shift Scheduler alert: {{1}}
   Where to look: {{2}}
   The runbook says what to check first.
   ```

4. In Meta's **Business settings > System users**, make a token with `whatsapp_business_messaging`,
   `whatsapp_business_management` and `business_management`. If it must have an end date, put that date in both
   founders' calendars: **when the token ends, WhatsApp alerts stop without a word**, and only the emails still come.
5. In PostHog, the request is a `POST` to `https://graph.facebook.com/v27.0/<phone number id>/messages`, with the header
   `Authorization: Bearer <token>`, marked as a secret, and this body:

   ```json
   {
     "messaging_product": "whatsapp",
     "to": "<founder's number>",
     "type": "template",
     "template": {
       "name": "founder_alert",
       "language": { "code": "en" },
       "components": [
         {
           "type": "body",
           "parameters": [
             { "type": "text", "text": "{event.properties.message}" },
             { "type": "text", "text": "{event.properties.look}" }
           ]
         }
       ]
     }
   }
   ```

Meta's documentation does not say how long the test number lasts, or that it takes a template of our own. If it does not,
register a spare number in its place: one that can get a call or an SMS and is not used in WhatsApp.

## Live check

After staging runs and the setup above is done. Note the time, then:

```bash
curl -X POST https://<staging-api>/v1/test-error
```

It answers `500` with a `requestId`. The route exists on staging only. Within 2 minutes the error is in PostHog's
error tracking, with that request id, the commit in `release` and the company code `K7QX3M`. Both founders have it
on their phone, and by email within the hour. In Railway's log view, the request's lines show their level and
message, and searching for the request id finds them.

PostHog alerts once for each new error, so close the issue before you try again.

Then check our own alerts: 20 test errors in a row give one of the API's two instances at least 10, so `error-rate`
reaches both founders.

```bash
for i in $(seq 20); do curl -s -o /dev/null -X POST https://<staging-api>/v1/test-error; done
```

| Check | Date | Result |
| --- | --- | --- |
| AC1 in PostHog within 2 minutes, with its id, version and company | | Waiting |
| AC1 both founders alerted, by phone and by email | | Waiting |
| AC6 `error-rate` reaches both founders, labelled `[staging]` | | Waiting |
| AC7 the lines show in Railway's log view | | Waiting |
