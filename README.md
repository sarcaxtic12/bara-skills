# bara-skills

A curated collection of production-ready [Agent Skills](https://agentskills.io) and companion read-only subagents for **Google Antigravity** (App & CLI), built around empirical 2025–2026 research on agentic search, prompt engineering, and software architecture.

## Included Skills

### Research & Epistemic Rigor
| Skill | Slash Command | Description |
| :--- | :--- | :--- |
| **research** | `/research` | Fast, single-threaded Mode 1 tactical surface research. Probes local manifests, enforces Tier 0–5 anti-fluff/GEO triage, and outputs a validated 400–900 token Tactical Research Brief. |
| **deep-research** | `/deep-research` | Exhaustive Mode 2 multi-wave research (>5m depth) combining codebase grounding, Co-STORM 4-axis unknown-unknowns, adversarial counter-evidence, ACH matrices, ICD 203 calibration, clean-context verification, and optional `/swarm` model-tiering. |

### Prompt Engineering & Alignment Ladder
| Skill | Slash Command | Description |
| :--- | :--- | :--- |
| **improve-prompt** | `/improve-prompt` | Surface-level proportional prompt enhancer (`disable-model-invocation: true`) with automatic `/grill-me` alignment and deterministic anti-bloat linting (`audit_prompt.py`). |
| **am-i-stupid** | `/am-i-stupid` | Medium-level anti-sycophantic idea reality-checker (`disable-model-invocation: true`): `/grill-me` → neutral `/research` reality check → `/grill-me` → `/plan` artifact for approval. |
| **write-a-prompt** | `/write-a-prompt` | Deep prompt architect (`disable-model-invocation: true`): `/grill-me` → read-only `/audit-architecture` + `/deep-research` → `/grill-me` → validated, codebase-grounded `.md` prompt file (`audit_spec_prompt.py`). |

### Software Architecture & Skill Authoring
| Skill | Slash Command | Description |
| :--- | :--- | :--- |
| **audit-architecture** | `/audit-architecture` | Read-only codebase architecture audit (Complexity Tiers 0–4, OWASP 2025/ASVS 5.0, AI-slop detection) with deterministic `scan_repo.mjs`. |
| **enhance-architecture** | `/enhance-architecture` | Incremental, non-breaking architecture evolution (`disable-model-invocation: true`) gated by `/audit-architecture`, `/plan`, and `/grill-me`. |
| **create-skill** | `/create-skill` | Research-first skill authoring, anti-slop pruning, and strict open-spec validator (`validate_skill.mjs`). |
| **efficient** | `/efficient` | Model-tiered subagent orchestration across `Helium Medium/High/XHigh` and `Neon High/XHigh` (T1–T6) to cut quota burn without degrading quality on foundational work. |
| **video-game-builder** | `/video-game-builder` | End-to-end HTML5 Canvas / web game design, tactile game-feel, procedural Web Audio synthesis, and playtest verification. |

### Companion Subagents (`agents/`)
- **`research-explorer.md`** — Strictly read-only isolated explorer (`model: flash`, `commandExecutionPolicy: off`) used by `/deep-research`.
- **`research-verifier.md`** — Strictly read-only clean-context verification auditor (`model: pro`, `commandExecutionPolicy: off`) used by `/deep-research`.

## Prerequisites

- **Node.js 18+** (for `create-skill/scripts/validate_skill.mjs` and `audit-architecture/scripts/scan_repo.mjs`)
- **Python 3.10+** (stdlib only; for `research/scripts/validate_brief.py`, `deep-research/scripts/verify_claims_gate.py`, `improve-prompt/scripts/audit_prompt.py`, and `write-a-prompt/scripts/audit_spec_prompt.py`)

## Installation (Google Antigravity)

### Manual Install (Global Scope — App & CLI)
**Windows (PowerShell):**
```powershell
git clone https://github.com/sarcaxtic12/bara-skills.git
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.gemini\config\skills", "$env:USERPROFILE\.gemini\config\agents" | Out-Null
Copy-Item -Path ".\bara-skills\skills\*" -Destination "$env:USERPROFILE\.gemini\config\skills" -Recurse -Force
Copy-Item -Path ".\bara-skills\agents\*" -Destination "$env:USERPROFILE\.gemini\config\agents" -Recurse -Force
```

**macOS / Linux:**
```bash
git clone https://github.com/sarcaxtic12/bara-skills.git
mkdir -p ~/.gemini/config/skills ~/.gemini/config/agents
cp -R ./bara-skills/skills/* ~/.gemini/config/skills/
cp -R ./bara-skills/agents/* ~/.gemini/config/agents/
```

## License

All rights reserved. You may install and use these skills for personal or internal use, but redistribution or republication without prior written permission is prohibited. See [LICENSE](./LICENSE).
