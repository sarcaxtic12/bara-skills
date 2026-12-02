# Source Triage, Anti-GEO Heuristics, and Verification Gate

## Table of Contents

1. [Tier 0-5 Source Credibility Rubric](#tier-0-5-source-credibility-rubric)
2. [Anti-Fluff and GEO Rejection Heuristics](#anti-fluff-and-geo-rejection-heuristics)
3. [SIFT Lateral Reading and Temporal Hygiene](#sift-lateral-reading-and-temporal-hygiene)
4. [5-Axis Force Calibration Table](#5-axis-force-calibration-table)
5. [Mode 1 De-Biasing Checklist](#mode-1-de-biasing-checklist)

## Tier 0-5 Source Credibility Rubric

Use the highest available tier for every load-bearing claim. Never let a lower tier override a higher tier without documenting the conflict.

| Tier | Classification | Examples | Usage Rule |
| :--- | :--- | :--- | :--- |
| **Tier 0** | Local Ground Truth | Workspace `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, lockfiles, `AGENTS.md`, local source/config files | Authoritative for what is currently installed and configured. Always inspect before searching online. |
| **Tier 1** | Canonical Primary | Official framework/library docs, RFCs/IETF/W3C/OWASP/MDN specs, upstream GitHub releases/changelogs, official API references | Required baseline for syntax, defaults, flags, deprecations, and security behavior. |
| **Tier 2** | Independent Empirical | Peer-reviewed papers, reproducible benchmarks with published harnesses, CVE/NVD/GHSA advisories, maintainer issue-tracker confirmations | Acceptable for performance trade-offs, security impact, and real-world bug verification. |
| **Tier 3** | Contextual Practitioner | Maintainer blogs, well-sourced engineering postmortems, architecture write-ups with reproducible code and version pins | Use only for idioms, migration recipes, or gotchas; cross-check any API claim against Tier 1. |
| **Tier 4** | Vendor-Biased | Product comparison pages, sponsored benchmarks, marketing landing pages, sales whitepapers | Treat claims as unverified leads; never cite as sole proof for comparative or default claims. |
| **Tier 5** | Disqualified Fluff / GEO | "Top 10" listicles, affiliate roundups, scraped Q&A mirrors, undated synthetic SEO/GEO blogs | Discard immediately. Never cite, never extract defaults or CLI flags from these pages. |

## Anti-Fluff and GEO Rejection Heuristics

Discard a candidate web page immediately if **2 or more** of the following signals trigger:

1. **Listicle / Superlative Framing**: Title or H2 structure uses "Top N", "Best X in 2026", "Ultimate Guide", or affiliate comparison tables without primary citations.
2. **Versionless Prescriptions**: Recommends flags, config keys, or packages without naming exact version numbers, release dates, or breaking-change boundaries.
3. **Synthetic / GEO Padding**: Repetitive boilerplate intros ("In today's fast-paced web development landscape..."), shallow definitions, and zero links to upstream repos, RFCs, or release notes.
4. **Unverifiable Authority**: No named author, maintainer affiliation, or reproducible code/command output; claims "industry standard" without citing a standard body.
5. **Freshness Spoofing**: Displays a recent "Updated <current month/year>" badge while code samples still use deprecated APIs or outdated major versions.

## SIFT Lateral Reading and Temporal Hygiene

### 1-Hop Lateral Reading (SIFT)

When an unfamiliar domain, library, or benchmark surfaces in Hop 1:
- **Stop** before citing its claims.
- **Investigate the source** with at most 1 lateral query (e.g., `<domain-or-tool> official docs OR github` or `<library> deprecated OR maintained`).
- **Find better coverage**: Trace secondary summaries back to the original RFC, PR, changelog, or official doc.
- **Trace claims to original context**: Confirm the quoted caveat, version range, and platform scope on the primary page rather than relying on search snippets.

### Temporal Hygiene

- Judge freshness by **substantive version alignment**, never by a blog's "Updated 2026" timestamp.
- Verify that the documented major/minor version matches the workspace manifest (Tier 0) or the latest stable release in upstream release notes (Tier 1).
- Explicitly record `As-Of Date` (YYYY-MM-DD) in the brief header so downstream agents know when volatile facts (versions, pricing, CVEs) were checked.

## 5-Axis Force Calibration Table

Calibrate every `[VERIFIED` claim along all five axes so downstream implementers do not over-apply a narrow finding:

| Axis | Question to Answer | Weak / Sloppy Example | Calibrated Example |
| :--- | :--- | :--- | :--- |
| **Relation** | Does X cause Y, require Y, or merely correlate with Y? | "OKLCH makes sites more accessible." | "OKLCH provides perceptually uniform lightness, which simplifies maintaining WCAG 2.1 AA 4.5:1 contrast." |
| **Modality** | Is this mandatory, default, recommended, or optional? | "Use `@theme` in Tailwind." | "Tailwind CSS v4 uses `@theme` in CSS as the default token definition mechanism; JS config requires `@config`." |
| **Scope** | Which exact version, runtime, OS, or browser does this cover? | "Works in all modern browsers." | "Supported in Chrome 111+, Safari 15.4+, Firefox 113+." |
| **Temporal Validity** | As of what date or release is this true? | "Currently the latest version." | "Latest stable release v4.1.x as of 2026-12-02." |
| **Numeric Specificity** | What is the exact threshold, limit, or ratio? | "Needs high contrast." | "Normal text requires >=4.5:1 contrast; large text (>=18pt or 14pt bold) requires >=3.0:1." |

## Mode 1 De-Biasing Checklist

Apply these three checks before finalizing Step 5:

1. **Neutralize Framing and Audit Premises**: Rewrite leading user questions into neutral verification queries. If the prompt embeds a false premise (e.g., asking for flags of a removed v3 API in a v4 repo), surface the mismatch directly instead of hunting for confirming snippets.
2. **Key Assumptions Check**: Explicitly list every assumption made to bridge an underspecified prompt under `Working Assumptions`, and tag optional choices `OPEN_ENDED` so the user or coordinator can swap them cleanly.
3. **Deduplicate to Unique Primary Origins**: Five blog posts quoting the same GitHub issue count as **one** source, not five. Collapse echoed claims to the single canonical primary origin and cite that URL.
