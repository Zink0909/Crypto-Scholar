#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
generate_site_data.py

Goal (MVP, but future-proof):
- Put all messy parsing/cleaning into the script (NOT the React pages).
- Output structured, predictable TS data:
    papers.ts  -> authors: string[], keywords: string[]
    history.ts -> unchanged shape (date/count), so frontend won't break.

Usage:
python3 scripts/generate_site_data.py \
  --xlsx path/to/Journals_updated_YYYY-MM-DD.xlsx \
  --csv  path/to/citations_history.csv \
  --outdir src/data
"""

import argparse
import json
import re
from pathlib import Path

import pandas as pd

OK_STATUSES = {"OK", "OK_ZERO"}


# -------------------------
# Basic helpers
# -------------------------

def normalize_id(x: str) -> str:
    if x is None:
        return ""
    return str(x).strip().lower()


def ts_escape_str(s: str) -> str:
    """Escape for TS double-quoted string."""
    if s is None:
        return ""
    s = str(s)
    s = s.replace("\r\n", " ").replace("\n", " ").replace("\r", " ")
    s = s.replace("\u2028", " ").replace("\u2029", " ")
    s = s.replace("\\", "\\\\").replace('"', '\\"')
    s = " ".join(s.split())
    return s


def ts_string_literal(s: str) -> str:
    """Return a TS-compatible JSON string literal (double-quoted)."""
    # json.dumps already does correct escaping for quotes/backslashes/newlines.
    # keep ensure_ascii=False so Chinese etc stays readable.
    return json.dumps("" if s is None else str(s), ensure_ascii=False)


def parse_run_date_to_month(run_date_utc: str) -> str | None:
    # examples: "2026-02-01 17:00 UTC"
    s = str(run_date_utc).replace(" UTC", "")
    dt = pd.to_datetime(s, errors="coerce")
    if pd.isna(dt):
        return None
    return f"{dt.year:04d}-{dt.month:02d}"


# -------------------------
# Parsing authors / keywords
# -------------------------

_SPLIT_SEPS_AUTHORS = [
    ";", "；", "\n", "|",
]
_SPLIT_SEPS_KEYWORDS = [
    ";", "；", ",", "，", "\n", "|",
]


def _normalize_separators(s: str, seps: list[str]) -> str:
    if s is None:
        return ""
    s = str(s)
    # common “and” connectors in author lists
    s = re.sub(r"\s+(and|&)\s+", "; ", s, flags=re.IGNORECASE)
    # unify separators to ";"
    for sep in seps:
        s = s.replace(sep, ";")
    # collapse repeated separators
    s = re.sub(r";\s*;+", ";", s)
    return s


def parse_authors_to_list(raw: str) -> list[str]:
    """
    Robust author parser (MVP but practical):
    1) Normalize separators: ;, Chinese ;, newlines, pipes, and "and/&" -> ';'
    2) Split on ';' first (safe).
    3) For each segment, decide whether commas represent multiple authors
       or a single "Last, First" style name.
    """

    if raw is None:
        return []
    s = " ".join(str(raw).split())
    if not s:
        return []

    # normalize connectors
    s = re.sub(r"\s+(and|&)\s+", "; ", s, flags=re.IGNORECASE)

    # unify common separators to ';'
    for sep in ["；", "\n", "|", ";"]:
        s = s.replace(sep, ";")
    s = re.sub(r";\s*;+", ";", s).strip("; ").strip()

    segments = [seg.strip() for seg in s.split(";") if seg.strip()]

    def looks_like_last_first(name: str) -> bool:
        # Heuristic: exactly one comma, both sides look like name tokens
        # e.g., "Brunnermeier, Markus" or "Kogan, Shimon"
        if name.count(",") != 1:
            return False
        left, right = [x.strip() for x in name.split(",")]
        if not left or not right:
            return False
        # If right side is very short like initials, still ok
        # Avoid cases like "Auer, Cyril Monnet, Hyun Song Shin" (has >1 comma anyway)
        left_tokens = left.split()
        right_tokens = right.split()
        return (1 <= len(left_tokens) <= 3) and (1 <= len(right_tokens) <= 3)

    out: list[str] = []
    for seg in segments:
        # If segment has multiple commas, it is almost certainly a list of authors
        # like "Auer, Monnet, Shin" (first-last style not possible with >1 comma)
        if seg.count(",") >= 2:
            parts = [p.strip() for p in seg.split(",") if p.strip()]
            out.extend(parts)
            continue

        # If exactly one comma, decide:
        if seg.count(",") == 1:
            if looks_like_last_first(seg):
                out.append(seg.strip())
            else:
                # Likely "A, B" (two authors)
                parts = [p.strip() for p in seg.split(",") if p.strip()]
                out.extend(parts)
            continue

        # No comma => single author name
        out.append(seg.strip())

    # de-dupe (case-insensitive), preserve order
    seen = set()
    final = []
    for a in out:
        key = a.lower()
        if key and key not in seen:
            seen.add(key)
            final.append(normalize_author_case(a))

    return final



def parse_keywords_to_list(raw: str) -> list[str]:
    if raw is None:
        return []
    s = " ".join(str(raw).split())
    if not s:
        return []

    s = _normalize_separators(s, _SPLIT_SEPS_KEYWORDS)

    parts = [p.strip() for p in s.split(";")]
    parts = [p for p in parts if p]

    # Normalize: keep original casing? up to you.
    # I recommend lowercasing for consistent aggregation.
    parts = [p.lower() for p in parts]

    seen = set()
    out = []
    for p in parts:
        if p and p not in seen:
            seen.add(p)
            out.append(p)
    return out


def normalize_author_case(name: str) -> str:
    """
    Normalize author name to Title Case:
    - Each word capitalized
    - Preserve initials like 'M.' or 'J.'
    """
    if not name:
        return name

    parts = name.strip().split()
    out = []

    for p in parts:
        # Preserve initials or roman numerals
        if re.fullmatch(r"[A-Z]\.", p):
            out.append(p)
        elif re.fullmatch(r"[IVX]+", p):
            out.append(p)
        else:
            out.append(p[0].upper() + p[1:].lower())

    return " ".join(out)

# -------------------------
# XLSX loader
# -------------------------

def _pick_first_existing_col(df: pd.DataFrame, candidates: list[str]) -> str:
    for c in candidates:
        if c in df.columns:
            return c
    raise ValueError(f"Missing required column. Tried: {candidates}. Present: {list(df.columns)}")


def load_latest_papers_from_xlsx(xlsx_path: Path) -> pd.DataFrame:
    df = pd.read_excel(xlsx_path)

    # Be robust to column naming drift (and the "Titile" typo).
    c_title = _pick_first_existing_col(df, ["Title", "Titile", "titile", "title"])
    c_journal = _pick_first_existing_col(df, ["Journal", "journal"])
    c_url = _pick_first_existing_col(df, ["Url", "URL", "url"])
    c_year = _pick_first_existing_col(df, ["Date accepted", "Year", "year"])
    c_authors = _pick_first_existing_col(df, ["Authors", "authors"])
    c_area = _pick_first_existing_col(df, ["Relevant Areas", "Area", "area"])
    c_keywords = _pick_first_existing_col(df, ["Keywords", "keywords"])
    c_citations = _pick_first_existing_col(df, ["Citation count", "Citations", "citations"])
    c_id = _pick_first_existing_col(df, ["Paper ID", "paper_id", "ID", "id"])

    out = df[[c_title, c_journal, c_url, c_year, c_authors, c_area, c_keywords, c_citations, c_id]].copy()
    out.columns = ["title", "journal", "url", "year", "authors_raw", "area", "keywords_raw", "citations", "id"]

    out["id"] = out["id"].apply(normalize_id)

    # numeric citations
    out["citations"] = pd.to_numeric(out["citations"], errors="coerce").fillna(0).astype(int)

    # keep most informative row per id
    out = out.sort_values(["id", "citations"], ascending=[True, False]).drop_duplicates(subset=["id"], keep="first")

    # extract year as YYYY
    out["year"] = out["year"].astype(str).str.extract(r"(\d{4})", expand=False).fillna("")

    # fill strings
    for c in ["title", "journal", "url", "area", "authors_raw", "keywords_raw"]:
        out[c] = out[c].fillna("").astype(str)

    # parse to structured lists
    out["authors"] = out["authors_raw"].apply(parse_authors_to_list)
    out["keywords"] = out["keywords_raw"].apply(parse_keywords_to_list)

    return out


# -------------------------
# History builder
# -------------------------

def build_monthly_history(csv_path: Path) -> tuple[dict, list[str]]:
    df = pd.read_csv(csv_path)

    # normalize
    df["paper_id"] = df["paper_id"].apply(normalize_id)
    df["month"] = df["run_date_utc"].apply(parse_run_date_to_month)
    df = df[df["month"].notna()].copy()

    # sort by actual run_date within month
    df["_dt"] = pd.to_datetime(df["run_date_utc"].astype(str).str.replace(" UTC", ""), errors="coerce")
    df = df[df["_dt"].notna()].sort_values(["paper_id", "month", "_dt"])

    # OK statuses are "true" values
    df_ok = df[df["status"].isin(OK_STATUSES)].copy()
    df_ok["citations"] = pd.to_numeric(df_ok["citations"], errors="coerce")

    months = sorted(df["month"].dropna().unique().tolist())

    # For each (paper_id, month): last OK value in that month
    last_ok = (
        df_ok.dropna(subset=["citations"])
        .groupby(["paper_id", "month"], as_index=False)
        .last()[["paper_id", "month", "citations"]]
    )

    paper_ids = sorted(df["paper_id"].unique().tolist())
    by_paper = {pid: {m: None for m in months} for pid in paper_ids}

    for _, r in last_ok.iterrows():
        by_paper[r["paper_id"]][r["month"]] = int(r["citations"])

    # Keep current behavior (fill-forward from 0) to avoid breaking frontend assumptions.
    history: dict[str, list[dict]] = {}
    for pid in paper_ids:
        prev = 0
        arr = []
        for m in months:
            v = by_paper[pid][m]
            if v is None:
                v = prev
            else:
                prev = v
            arr.append({"date": m, "count": int(v)})
        history[pid] = arr

    return history, months


# -------------------------
# TS writers
# -------------------------

def write_papers_ts(out_path: Path, papers_df: pd.DataFrame, latest_count_by_id: dict[str, int]) -> None:
    lines: list[str] = []
    lines.append("export const papers = [")

    for _, r in papers_df.iterrows():
        pid = r["id"]

        # IMPORTANT: do NOT let history overwrite snapshot downward.
        # If history is stale/zero, keep snapshot. If history is higher, take max.
        snap_cites = int(r["citations"])
        hist_cites = int(latest_count_by_id.get(pid, 0))
        citations = max(snap_cites, hist_cites)

        authors_list = r["authors"] if isinstance(r["authors"], list) else []
        keywords_list = r["keywords"] if isinstance(r["keywords"], list) else []

        lines.append("  {")
        lines.append(f'    id: "{ts_escape_str(pid)}",')
        lines.append(f'    title: "{ts_escape_str(r["title"])}",')
        lines.append(f'    journal: "{ts_escape_str(r["journal"])}",')
        lines.append(f'    url: "{ts_escape_str(r["url"])}",')
        lines.append(f'    year: "{ts_escape_str(r["year"])}",')

        # arrays (JSON syntax is valid TS)
        lines.append(f"    authors: {json.dumps(authors_list, ensure_ascii=False)},")
        lines.append(f'    area: "{ts_escape_str(r["area"])}",')
        lines.append(f"    keywords: {json.dumps(keywords_list, ensure_ascii=False)},")

        lines.append(f"    citations: {citations},")
        lines.append("  },")

    lines.append("];")
    out_path.write_text("\n".join(lines), encoding="utf-8")


def write_history_ts(out_path: Path, history: dict[str, list[dict]]) -> None:
    lines: list[str] = []
    lines.append("export const CITATION_HISTORY: Record<string, any[]> = {")
    for pid in sorted(history.keys()):
        lines.append(f'  "{ts_escape_str(pid)}": [')
        for point in history[pid]:
            lines.append(f"    {{ date: '{point['date']}', count: {int(point['count'])} }},")
        lines.append("  ],")
    lines.append("};")
    out_path.write_text("\n".join(lines), encoding="utf-8")


# -------------------------
# Main
# -------------------------

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--xlsx", required=True, help="Latest journals snapshot xlsx (e.g., Journals_updated_2026-02-01.xlsx)")
    ap.add_argument("--csv", required=True, help="citations_history.csv")
    ap.add_argument("--outdir", default="src/data", help="Output dir for papers.ts and history.ts")
    args = ap.parse_args()

    xlsx_path = Path(args.xlsx)
    csv_path = Path(args.csv)
    outdir = Path(args.outdir)
    outdir.mkdir(parents=True, exist_ok=True)

    papers_df = load_latest_papers_from_xlsx(xlsx_path)
    history, months = build_monthly_history(csv_path)

    latest_count_by_id: dict[str, int] = {}
    if months:
        for pid, arr in history.items():
            latest_count_by_id[pid] = int(arr[-1]["count"])

    # Quality report (simple, but helps you stop guessing)
    paper_ids = set(papers_df["id"].tolist())
    hist_ids = set(history.keys())

    matched = len(paper_ids & hist_ids)
    only_papers = sorted(list(paper_ids - hist_ids))[:20]
    only_hist = sorted(list(hist_ids - paper_ids))[:20]

    write_papers_ts(outdir / "papers.ts", papers_df, latest_count_by_id)
    write_history_ts(outdir / "history.ts", history)

    print(f"[OK] wrote: {outdir/'papers.ts'}")
    print(f"[OK] wrote: {outdir/'history.ts'}")
    print(f"[OK] months: {months}")
    print(f"[REPORT] papers: {len(paper_ids)} | history: {len(hist_ids)} | matched: {matched}")
    if only_papers:
        print(f"[REPORT] papers without history (first 20): {only_papers}")
    if only_hist:
        print(f"[REPORT] history without papers (first 20): {only_hist}")


if __name__ == "__main__":
    main()
