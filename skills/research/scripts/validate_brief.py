#!/usr/bin/env python3
"""Deterministic validator for Mode 1 Tactical Research Briefs.

Exit codes:
  0: Validation passed
  1: CLI argument or file read error
  2: Schema, mandatory section, or Status/Stopping Reason error
  3: Missing URL or local file path provenance on [VERIFIED claims
  4: Estimated token count exceeds --max-tokens budget
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path
from typing import Any

VALID_STATUSES = {
    "VERIFIED",
    "PARTIAL_VERIFIED",
    "ESCALATION_RECOMMENDED",
}

VALID_STOPPING_REASONS = {
    "STOP_SATURATED",
    "STOP_BUDGET_CAPPED",
}

MANDATORY_SECTIONS = [
    "Verified Modern Defaults & Exact Specs",
    "Implementation-Ready Configuration / Snippets",
    "Top Pitfalls, Deprecations & Gotchas",
    "Conflicts, Caveats & Unverified Flags",
    "Swarm / Implementation Handoff Directives",
]

URL_RE = re.compile(r"https?://[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+")
FILE_URI_RE = re.compile(r"file:///[^\s\)\]>\"'`]+")
LOCAL_PATH_RE = re.compile(
    r"(?:(?<![A-Za-z0-9_])(?:\.{1,2}/|/|[A-Za-z]:[\\/])[A-Za-z0-9_.\-/\\]+)"
    r"|(?:(?<![A-Za-z0-9_])[A-Za-z0-9_.\-/\\]+\."
    r"(?:json|toml|yaml|yml|md|ts|tsx|js|jsx|mjs|cjs|py|rs|go|css|scss|sass|less|"
    r"html|xml|lock|txt|ini|cfg|conf|env|sh|ps1|sql|graphql|prisma|mod|sum|gradle|"
    r"properties|csproj|sln|rb|php|java|kt|swift|c|h|cpp|hpp)(?:#L\d+(?:-L?\d+)?)?)"
    r"|(?:(?<![A-Za-z0-9_])(?:Makefile|Dockerfile|Procfile|Gemfile|Rakefile)(?![A-Za-z0-9_]))"
)
PLACEHOLDER_RE = re.compile(r"<[^>]+>")


class ValidatorArgumentParser(argparse.ArgumentParser):
    """ArgumentParser that exits with code 1 on CLI errors."""

    def error(self, message: str) -> None:
        sys.stderr.write(f"error: {message}\n")
        self.print_usage(sys.stderr)
        sys.exit(1)


def extract_field(text: str, field_name: str) -> str | None:
    pattern = re.compile(
        rf"(?im)^[-*]?\s*\**{re.escape(field_name)}\**\s*:\s*`?([A-Za-z0-9_\-]+)`?\s*$"
    )
    match = pattern.search(text)
    return match.group(1).strip() if match else None


def find_missing_sections(text: str) -> list[str]:
    headings: list[str] = []
    in_fence = False
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if stripped.startswith("#"):
            normalized = re.sub(r"^#+\s*(?:\d+\.\s*)?", "", stripped).strip().lower()
            headings.append(normalized)

    missing: list[str] = []
    for section in MANDATORY_SECTIONS:
        target = section.lower()
        if not any(target in h for h in headings):
            missing.append(section)
    return missing


def has_provenance(line: str) -> bool:
    # Reject unfilled template placeholders like <https://primary-url-or-local-path>
    cleaned = PLACEHOLDER_RE.sub("", line)
    if URL_RE.search(cleaned):
        return True
    if FILE_URI_RE.search(cleaned):
        return True
    if LOCAL_PATH_RE.search(cleaned):
        return True
    return False


def find_provenance_violations(text: str) -> list[dict[str, Any]]:
    violations: list[dict[str, Any]] = []
    in_fence = False
    for idx, line in enumerate(text.splitlines(), start=1):
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if "[VERIFIED" in line:
            if not has_provenance(line):
                violations.append(
                    {
                        "line": idx,
                        "excerpt": stripped[:120],
                    }
                )
    return violations


def estimate_tokens(text: str) -> dict[str, int]:
    word_count = len(text.split())
    char_count = len(text)
    word_tokens = math.ceil(word_count * 1.33)
    char_tokens = math.ceil(char_count / 4)
    return {
        "word_count": word_count,
        "char_count": char_count,
        "word_tokens": word_tokens,
        "char_tokens": char_tokens,
        "estimated_tokens": max(word_tokens, char_tokens),
    }


def validate_brief(text: str, max_tokens: int) -> tuple[int, dict[str, Any]]:
    schema_errors: list[str] = []
    provenance_errors: list[dict[str, Any]] = []
    budget_errors: list[str] = []

    status = extract_field(text, "Status")
    if status is None:
        schema_errors.append("Missing required header field: Status")
    elif status not in VALID_STATUSES:
        schema_errors.append(
            f"Invalid Status '{status}'; expected one of {sorted(VALID_STATUSES)}"
        )

    stopping_reason = extract_field(text, "Stopping Reason")
    if stopping_reason is None:
        schema_errors.append("Missing required header field: Stopping Reason")
    elif stopping_reason not in VALID_STOPPING_REASONS:
        schema_errors.append(
            f"Invalid Stopping Reason '{stopping_reason}'; expected one of {sorted(VALID_STOPPING_REASONS)}"
        )

    missing_sections = find_missing_sections(text)
    for sec in missing_sections:
        schema_errors.append(f"Missing mandatory section: {sec}")

    provenance_errors = find_provenance_violations(text)

    metrics = estimate_tokens(text)
    metrics["max_tokens"] = max_tokens
    if metrics["estimated_tokens"] > max_tokens:
        budget_errors.append(
            f"Estimated token count {metrics['estimated_tokens']} exceeds cap {max_tokens}"
        )

    if schema_errors:
        exit_code = 2
    elif provenance_errors:
        exit_code = 3
    elif budget_errors:
        exit_code = 4
    else:
        exit_code = 0

    report: dict[str, Any] = {
        "ok": exit_code == 0,
        "exit_code": exit_code,
        "status": status,
        "stopping_reason": stopping_reason,
        "metrics": metrics,
        "schema_errors": schema_errors,
        "provenance_errors": provenance_errors,
        "budget_errors": budget_errors,
    }
    return exit_code, report


def format_text(report: dict[str, Any]) -> str:
    lines = [
        f"ok: {report['ok']} (exit_code={report['exit_code']})",
        f"status: {report['status']} | stopping_reason: {report['stopping_reason']}",
        (
            f"tokens: {report['metrics']['estimated_tokens']}/{report['metrics']['max_tokens']} "
            f"(words={report['metrics']['word_count']}, chars={report['metrics']['char_count']})"
        ),
    ]
    for err in report["schema_errors"]:
        lines.append(f"[schema] {err}")
    for err in report["provenance_errors"]:
        lines.append(
            f"[provenance] line {err['line']}: missing URL or file path -> {err['excerpt']}"
        )
    for err in report["budget_errors"]:
        lines.append(f"[budget] {err}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = ValidatorArgumentParser(
        prog="validate_brief.py",
        description="Validate a Mode 1 Tactical Research Brief for schema, provenance, and token budget.",
    )
    parser.add_argument(
        "--input",
        required=True,
        help="Path to the Markdown Tactical Research Brief file to validate.",
    )
    parser.add_argument(
        "--max-tokens",
        type=int,
        default=950,
        help="Maximum allowed estimated token count (default: 950).",
    )
    parser.add_argument(
        "--format",
        choices=("json", "text"),
        default="json",
        help="Output format for stdout (default: json).",
    )

    args = parser.parse_args(argv)
    if args.max_tokens <= 0:
        sys.stderr.write("error: --max-tokens must be a positive integer\n")
        return 1

    input_path = Path(args.input)
    if not input_path.is_file():
        sys.stderr.write(f"error: input file not found or not readable: {input_path}\n")
        return 1

    try:
        content = input_path.read_text(encoding="utf-8")
    except OSError as exc:
        sys.stderr.write(f"error: failed to read {input_path}: {exc}\n")
        return 1

    exit_code, report = validate_brief(content, args.max_tokens)

    if args.format == "json":
        sys.stdout.write(json.dumps(report, separators=(",", ":")) + "\n")
    else:
        sys.stdout.write(format_text(report) + "\n")

    if exit_code != 0:
        sys.stderr.write(
            f"validation failed with exit code {exit_code}: "
            f"{len(report['schema_errors'])} schema, "
            f"{len(report['provenance_errors'])} provenance, "
            f"{len(report['budget_errors'])} budget error(s)\n"
        )

    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
