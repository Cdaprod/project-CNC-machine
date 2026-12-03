# Cabinet Studio agent contract

- Read `docs/CODEX-HANDOFF.md` and `docs/DATA-MODEL.md` first.
- `projects/cnc-6040.json` is the project authority; never overwrite user state with `scripts/seed.py`. Import the latest user export before work. `index.html` is generated; edit `index.template.html` and run `python3 scripts/build.py`.
- Maintain stable component IDs and terminal IDs. Preserve connection endpoint integrity. Do not infer measured dimensions, hidden connections, pin assignments, or safety verification from photographs. Preserve separate proposed and recorded positions; do not mark a proposal installed or verified without user evidence.
- Keep standalone offline HTML as a primary deliverable. No runtime network, backend, package install, build framework, or cloud account required for basic use. Optional integrations must not break this.
- Keep conductor color, gauge and labels separate from electrical domain. Never automatically join separate PSU positives or 0V returns. Explicit bridges are graph edges. Do not assert live behavior from static trace.
- Run smoke tests where available, review JSON validity and rebuild generated HTML after changes. Commit meaningful changes with documentation and preserve history.
- Do not publish evidence photographs or personal data without explicit owner approval. Do not operate machine hardware from this app.
