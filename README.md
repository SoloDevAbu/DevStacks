# Next.js template

This is a Next.js template with shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```

## Weekly winner emails

The daily 03:00 UTC job (`/api/cron/badge-check`) emails last week's winners on Mondays. If any email fails, it answers 500 and `winnerEmails.failed` is above 0.

Nobody is alerted, so look on Mondays: in Cloudflare, open the `launchnests` Worker, then Settings > Trigger Events > View events. The 03:00 run shows as failed if the badge job or the directory check failed. The Worker log names which one, but only 25% of log lines are kept.

Fix the cause, then run the job again **on the same Monday, before 24:00 UTC**. In Windows PowerShell:

```powershell
$env:CRON_SECRET = [Net.NetworkCredential]::new("", (Read-Host "CRON_SECRET" -AsSecureString)).Password
Invoke-RestMethod -Method Post -Uri "https://www.launchnests.com/api/cron/badge-check" -Headers @{ Authorization = "Bearer $env:CRON_SECRET" }
Remove-Item Env:CRON_SECRET
```

The first line asks for the secret and hides what you type, so it never reaches the command history. In Bash:

```bash
read -rs CRON_SECRET
curl -X POST https://www.launchnests.com/api/cron/badge-check -H "Authorization: Bearer $CRON_SECRET"
unset CRON_SECRET
```

A `(500)` answer means something failed again. PowerShell then hides the rest of the reply, so check the Resend dashboard to see which emails went out.

- Winners who already got the email are not emailed twice: Resend ignores a repeated idempotency key for 24 hours. After that it could send again, so the job sends nothing on other days.
- A 409 `invalid_idempotent_request` in the log means that winner was already emailed and their rank or name has changed since. It counts as failed, but needs no action.
- A rerun also checks the next badges that are due, which is harmless.
