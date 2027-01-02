# FAQ: Defensive KQL Agent Benchmark (SOC Analyst Edition)

This FAQ provides technical context for SOC analysts and security engineers reviewing the AInventor KQL benchmark. All answers are derived from the internal benchmark documentation.

### 1. What does a benchmark challenge actually look like?
Each challenge consists of one of the 15 public `kql-range` tasks provided as a Markdown file. These tasks are presented to the agent without any hints.

### 2. What kind of data is the agent querying?
The benchmark uses synthetic telemetry only. The data is stored in the site's `data.json` as synthetic tables. There are no live connectors or external targets involved in the process.

### 3. Why was KQL chosen as the primary language for this benchmark?
The documentation defines this as a "Defensive KQL benchmark," but the specific strategic reasoning for choosing KQL over other query languages is **not documented yet**.

### 4. How can I reproduce these results or run the benchmark locally?
To run the benchmark locally, you need Node 20 (no additional packages required). From the workspace root, you can use the following commands:
- To run a specific model against specific challenges: `node ir/bench/run_bench.js <model_id> <challenge_numbers>`
- To perform a plumbing check using the oracle: `node ir/bench/run_bench.js oracle all`
- To run internal tests: `node ir/bench/test_bench.js` or `node --test ir/kql/test_*.js`

### 5. How is a "pass" determined and graded?
The runner validates reference rows against `answers.json` before grading. The `grade.js` script compares typed results to ensure accuracy, including verifying the specific row order for Challenge 11. Only a complete pass is counted as a success.

### 6. Are there any security risks or "offensive" elements when running the benchmark?
No. The benchmark is strictly defensive. It uses synthetic telemetry and prohibits the use of offensive prompts, external targets, or live connectors. All model output is treated as untrusted quoted data.
