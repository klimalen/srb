#!/usr/bin/env python3
"""Rebuild the English deck from data/english-notes.txt.

Lines look like «Adjust — корректировать». A repeated English phrase keeps
its first place and absorbs a new translation only when it adds meaning.
The call-pattern section is batch 1, and a later «Добавлено N» line starts
batch N, so newer words enter the deck before the older backlog.
"""

import csv
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NOTES_PATH = ROOT / "data" / "english-notes.txt"
CSV_PATH = ROOT / "data" / "english.csv"
JS_PATH = ROOT / "js" / "english.js"

SEPARATOR = " — "
CONSTRUCTIONS = "Самые полезные конструкции"


def fnv1a(text: str) -> str:
    digest = 2166136261
    for char in text:
        digest ^= ord(char)
        digest = (digest * 16777619) & 0xFFFFFFFF
    return f"w{digest:08x}"


def clean(text: str) -> str:
    text = unicodedata.normalize("NFC", text).strip()
    text = text.replace("’", "'").replace("‘", "'").replace("…", "...")
    return re.sub(r"\s+", " ", text)


def key_of(english: str) -> str:
    folded = clean(english).casefold()
    return folded.strip(" .!?")


def gloss_key(text: str) -> str:
    text = clean(text).casefold().strip(" .")
    return text.replace("...", "")


def gloss_words(text: str) -> set[str]:
    return set(re.findall(r"[0-9a-zа-яё%]+", gloss_key(text), flags=re.IGNORECASE))


def merge_russian(current: str, extra: str) -> str:
    if gloss_key(extra) == gloss_key(current):
        return current
    current_words = gloss_words(current)
    extra_words = gloss_words(extra)
    if extra_words <= current_words:
        return current
    if current_words <= extra_words:
        return extra
    return f"{current} / {extra}"


def parse_notes(text: str) -> list[dict]:
    batch = 0
    entries = []
    index_by_key = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith(CONSTRUCTIONS):
            batch = 1
            continue
        if line.startswith("Добавлено "):
            raw_batch = line.split(" ", 1)[1].strip()
            if not raw_batch.isdigit():
                raise SystemExit(f"партия должна быть числом: {line!r}")
            batch = int(raw_batch)
            continue
        if SEPARATOR not in line:
            continue
        english, russian = line.split(SEPARATOR, 1)
        english = clean(english)
        russian = clean(russian)
        if english[-1:] not in ".?!" and russian.endswith("."):
            russian = russian[:-1].rstrip()
        if not english or not russian:
            raise SystemExit(f"пустая карточка: {line!r}")
        key = key_of(english)
        if key in index_by_key:
            entry = entries[index_by_key[key]]
            entry["russian"] = merge_russian(entry["russian"], russian)
            if batch and not entry["added"]:
                entry["added"] = batch
            continue
        index_by_key[key] = len(entries)
        entries.append({"english": english, "russian": russian, "added": batch})
    return entries


def main() -> None:
    entries = parse_notes(NOTES_PATH.read_text(encoding="utf-8"))
    seen = {}
    payload = []
    for entry in entries:
        base = fnv1a("en\n" + entry["english"] + "\n" + entry["russian"])
        count = seen.get(base, 0)
        seen[base] = count + 1
        entry_id = base if count == 0 else f"{base}-{count + 1}"
        row = {
            "id": entry_id,
            "english": entry["english"],
            "russian": entry["russian"],
        }
        if entry["added"]:
            row["added"] = entry["added"]
        payload.append(row)

    ids = [row["id"] for row in payload]
    if len(ids) != len(set(ids)):
        raise SystemExit("english ids are not unique")

    with CSV_PATH.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle, lineterminator="\r\n")
        writer.writerow(["Английский", "Перевод на русский", "Добавлено"])
        for row in payload:
            writer.writerow([row["english"], row["russian"], row.get("added", 0)])

    JS_PATH.write_text(
        "export const english = " + json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"wrote {len(payload)} english cards")


if __name__ == "__main__":
    main()
