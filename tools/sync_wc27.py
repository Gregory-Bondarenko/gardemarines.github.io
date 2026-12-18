"""Build the public schedule from the opt-in Export tab only."""
import csv
import io
import json
import os
import re
from datetime import datetime
from pathlib import Path
from urllib.request import urlopen

OUTPUT = Path(__file__).resolve().parents[1] / "assets/data/wc27.json"
HEADER = "match_id date time_msk opponent stage type status wins losses".split()
STAGES = {"", "Подготовка", "Группа", "1/8 финала", "1/4 финала",
          "1/2 финала", "Финал", "За 3 место"}


def parse(source):
    rows = [r for r in csv.reader(io.StringIO(source), strict=True) if any(r)]
    if len(rows) < 2 or rows.pop(0) != HEADER:
        raise ValueError("Invalid Export header")
    footer = rows.pop()
    if footer[:2] != ["END_WC27", str(len(rows))] or len(rows) > 100:
        raise ValueError("Incomplete export")
    seen = set()
    games = []
    for row in rows:
        key, date, time, opponent, stage, kind, status, wins, losses = row
        if key in seen or not re.fullmatch(r"W27-\d{3}", key):
            raise ValueError("Invalid match ID")
        seen.add(key)
        if not re.fullmatch(r"\[?[A-Za-z0-9_-]{1,12}\]?", opponent):
            raise ValueError("Expected fleet tag")
        if stage not in STAGES or kind not in ("WC27", "Scrim", "ELO"):
            raise ValueError("Unknown format or stage")
        start = datetime.strptime(date + " " + time, "%Y-%m-%d %H:%M")
        game = dict(start=start.isoformat(timespec="minutes") + "+03:00",
                    opponent=opponent, stage=stage, type=kind)
        if status == "Проведён" and re.fullmatch("[0-6]", wins) and re.fullmatch("[0-6]", losses):
            a, b = int(wins), int(losses)
            if not 1 <= a+b <= 6:
                raise ValueError("Invalid score")
            if kind == "WC27" and (stage in ("", "Подготовка") or a == b or
                                    max(a, b) != (2 if stage == "Группа" else 3)):
                raise ValueError("Invalid WC27 result")
            game["score"] = [a, b]
        elif status != "План" or wins or losses:
            raise ValueError("Invalid status")
        games.append(game)
    return sorted(games, key=lambda g: (g["start"], g["opponent"]))


def sync():
    sheet = os.environ["WC27_SHEET_ID"]
    if not re.fullmatch(r"[\w-]+", sheet):
        raise ValueError("Invalid spreadsheet ID")
    url = f"https://docs.google.com/spreadsheets/d/{sheet}/export?format=csv&gid=27010&range=A4:I105"
    with urlopen(url, timeout=30) as response:
        if response.headers.get_content_type() != "text/csv":
            raise ValueError("Expected CSV")
        games = parse(response.read(256000).decode("utf-8-sig"))
    data = json.dumps(games, ensure_ascii=False, indent=2) + "\n"
    if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != data:
        tmp = OUTPUT.with_suffix(".tmp")
        tmp.write_bytes(data.encode())
        tmp.replace(OUTPUT)
    print(f"Validated {len(games)} matches")


if __name__ == "__main__":
    try:
        sync()
    except Exception as exc:
        # Never echo the source URL or rejected row into public Actions logs.
        raise SystemExit("Schedule update failed: " + type(exc).__name__) from None
