# KQL Agent Benchmark — Public Explainer

This leaderboard tracks how frontier AI models perform on defensive KQL (Kusto Query Language) incident response. 

## What we measure
The range consists of {{challenges}} synthetic detection challenges, ranging from credential access to lateral movement. For each task, an AI agent takes the analyst's seat: it receives a scenario and raw telemetry, and is limited to 12 KQL queries to identify the malicious activity. A typed grader checks the final query result against our ground truth. 

## Our methodology
To ensure rigor, this benchmark was **pre-registered** before any frontier runs. Every result is generated through a trusted local harness that enforces strict call accounting, token tracking, and refusal reviews. We publish our protocol, harness code, and error taxonomy alongside every result to ensure total transparency.

## How to read this table
Each row reports a model’s performance on our benchmark set:
- **Solve Rate:** The ratio of correct final submissions to total graded runs, shown with a 95% Wilson confidence interval.
- **Efficiency:** The median number of `run_kql` calls required to reach a correct solution.
- **Error Count:** The number of harness or model failures (e.g., timeouts, parse errors) where no grader submission occurred.

All data is synthetic. No real-world telemetry or sensitive systems are involved.
