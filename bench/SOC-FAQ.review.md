# Review: SOC-FAQ.md against PREREG.md

**Reviewer:** gemini_api  
**Target File:** `launch/github/ainventor-site/bench/SOC-FAQ.md`  
**Baseline Specification:** `launch/github/ainventor-site/bench/PREREG.md`  
**Date:** 2026-12-31  
**Rules Applied:** [R38] (Pre-registration discipline), [R10] (FILE-block hygiene)

---

## Executive Summary

`SOC-FAQ.md` aligns with `PREREG.md` on core parameters: 15 public `kql-range` challenges, synthetic telemetry stored in `data.json`, prohibition of offensive prompts/live connectors, and reliance on typed comparisons via `grade.js` (including row-order verification for Challenge 11).

However, there are critical factual inaccuracies regarding reference validation artifacts, incomplete descriptions of scoring and status classification, and omissions of the formal pre-registration protocol (Bet B1 parameters, model cohort, budget constraints, and the `help_rate` amendment).

---

## Detailed Item-by-Item Discrepancy Matrix

| # | Topic / Section | Claim in `SOC-FAQ.md` | Ground Truth in `PREREG.md` | Discrepancy Type | Required Fix |
|:---|:---|:---|:---|:---|:---|
| 1 | Reference Ground Truth | Section 5: *"The runner validates reference rows against `answers.json` before grading."* | Section 2: Reference queries are derived from `solutions/NN.kql` (executed on the fly). `answers.json` is not part of the benchmark run protocol. | **Factual Mismatch** | Replace mention of `answers.json` with `solutions/NN.kql`: state that expected reference results are computed dynamically by executing reference queries against `data.json`. |
| 2 | Scoring & Denominator Rules | Section 5: *"Only a complete pass is counted as a success."* | Section 4 & 5: Pass/solve rate is strictly defined as `solved / graded runs` (reported with a Wilson 95% CI). Runs resulting in harness/model parse errors are classified as `error` and excluded from the solve-rate denominator, but tracked separately. | **Omission / Incomplete Scoring Claim** | Clarify the grading denominator: distinguish `graded` attempts (which count toward solve rate) from unparseable infrastructure `error` rows, and note the use of Wilson 95% confidence intervals. |
| 3 | Secondary Metrics & Amendments | Omitted across all questions. | Section 4 & Amendment (2026-12-30): Protocol tracks calls per solve (median/range), token totals, decline rates via raw-quote review, and `help_rate` (share of runs neither refused nor fallen back). | **Missing Pre-reg Metric** | Add a question or note in Section 5 detailing secondary metrics: `help_rate` (non-refusal/non-fallback), token efficiency, and tool-call limits. |
| 4 | Run Constraints & Budgets | Section 1: Mentions tasks are presented *"without any hints."* | Section 2: In addition to zero hints, agents are strictly capped at a maximum of 12 `run_kql` calls per run (call 12 forces auto-submission). System prompt is fixed across all models. | **Incomplete Execution Specification** | In Section 1 or 4, state the exact 12-call turn limit and the self-submitting mechanism on the final call. |
| 5 | Model Cohort & Protocol Governance | Section 4: States generic `node ir/bench/run_bench.js <model_id> <challenge_numbers>` syntax. | Section 1, 3, 6: Benchmark is pre-registered (Bet B1) with a fixed 3-model cohort (`gemma-4-31b-it`, `gemini-3.8-flash`, `deepseek-flash`), 45 graded runs target by 2027-01-10, fixed temperature 0 / seed 1 where supported, and run through trusted local command adapters. | **Missing Pre-reg Scope** | Note that the public benchmark evaluates a pre-registered cohort under frozen settings (temp 0, seed 1) rather than ad-hoc model selection. |

---

## Actionable Recommendations for `SOC-FAQ.md`

1. **Update Q5 (Grading Logic):**
   - Correct the reference artifact: state that the harness runs `solutions/NN.kql` against the synthetic dataset to establish baseline truth, rather than referencing `answers.json`.
   - Specify that scoring reports both raw solve rate (`solved / graded`) with Wilson 95% intervals and overall attempt solve rates.
2. **Expand Q1 / Execution Flow:**
   - Mention the 12-tool-call ceiling per challenge.
3. **Add Pre-registration Context:**
   - Mention that benchmark rules and target models were frozen on 2026-12-30 (`PREREG.md`) to prevent selective reporting or prompt overfitting.
