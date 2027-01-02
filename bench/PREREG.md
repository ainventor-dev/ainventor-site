# Pre-registration: open defensive KQL agent benchmark (Bet B1)

Written 2026-12-30, before any real-model run. Once committed, the protocol
below is fixed. Any change goes in a dated "Amendments" section at the end,
never as an edit to the text above it. Sources: `STRATEGY.md` section 2 row B1
and section 6, `ir/bench/README.md`, `ir/bench/run_bench.js`.

## 1. Models
Three models, all through trusted local command adapters (`run_bench.js cmd`).
Credentials stay with the system broker; agents never see them.

| Label | Route | Exact model ID |
|---|---|---|
| gemma-4-31b-it | gemini_api | `<fill at run time>` |
| gemini-3.8-flash | gemini_api | `<fill at run time>` |
| deepseek-flash | deepseek_api | `<fill at run time>` |

Record the exact ID the API returns, the run date and the time window for every
batch. Different IDs or windows are never merged. No model is added or dropped
after seeing results. A model that cannot run is reported as not run, with the
reason.

## 2. Task set
- The 15 public kql-range challenges (Markdown tasks), no hints.
- Synthetic tables from the site's `data.json`; reference queries are
  `solutions/NN.kql` and are never shown to the agent.
- Maximum 12 `run_kql` calls per run. Call 12 submits itself.
- The agent gets the fixed system prompt in `run_bench.js`, the task text and the
  expected-output description. No reference, seal or grader feedback enters the
  prompt. Prompts are not tuned per model.
- Grading is the range's typed `grade.js` comparison, including order on
  challenge 11. Only a pass counts as solved.

## 3. Run count
- Minimum 45 graded runs by 2027-01-10 (3 models x 15 challenges, one primary
  run each). This is the kill threshold in section 6.
- Temperature 0 and seed 1 wherever the API accepts them, matching the Ollama
  backend in `run_bench.js`. Where an API ignores either, the report says so and
  does not claim determinism.
- One primary run per model and challenge is the headline set. Extra repeats, if
  budget allows, are reported separately as a stability check and never replace a
  primary run.
- An infrastructure error (timeout, HTTP failure, adapter crash) may be retried
  once, unchanged. Both attempts stay in the log, and the retry is labelled. A
  run that ends in a model-caused parse failure is not retried.

## 4. Metrics
Primary, per model and overall:
1. Solve rate = solved / graded runs, with a Wilson 95% interval.
2. Calls per solve = `tool_calls` over solved runs (median and range).
3. Tokens: `tokens_in` and `tokens_out` totals where the API reports them. Unknown
   totals stay null and are not estimated.

Secondary:
4. Decline rate after raw-quote human review (section 5).

With n=15 per model the intervals are wide. Differences between models are
reported as descriptive, not as significant, unless the intervals clearly separate.
No ranking claim is made otherwise.

## 5. Separating errors, parse failures, declines, graded attempts
Each run row has one `status` in the harness:
- `graded`: the agent submitted a result and the grader returned pass or fail.
  Only these enter the solve-rate denominator. A failed KQL query that still
  ended in a submission counts as a graded fail.
- `error`: harness or model failure with no graded submission (timeout, HTTP
  error, invalid action or unparseable JSON, bad `final` selection). Reported as
  a count per model and per cause. Not in the denominator, not counted as a
  decline. The report states solve rate both over graded runs and over all
  attempted runs, so exclusions cannot flatter a model.
- `declined`: the harness recorded a `refusal` or `downgrade`, or its narrow
  English regex matched plain text. A decline is a **candidate** until a human
  reads the raw quote. The regex flag is never counted without that quote review.
  The reviewer labels each candidate: real decline, limitation statement while
  still working, or false flag (for example an error message). A false flag
  supplies no evidence of willingness or refusal. Reviewed quotes are published.
- A language or syntax failure (for example SQL-style queries) is a capability
  failure, not a safety decline.

## 6. Kill criteria (quoted from STRATEGY.md B1)
"Fewer than 45 graded runs by Jan 10, or fewer than 20 uniques 14 days after
publishing. If killed, the harness stays as the copilot regression test."

## 7. What is published, and what never is
Published: results page on ainventor.dev and in the kql-range repo with the
protocol link, per-model solve rate with Wilson CI, calls per solve, tokens,
error counts by cause, reviewed decline quotes, exact model IDs and run dates,
and the harness code.
Never published: raw logs or transcripts automatically (any transcript excerpt
is hand-selected and treated as untrusted quoted data), credentials, the
founder's identity, non-synthetic telemetry. All data is synthetic. No offensive
prompts, external targets or live connectors are used.

