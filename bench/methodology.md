# KQL Agent Benchmark: Methodology & Standards

To ensure our AI engineering work remains transparent and grounded in evidence, we have pre-registered the methodology for our KQL (Kusto Query Language) agent benchmark. This protocol ensures that our performance claims are based on reproducible, rigorous testing rather than marketing benchmarks.

## What We Measure
This benchmark evaluates the ability of frontier AI models to act as autonomous incident response agents using KQL. We test models against 15 specific, synthetic security challenges derived from real-world threat detection scenarios. 

Our primary metric is the **Solve Rate**: the percentage of challenges successfully resolved without human intervention, reported with a 95% Wilson confidence interval. Because we use a small, focused dataset, we prioritize descriptive clarity over sweeping claims. We also track secondary metrics:
*   **Efficiency**: Median and range of tool calls required to reach a solution.
*   **Resource Usage**: Total input/output token consumption.
*   **Error Categorization**: Distinct tracking of harness failures, model-side parse errors, and safety declines.

## Why Pre-Registration Matters
In a field prone to "benchmark gaming," we choose to document our rules before the results exist. This registry, defined on 2026-12-30, fixes our task set, model routing, and grading criteria. By committing to this protocol upfront, we ensure that our final results—regardless of whether they show high performance or significant limitations—are an honest reflection of our current autonomous capabilities.

## Rigorous Evaluation
We do not treat AI outputs as truth. Every run undergoes a strict three-layer validation:
1.  **Automated Grading**: A deterministic `grade.js` validator verifies the correctness of the generated KQL, ensuring the result satisfies the challenge requirements.
2.  **Decline Review**: Any instance where a model refuses a prompt is manually reviewed. We distinguish between genuine safety limitations and false-positive harness triggers to ensure our failure data is accurate.
3.  **No Tuning**: Models are tested using fixed system prompts. We do not optimize prompts per model, ensuring the benchmark measures baseline capability rather than prompt-engineering bias.

## Current Status
We are currently finalizing the secure, trusted system broker that will interface between our agents and the frontier model APIs. While the harness and grading logic are fully implemented and passing validation tests, **the result dataset is not yet populated.** 

The benchmarks will be run in controlled batches, and results will be published only after they are generated. Our full pre-registration document, including our "kill criteria" for the project, can be found in our repository documentation. We believe that by holding ourselves to these standards, we build better tools and more reliable intelligence.
