# AGENTS.md

## Governance Baseline (Lightweight — 2.0.0-rc.12)

This repository follows the lightweight governance baseline from `agent-development-governance` (`2.0.0-rc.12`, commit `83844d1`) and `REPOSITORY_QUALITY_V1`:

- **Clean Repository Hygiene**: Never commit local machine paths, secrets, tokens, build caches, `node_modules`, or temporary scratch artifacts.
- **Scoped Changes & Verification**: Keep changes scoped to the task, run available tests/checks before committing, and state what was verified vs. not verified.
- **Branch & PR Discipline**: Work on feature/chore branches and merge via PR without force-pushing or bypassing review gates.
