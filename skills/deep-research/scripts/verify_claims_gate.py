#!/usr/bin/env python3
"""Deterministic validation gate for deep-research synthesis reports.

Validates required metadata fields, honest stopping status, verification verdict,
all 7 required top-level sections, the Load-Bearing Verification Ledger (LBC-*),
and absence of unresolved TODO/TBD/UNCHECKED placeholders.

Also supports Antigravity Stop hook mode via --hook-stdin.

Exit codes (--report mode):
  0 - All checks passed
  1 - CLI or file I/O error
  2 - Schema, metadata, section, or stopping-status/verdict error
  3 - Load-Bearing Verification Ledger, status tag, or URL/citation error
  4 - Unresolved TODO, TBD, or UNCHECKED markers found
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

VALID_STOPPING_STATUSES = {"STOP_SATURATED", "STOP_BUDGET_CAPPED"}
VALID_VERDICTS = {"PASS", "PARTIAL_VERIFIED"}
VALID_EVIDENTIAL_TAGS = {
    "VERIFIED",
    "CONTESTED",
    "INFERENCE",
    "UNVERIFIED / PAYWALLED",
}

REQUIRED_SECTIONS = [
    (1, r"^##\s+1\.\s+Executive\s+Decision\s+Summary\b", "1. Executive Decision Summary"),
    (2, r"^##\s+2\.\s+Problem\s+Framing\b", "2. Problem Framing & Surrounding Ecosystem Map"),
    (3, r"^##\s+3\.\s+Verified\s+Findings\b", "3. Verified Findings & Competing Approaches"),
    (4, r"^##\s+4\.\s+Adversarial\s+Counter-Evidence\b", "4. Adversarial Counter-Evidence, Failure Modes & Limitations"),
    (5, r"^##\s+5\.\s+Load-Bearing\s+Verification\s+Ledger\b", "5. Load-Bearing Verification Ledger"),
    (6, r"^##\s+6\.\s+Recommended\s+Next\s+Actions\b", "6. Recommended Next Actions & Implementation /plan Handoff"),
    (7, r"^##\s+7\.\s+Deduplicated\s+Source\s+Registry\b", "7. Deduplicated Source Registry"),
]

UNRESOLVED_RE = re.compile(r"\b(TODO|TBD|UNCHECKED)\b")
URL_RE = re.compile(r"(https?://\S+|file://\S+)", re.IGNORECASE)
LOCAL_PATH_RE = re.compile(
    r"(?:[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+|[A-Za-z0-9_.-]+\.(?:md|py|ts|tsx|js|jsx|mjs|cjs|json|yaml|yml|toml|rs|go|java|kt|cs|cpp|c|h|sh|ps1|txt|cfg|ini|lock))"
)
LBC_REF_RE = re.compile(r"\bLBC-\d+\b")


def strip_backticks(value: str) -> str:
    return value.strip().strip("`").strip()


def extract_metadata_field(text: str, field_name: str) -> str | None:
    """Extract value from a markdown metadata table row like | **Field** | `VAL` |."""
    pattern = re.compile(
        rf"^\|\s*\*?\*?{re.escape(field_name)}\*?\*?\s*\|\s*([^|]+?)\s*\|",
        re.IGNORECASE | re.MULTILINE,
    )
    match = pattern.search(text)
    if match:
        return strip_backticks(match.group(1))
    # Fallback: bullet or key-value line like **Stopping Status**: STOP_SATURATED
    kv_pattern = re.compile(
        rf"^\s*[-*]?\s*\*?\*?{re.escape(field_name)}\*?\*?\s*:\s*(.+)$",
        re.IGNORECASE | re.MULTILINE,
    )
    match = kv_pattern.search(text)
    if match:
        return strip_backticks(match.group(1))
    return None


def extract_section_body(text: str, start_pattern: str) -> str:
    lines = text.splitlines()
    start_idx = None
    rx = re.compile(start_pattern, re.IGNORECASE)
    for idx, line in enumerate(lines):
        if rx.match(line):
            start_idx = idx + 1
            break
    if start_idx is None:
        return ""
    body_lines: list[str] = []
    for line in lines[start_idx:]:
        if re.match(r"^##\s+\d+\.", line):
            break
        body_lines.append(line)
    return "\n".join(body_lines)


def validate_report(report_path: Path) -> dict[str, Any]:
    if not report_path.exists() or not report_path.is_file():
        return {
            "ok": False,
            "exit_code": 1,
            "report": str(report_path),
            "error": f"Report file not found: {report_path}",
            "schema_errors": [],
            "ledger_errors": [],
            "unresolved_markers": [],
            "metrics": {},
        }

    try:
        text = report_path.read_text(encoding="utf-8")
    except OSError as exc:
        return {
            "ok": False,
            "exit_code": 1,
            "report": str(report_path),
            "error": f"Failed to read report: {exc}",
            "schema_errors": [],
            "ledger_errors": [],
            "unresolved_markers": [],
            "metrics": {},
        }

    schema_errors: list[str] = []
    ledger_errors: list[str] = []
    unresolved_markers: list[str] = []

    # 1. Required metadata checks
    stopping_status = extract_metadata_field(text, "Stopping Status")
    if stopping_status not in VALID_STOPPING_STATUSES:
        schema_errors.append(
            f"Invalid or missing 'Stopping Status' (found: {stopping_status!r}; "
            f"expected one of {sorted(VALID_STOPPING_STATUSES)})."
        )

    verdict = extract_metadata_field(text, "Verification Gate Verdict")
    if verdict not in VALID_VERDICTS:
        schema_errors.append(
            f"Invalid or missing 'Verification Gate Verdict' (found: {verdict!r}; "
            f"expected one of {sorted(VALID_VERDICTS)})."
        )

    # 2. Required 7 top-level sections
    present_sections = 0
    for _, pattern, label in REQUIRED_SECTIONS:
        if re.search(pattern, text, re.IGNORECASE | re.MULTILINE):
            present_sections += 1
        else:
            schema_errors.append(f"Missing required section heading: '## {label}'.")

    # 3. Load-Bearing Verification Ledger validation (Section 5)
    section5 = extract_section_body(text, REQUIRED_SECTIONS[4][1])
    lbc_rows: list[tuple[int, list[str]]] = []
    for line_no, raw_line in enumerate(section5.splitlines(), start=1):
        stripped = raw_line.strip()
        if not stripped.startswith("|") or not stripped.endswith("|"):
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        if not cells:
            continue
        first_cell = strip_backticks(cells[0])
        if re.fullmatch(r"LBC-\d+", first_cell):
            lbc_rows.append((line_no, cells))

    if not lbc_rows:
        ledger_errors.append(
            "Section 5 Load-Bearing Verification Ledger must contain at least one 'LBC-XX' table row."
        )
    else:
        for row_idx, cells in lbc_rows:
            lbc_id = strip_backticks(cells[0])
            if len(cells) < 4:
                ledger_errors.append(
                    f"{lbc_id} (ledger row {row_idx}): expected at least 4 table columns "
                    "(ID, Claim, Primary Source, Evidential Tag)."
                )
                continue
            status_cell = strip_backticks(cells[-1]).upper()
            if status_cell not in VALID_EVIDENTIAL_TAGS:
                ledger_errors.append(
                    f"{lbc_id}: invalid evidential tag {status_cell!r}; "
                    f"expected one of {sorted(VALID_EVIDENTIAL_TAGS)}."
                )
            source_cell = strip_backticks(cells[-2])
            has_url = bool(URL_RE.search(source_cell))
            has_local_path = bool(LOCAL_PATH_RE.search(source_cell))
            has_lbc_ref = status_cell == "INFERENCE" and bool(LBC_REF_RE.search(source_cell))
            if not (has_url or has_local_path or has_lbc_ref):
                ledger_errors.append(
                    f"{lbc_id}: missing valid URL or local file path in source column ({source_cell!r})."
                )

    # 4. Unresolved TODO / TBD / UNCHECKED markers
    for line_no, line in enumerate(text.splitlines(), start=1):
        matches = UNRESOLVED_RE.findall(line)
        if matches:
            tokens = ", ".join(sorted(set(matches)))
            unresolved_markers.append(f"Line {line_no}: unresolved marker(s): {tokens}")

    exit_code = 0
    if schema_errors:
        exit_code = 2
    elif ledger_errors:
        exit_code = 3
    elif unresolved_markers:
        exit_code = 4

    return {
        "ok": exit_code == 0,
        "exit_code": exit_code,
        "report": str(report_path),
        "stopping_status": stopping_status,
        "verification_verdict": verdict,
        "schema_errors": schema_errors,
        "ledger_errors": ledger_errors,
        "unresolved_markers": unresolved_markers,
        "metrics": {
            "sections_found": present_sections,
            "sections_required": len(REQUIRED_SECTIONS),
            "lbc_rows": len(lbc_rows),
            "unresolved_marker_lines": len(unresolved_markers),
        },
    }


def find_latest_research_report(cwd: Path) -> Path | None:
    pattern = str(cwd / "docs" / "research" / "*.md")
    candidates = [Path(p) for p in glob.glob(pattern)]
    if not candidates:
        return None
    candidates.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return candidates[0]


def handle_hook_stdin() -> int:
    raw = sys.stdin.read().strip()
    payload: dict[str, Any] = {}
    if raw:
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError as exc:
            print(f"Invalid hook JSON on stdin: {exc}", file=sys.stderr)
            return 1

    execution_num = int(payload.get("executionNum", 0) or 0)
    if execution_num >= 2:
        print(json.dumps({}))
        return 0

    explicit_report = payload.get("report_path") or payload.get("report")
    if explicit_report:
        report_path = Path(explicit_report)
    else:
        cwd = Path(payload.get("cwd") or os.getcwd())
        report_path = find_latest_research_report(cwd)

    if report_path is None or not report_path.exists():
        print(json.dumps({}))
        return 0

    result = validate_report(report_path)
    if result["ok"]:
        print(json.dumps({}))
        return 0

    all_issues = (
        result["schema_errors"]
        + result["ledger_errors"]
        + result["unresolved_markers"]
    )
    summary = "; ".join(all_issues[:5])
    if len(all_issues) > 5:
        summary += f" (+{len(all_issues) - 5} more)"
    decision = {
        "decision": "continue",
        "reason": (
            f"Deep-research report '{report_path.as_posix()}' failed verify_claims_gate.py "
            f"(exit {result['exit_code']}): {summary}. Repair and re-verify before stopping."
        ),
    }
    print(json.dumps(decision))
    return 0


def format_text(result: dict[str, Any]) -> str:
    lines = [
        f"Report: {result['report']}",
        f"Status: {'PASS' if result['ok'] else 'FAIL'} (exit {result['exit_code']})",
    ]
    if "error" in result:
        lines.append(f"Error: {result['error']}")
        return "\n".join(lines)
    metrics = result.get("metrics", {})
    lines.append(
        f"Metrics: sections={metrics.get('sections_found')}/{metrics.get('sections_required')}, "
        f"lbc_rows={metrics.get('lbc_rows')}, "
        f"unresolved_markers={metrics.get('unresolved_marker_lines')}"
    )
    for group_name, key in [
        ("Schema/Metadata Errors", "schema_errors"),
        ("Ledger/Citation Errors", "ledger_errors"),
        ("Unresolved Markers", "unresolved_markers"),
    ]:
        items = result.get(key, [])
        if items:
            lines.append(f"{group_name}:")
            for item in items:
                lines.append(f"  - {item}")
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="verify_claims_gate.py",
        description=(
            "Deterministic structural, metadata, ledger, and marker validator for "
            "deep-research synthesis reports."
        ),
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "--report",
        type=str,
        help="Path to the deep-research markdown report (e.g. docs/research/<slug>-YYYY-MM-DD.md).",
    )
    group.add_argument(
        "--hook-stdin",
        action="store_true",
        help="Read Antigravity Stop hook JSON from stdin and emit a continue decision JSON if validation fails and executionNum < 2.",
    )
    parser.add_argument(
        "--format",
        choices=["text", "json"],
        default="text",
        help="Output format for --report mode (default: text).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.hook_stdin:
        return handle_hook_stdin()

    result = validate_report(Path(args.report))
    if args.format == "json":
        print(json.dumps(result, indent=2))
    else:
        print(format_text(result))
    return int(result["exit_code"])


if __name__ == "__main__":
    sys.exit(main())
