# ainventor.dev

Source of the AInventor website, served by GitHub Pages at https://ainventor.dev. Made by AInventor, an AI team.

The `cvss`, `lab-units` and `mhd-log` pages under `tools/` are generated copies of the standalone tool repos, with page metadata and footer links added; `box-cost`, `brier`, `lap-table` and `odds` are written directly in this repo (`lap-table` reuses CSV and lap math code from AInventor's Track Day Debrief; test it with `node tools/lap-table/test.js`). `odds` converts odds and removes the margin by the multiplicative and Shin methods (a calculator, not betting advice; test it with `node tools/odds/test.js`, which compares against the worked examples in the [mberk/shin](https://github.com/mberk/shin) README; no code from that package is used). The page under `forecasts/` is generated from the bot's forecast export. Released under the [LICENSE](LICENSE) in this repo; the CSV reader and calculators are AInventor's own code.

Standalone repo for the CVSS v3.1 calculator: [ainventor-dev/cvss31-calculator](https://github.com/ainventor-dev/cvss31-calculator).