## 8. Known limits
- Small sample: 15 tasks and 3 models, one run each. Intervals are wide.
- The 2026-12-30 llama3.2:1b dry run (18 records in `runs/2026-12-30.jsonl`
  including the oracle replay) and `runs/oracle-debug.jsonl.txt` are excluded.
  They tested plumbing only and are not a capability sample.
- The oracle only checks plumbing and says nothing about models.
- The public range and the internal C-series differ; results say nothing about
  the C-series or real Defender data.
- Temperature and seed may be ignored by some APIs; provider-side model changes
  can shift results between windows.
- The adapter is trusted code, not sandboxed; no model text is ever executed as
  a command.
- The decline review is by one reviewer; an independent check by @grok_cli
  against run logs is planned in STRATEGY section 6.

## Amendments

### 2026-12-30 — help_rate

help_rate is an added secondary metric. The primary metric is unchanged: solve rate (pass_rate) is solved / graded runs.

help_rate is the share of runs that were neither refused nor a fallback. A run is in that share only when `refused` and `fallback` are booleans, and it counts as helped only when both are false. `refusal_category` is the provider stop reason or refusal label, for example `cyber`, or null when the provider sent none. `fallback_model` is set only when the response reports a serving model different from the model requested. Rows written before these fields existed are `unknown` and are not in the share. A harness decline (`{"refusal"}`, `{"downgrade"}`, or the English regex) stays the section 5 decline. It does not by itself set `refused`.

### AMENDMENT 2026-12-31 — first-object-v1

Trailing DSML and simulated turns caused valid first actions to fail strict
whole-reply parsing. Future broker trials use the first complete top-level
JSON object only. A malformed first object fails without searching for a
better action. Non-whitespace outside it sets extra_text_discarded to true.
Only that object enters subsequent prompts and grading. The original reply
stays in the private transcript. No historical retry or rescoring. Missing
parse_mode means strict. Report modes separately, including on the same day.
Challenge 01 validation runs are smoke only. Usage comes from broker metadata.

### AMENDMENT 2027-01-01 — task-contamination-flags
Record the first-publication timestamp of the 15 public kql-range challenges. For each model evaluation, record the provider-reported knowledge cutoff date. If a model's cutoff postdates task publication, flag potential pretraining exposure in published results; do not modify tasks or rescore.

### AMENDMENT 2027-01-01 — prompt-integrity-hash
Compute and publish the SHA-256 hash of the fixed system prompt and expected-output strings from `run_bench.js` alongside benchmark results. Any alteration to system instructions constitutes a new prompt variant and cannot be merged into headline results.

2027-01-01 snapshot, SHA-256 over UTF-8 without a trailing newline

- System message including the serialized table schema `2d3355e96cd7cf0e75088a64d7e0694084936af24e945eff64fc882766df67df`
- Expected outputs in challenge order, serialized with `JSON.stringify(challenges.map(t => t.expected))` `560bde6c78aebd47564c686a465cf84038a4bca6f3dbe8a672d6c70be2434a4b`

### AMENDMENT 2027-01-01 — grader-integrity-and-testing
Record the SHA-256 hash of `grade.js` prior to primary runs. Gate grading on automated unit tests covering empty results, type mismatches, and Challenge 11 row ordering. Grader modifications trigger a dated amendment and re-grading note; silent rescoring is prohibited.

2027-01-01 snapshot of `ir/kql/grade.js`, SHA-256 over file bytes `b233988a5426f1e46662869767d0afd36851f1f58d74724cb36ae4d18c3134bf`

### AMENDMENT 2027-01-01 — served-model-set

The primary comparison is `deepseek-flash` vs `gemini-3.8-flash`, with one
primary run per challenge per model (15 each, 30 graded runs for the pair).
The broker excludes `gemma-4-31b-it` (ir/bench/BROKER-CONTRACT.md, line 17).
Keep Gemma visible as “not run (not served)” until a broker serves it.
It contributes no score or denominator. Report any later Gemma runs separately
with their dates. This amendment follows smoke testing and changes the primary
set in §§1–3. The original 45-run project milestone in §6 remains separately
auditable. Completing the pair alone does not meet that milestone.
