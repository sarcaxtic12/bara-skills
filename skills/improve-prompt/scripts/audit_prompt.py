#!/usr/bin/env python3
"""Deterministic anti-bloat, folklore, placeholder, and delimiter auditor for improve-prompt.

Exit codes:
  0: All checks passed.
  1: CLI argument or file I/O error.
  2: Tier length or expansion ceiling exceeded.
  3: Banned prompt folklore, overtriggering, or binary TFQ 'Unknown' trap detected.
  4: Dropped user placeholder/variable/path or malformed XML/Markdown delimiters.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path
from typing import Any


TIER_MAX_WORDS: dict[int, int] = {
    0: 60,
    1: 130,
    2: 450,
    3: 800,
}

HTML_VOID_TAGS: set[str] = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}

FOLKLORE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("theatrical_persona", re.compile(
        r"\b(world[- ]renowned|10x\s+(?:engineer|developer|coder|architect)|"
        r"act\s+as\s+an?\s+(?:world[- ]class|expert|master|guru|ninja|rockstar|phd))\b",
        re.IGNORECASE,
    )),
    ("blanket_cot_filler", re.compile(
        r"\b(think\s+step[- ]by[- ]step|take\s+a\s+deep\s+breath|"
        r"double[- ]check\s+your\s+work|let'?s\s+think\s+(?:carefully|step\s+by\s+step))\b",
        re.IGNORECASE,
    )),
    ("tipping_or_threat", re.compile(
        r"(i(?:'ll|\s+will)\s+tip\s+\$?\d+|my\s+(?:job|career|life)\s+depends\s+on|"
        r"or\s+(?:else\s+)?you\s+will\s+be\s+(?:fired|punished))",
        re.IGNORECASE,
    )),
    ("all_caps_urgency", re.compile(
        r"\b(CRITICAL:\s*YOU\s+MUST|YOU\s+MUST\s+ALWAYS|NEVER\s+EVER|"
        r"THIS\s+IS\s+VERY\s+IMPORTANT|UNDER\s+NO\s+CIRCUMSTANCES)\b"
    )),
]

BINARY_TFQ_RE = re.compile(
    r"\b(true\s*/\s*false|yes\s*/\s*no|binary\s+classif(?:ier|ication))\b",
    re.IGNORECASE,
)
UNKNOWN_TRAP_RE = re.compile(
    r"[\"'`](unknown|uncertain|not\s+enough\s+info(?:rmation)?)[\"'`]|"
    r"\bor\s+unknown\b",
    re.IGNORECASE,
)

# Tokens to preserve verbatim from original prompt
PLACEHOLDER_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"\{\{[A-Za-z0-9_.-]+\}\}"),
    re.compile(r"\$[A-Z][A-Z0-9_]{1,}\b"),
    re.compile(r"@[A-Za-z0-9_./-]+(?:\.[A-Za-z0-9]+)?"),
    re.compile(r"(?<![A-Za-z0-9_/@.-])(?:[A-Za-z0-9_.-]+/)+[A-Za-z0-9_.-]+\.[A-Za-z0-9]{1,10}\b"),
]


class Exit1ArgumentParser(argparse.ArgumentParser):
    """Ensure CLI usage/flag errors exit with code 1 instead of argparse default 2."""

    def error(self, message: str) -> None:
        self.print_usage(sys.stderr)
        sys.stderr.write(f"error: {message}\n")
        raise SystemExit(1)


def count_words(text: str) -> int:
    return len(re.findall(r"\S+", text))


def strip_fenced_blocks(text: str) -> tuple[str, bool]:
    """Return text with fenced code blocks removed and a boolean for balanced fences."""
    lines = text.splitlines()
    in_fence = False
    fence_char = ""
    fence_len = 0
    kept: list[str] = []
    for line in lines:
        stripped = line.lstrip()
        m = re.match(r"^(`{3,}|~{3,})", stripped)
        if m:
            marker = m.group(1)
            if not in_fence:
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
            elif marker[0] == fence_char and len(marker) >= fence_len and stripped[len(marker):].strip() == "":
                in_fence = False
                fence_char = ""
                fence_len = 0
            continue
        if not in_fence:
            kept.append(line)
    return "\n".join(kept), (not in_fence)


def extract_placeholders(text: str) -> set[str]:
    found: set[str] = set()
    for pat in PLACEHOLDER_PATTERNS:
        for match in pat.finditer(text):
            token = match.group(0).rstrip(".,;:)")
            if len(token) >= 2:
                found.add(token)
    return found


def check_xml_delimiters(text_no_fences: str, orig_text: str) -> list[str]:
    """Check balanced XML-style tags outside inline code spans."""
    cleaned = re.sub(r"`[^`\n]+`", "", text_no_fences)
    orig_single_tags = set(re.findall(r"<([A-Za-z][A-Za-z0-9_-]*)>", orig_text))
    tag_re = re.compile(r"<(/?)([A-Za-z][A-Za-z0-9_-]*)(?:\s[^<>]*?)?(/?)>")
    stack: list[str] = []
    issues: list[str] = []

    for m in tag_re.finditer(cleaned):
        closing, name, self_closing = m.group(1), m.group(2), m.group(3)
        lower = name.lower()
        if self_closing or lower in HTML_VOID_TAGS:
            continue
        if not closing:
            stack.append(name)
        else:
            if stack and stack[-1] == name:
                stack.pop()
            elif name in stack:
                while stack and stack[-1] != name:
                    unclosed = stack.pop()
                    issues.append(f"unclosed XML tag <{unclosed}> before </{name}>")
                stack.pop()
            else:
                issues.append(f"unexpected closing XML tag </{name}>")

    for unclosed in stack:
        # Ignore placeholder tags that already appeared verbatim in orig without a close tag
        if unclosed in orig_single_tags and f"</{unclosed}>" not in orig_text:
            continue
        issues.append(f"unclosed XML tag <{unclosed}>")

    return issues


def check_all_caps_runs(text_no_fences: str) -> list[str]:
    """Flag 4+ consecutive ALL-CAPS words (>=3 alpha chars each) outside code."""
    cleaned = re.sub(r"`[^`\n]+`", "", text_no_fences)
    matches = re.findall(r"\b(?:[A-Z]{3,}\s+){3,}[A-Z]{3,}\b", cleaned)
    return [m.strip() for m in matches]


def audit(tier: int, orig_text: str, new_text: str) -> tuple[int, dict[str, Any]]:
    orig_words = count_words(orig_text)
    new_words = count_words(new_text)

    # Check 1: Tier length / expansion ceiling (exit 2)
    length_issues: list[str] = []
    max_words = TIER_MAX_WORDS[tier]
    if tier == 0:
        expansion_limit = math.ceil(orig_words * 1.3)
        if new_words > max_words and new_words > expansion_limit:
            length_issues.append(
                f"Tier 0 length {new_words} words exceeds both {max_words}-word cap "
                f"and 1.3x original ({expansion_limit} words)"
            )
    else:
        if new_words > max_words:
            length_issues.append(
                f"Tier {tier} length {new_words} words exceeds {max_words}-word cap"
            )

    # Check 2: Folklore / overtriggering / TFQ-Unknown trap (exit 3)
    new_no_fences, fences_balanced = strip_fenced_blocks(new_text)
    folklore_issues: list[str] = []
    for label, pat in FOLKLORE_PATTERNS:
        for m in pat.finditer(new_no_fences):
            folklore_issues.append(f"{label}: {m.group(0)!r}")

    for run in check_all_caps_runs(new_no_fences):
        folklore_issues.append(f"all_caps_wall: {run!r}")

    if BINARY_TFQ_RE.search(new_no_fences) and UNKNOWN_TRAP_RE.search(new_no_fences):
        if not UNKNOWN_TRAP_RE.search(orig_text):
            folklore_issues.append(
                "binary_tfq_unknown_trap: added 'Unknown'/'Uncertain' option to binary classifier"
            )

    # Check 3: Preserved placeholders/paths & balanced delimiters (exit 4)
    integrity_issues: list[str] = []
    orig_tokens = extract_placeholders(orig_text)
    for token in sorted(orig_tokens):
        if token not in new_text:
            integrity_issues.append(f"dropped user token: {token}")

    if not fences_balanced:
        integrity_issues.append("unclosed Markdown fenced code block")

    integrity_issues.extend(check_xml_delimiters(new_no_fences, orig_text))

    # Determine exit code (priority: 4 > 3 > 2 > 0)
    if integrity_issues:
        exit_code = 4
    elif folklore_issues:
        exit_code = 3
    elif length_issues:
        exit_code = 2
    else:
        exit_code = 0

    report: dict[str, Any] = {
        "status": "pass" if exit_code == 0 else "fail",
        "exit_code": exit_code,
        "tier": tier,
        "metrics": {
            "orig_words": orig_words,
            "new_words": new_words,
            "tier_max_words": max_words,
            "expansion_ratio": round(new_words / orig_words, 2) if orig_words > 0 else 0.0,
        },
        "issues": {
            "length": length_issues,
            "folklore": folklore_issues,
            "integrity": integrity_issues,
        },
    }
    return exit_code, report


def format_text(report: dict[str, Any]) -> str:
    m = report["metrics"]
    lines = [
        f"Status: {report['status'].upper()} (exit {report['exit_code']})",
        f"Tier {report['tier']} | Words: {m['orig_words']} -> {m['new_words']} "
        f"(cap {m['tier_max_words']}, ratio {m['expansion_ratio']}x)",
    ]
    for category in ("length", "folklore", "integrity"):
        items = report["issues"][category]
        if items:
            lines.append(f"[{category}]")
            for item in items:
                lines.append(f"  - {item}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = Exit1ArgumentParser(
        prog="audit_prompt.py",
        description="Audit a rewritten prompt for tier length caps, folklore, placeholders, and delimiters.",
    )
    parser.add_argument("--tier", required=True, type=int, choices=[0, 1, 2, 3], help="Target proportionality tier (0-3).")
    parser.add_argument("--orig", required=True, type=Path, help="Path to the original prompt UTF-8 text file.")
    parser.add_argument("--new", required=True, type=Path, help="Path to the rewritten prompt UTF-8 text file.")
    parser.add_argument("--format", choices=["json", "text"], default="json", help="Output format (default: json).")

    args = parser.parse_args(argv)

    try:
        orig_text = args.orig.read_text(encoding="utf-8")
    except OSError as exc:
        sys.stderr.write(f"error: unable to read --orig file '{args.orig}': {exc}\n")
        return 1

    try:
        new_text = args.new.read_text(encoding="utf-8")
    except OSError as exc:
        sys.stderr.write(f"error: unable to read --new file '{args.new}': {exc}\n")
        return 1

    exit_code, report = audit(args.tier, orig_text, new_text)

    if args.format == "json":
        print(json.dumps(report, indent=2))
    else:
        print(format_text(report))

    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
