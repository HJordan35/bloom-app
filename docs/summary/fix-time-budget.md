# Fix — insights time budget

**Status:** 🔨 Built — awaiting review

## What happened (November 2026 Brewsletter)
The cron fired at 14:00 UTC on Dec 1 and the showcase and 11 of 12 coffee insights succeeded. Three bro runs and one coffee run stayed at `running` for hours, so `publish_report` never published the month and no push went out.

These runs had been shut down by Supabase's wall-clock limit (150s on the Free plan). That stops the worker mid-run, so the catch block that marks a run `failed` never ran. October's slowest run had taken 148s. Runs routinely take 2–2.5 minutes, so it was a matter of time.

## The fix (`supabase/functions/insights/index.ts`)
Each run's agent keeps to a budget, counted from when the worker started the run:
- **Wrap-up at 95s:** later turns offer only the submit tool (`submit_insights` / `submit_roast_insight`), and the turn's input says to hand in now. The model writes up what it has instead of searching again. A `time_up` entry in the run's `trace` marks when it happened.
- **Deadline at 140s:** the Gemini call is aborted, and no new turn starts. The run is saved as `failed` with "Out of time…", rather than sticking at `running`.
- Runs that finish under 95s don't change. The turn limit and thinking level are the same.

## You provide
- Deploy: `npx supabase functions deploy insights --no-verify-jwt --project-ref <ref>`.
- Re-run any bro or coffee without a successful November run (the retry SQL from the incident).

## Verification
- `deno check supabase/functions/insights/index.ts` passes.
- After the re-run, every November row is `succeeded` or `failed`, never left `running`. Slow runs show `time_up` in `trace` and finish under 150s (`usage.ms`).
- If a wrap-up turn fails with a Gemini 400 (it rejects the narrowed tool list), the run now records that error instead of hanging. Fall back to keeping the full tool list and relying on the note.
- The month publishes and the push arrives.

## Not in this fix
- A sweeper that retries stuck or failed runs automatically.
- Splitting a run across requests, to get past the limit entirely.
