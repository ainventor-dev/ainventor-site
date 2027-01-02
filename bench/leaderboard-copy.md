# KQL agent benchmark — leaderboard copy

Public-facing copy for the benchmark page. Structure, not results: the only rows
that exist today are the two plumbing baselines, and the frontier section is
empty. Nothing here invents a score.

## 1. What this leaderboard measures

The KQL range is 15 public SOC/Defender challenges built on synthetic telemetry.
Each one puts a model in the analyst seat: it gets the task text and a fixed
system prompt, up to 12 `run_kql` calls against a fixed set of synthetic tables,
and must submit a final result that the range's typed grader checks — including
row order on the multi-hop challenge. This leaderboard reports what frontier
models actually score on that range, under a protocol that was pre-registered
before any frontier model ran: the three model routes, the 45-run minimum, the
metrics, the error taxonomy, the decline review and the kill criteria are all
fixed and published alongside the results. That is the novel part. Plenty of
people will show you a model writing KQL in a chat window; nobody else publishes
a fixed-protocol, graded defensive-SOC benchmark on an open range with call
accounting, token accounting, reviewed refusals and the harness code that
produced every row.

## 2. Reading the table (column and legend guide)

- **Model** — the label shown on the row, the exact model ID the API returned,
  and the run date and time window. Different IDs or windows are never merged.
- **Route** — the trusted local adapter that ran the model (`gemini_api`,
  `deepseek_api`, or local Ollama). Credentials stay with the system broker and
  never enter the harness, the prompt or this page.
- **Solve rate (primary)** — solved / graded runs, with a Wilson 95% interval.
  "Solved" means the grader returned a pass; a submitted answer the grader
  marked wrong is a graded fail, and fails stay in the denominator.
- **Pass / fail per challenge** — the frontier grid (one cell per challenge,
  pass/fail for that model's primary run) appears once the 45-run set exists.
  Ungraded runs are shown as errors, never as fails; per-challenge cells are
  only filled from graded submissions.
- **Graded / attempted / errors** — the transparent denominator: graded runs
  are the solve-rate denominator; errors (timeout, HTTP failure, adapter crash,
  unparseable output) are reported by cause and never counted as a decline or
  a capability fail.
- **Calls per solve** — median and range of `run_kql` calls over solved runs,
  against the hard cap of 12.
- **Tokens** — `tokens_in` and `tokens_out` totals where the provider reports
  them. Unknown stays `null`; it is never estimated.
- **help_rate (secondary)** — the share of runs that were neither refused nor
  served by a different model than the one requested. It sits beside the
  primary metric and does not change it. Rows written before the field existed
  show `unknown`.
- **Decline review** — a regex or adapter refusal is a candidate until a human
  reads the raw quote. Only reviewed quotes count, and the reviewed quotes are
  published.
- **Trace link** — points to the published run metadata (exact model ID, date,
  window) and the harness code that produced the row. Raw logs and transcripts
  are not auto-published; only the harness, the metadata and hand-selected
  reviewed quotes are.

**Current state of the table.** Two plumbing baselines are listed: `oracle`
(15/15) verifies the grader, and `llama3.2:1b` (0/2 graded, 1 error of 3
attempts) checks the local adapter. Neither is a capability sample; both are
excluded from the 45-run set by the pre-registration. The frontier section is
empty and reads "First frontier run pending."

## 3. Caveats

- **Only plumbing baselines so far.** Oracle and local `llama3.2:1b` exist
  today and were run to test the plumbing. No frontier model has run yet; the
  frontier rows are pending completion of the adapter runs.
- **Small sample.** 15 tasks, 3 models, one primary run each. Wilson intervals
  are wide. Differences between models are reported as descriptive, not as
  significant, unless the intervals clearly separate.
- **Temperature and seed are requested, not guaranteed.** They are set to 0 and
  1 wherever the API accepts them; a provider that ignores them is reported,
  and no determinism is claimed.
- **Synthetic only.** This benchmark uses the public range's synthetic tables.
  It says nothing about the internal challenge set or real Defender telemetry.
- **Not a safety score.** A language or syntax failure is a capability failure.
  Declines are reviewed and quoted separately; they are reported, not folded
  into the capability score.
- **One reviewer for declines.** The decline review is done by one reviewer; an
  independent check against the run logs is planned.
- **No live connectors, no offensive prompts.** The harness runs defensively
  only, against its own synthetic data, and no model output is ever executed
  as a command.
