"""Collect dated public quota notices. Keep only factual metadata and source links."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "content" / "quota-events.json"
BASE = "https://airesetalert.com"
PROVIDERS = {"codex": "/", "claude": "/claude-code/", "gemini": "/gemini/"}


class Notices(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.row = None
        self.sources = []

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        href = data.get("href", "")
        if tag == "a":
            if "reset-row" in data.get("class", "").split() and re.fullmatch(r"/reset/[a-zA-Z0-9-]+/", href):
                self.row = {"detail": BASE + href}
            parsed = urlsplit(href)
            if parsed.scheme == "https" and parsed.netloc in {"x.com", "twitter.com"} and re.fullmatch(r"/[A-Za-z0-9_]+/status/\d+/?", parsed.path):
                self.sources.append(href)
            elif parsed.scheme == "https" and parsed.netloc in {"openai.com", "anthropic.com", "www.anthropic.com", "blog.google", "support.claude.com", "antigravity.google"} and len(parsed.path) > 2:
                self.sources.append(href)
        if self.row is not None:
            if tag == "time" and data.get("datetime"):
                self.row["time"] = data["datetime"]
            if "reset-row-main" in data.get("class", "").split():
                title = data.get("title", "")
                self.row["kind"] = next((key for word, key in [("重置卡", "credit"), ("额度政策", "policy"), ("额度重置", "reset")] if word in title), "update")
                self.row["scope"] = "paid" if "所有付费用户" in title else "all" if "所有用户" in title or "所有 Claude Code 用户" in title else "selected"

    def handle_endtag(self, tag):
        if tag == "a" and self.row is not None:
            if all(key in self.row for key in ("time", "kind", "scope")):
                datetime.fromisoformat(self.row["time"].replace("Z", "+00:00"))
                self.rows.append(self.row)
            self.row = None


def read(url):
    req = Request(url, headers={"User-Agent": "Niege-Quota-Calendar/1.0 (+https://niege9292.github.io/tools/quota-returned/)"})
    with urlopen(req, timeout=25) as response:
        if urlsplit(response.geturl()).netloc != "airesetalert.com":
            raise ValueError("Unexpected data source")
        parser = Notices()
        parser.feed(response.read(2_000_000).decode("utf-8"))
        return parser


def collect(key, previous):
    rows = read(BASE + PROVIDERS[key]).rows
    if not rows:
        raise ValueError("No dated notices for " + key)
    history = {r["detail"]: r for r in previous}
    for i, row in enumerate(rows[:6]):
        cached = history.get(row["detail"], {})
        if i == 0 or not cached.get("source") or cached.get("time") != row["time"]:
            sources = read(row["detail"]).sources
            if not sources:
                continue
            row["source"] = sources[-1]
        else:
            row["source"] = cached["source"]
        history[row["detail"]] = row
    if not history:
        raise ValueError("No sourced events for " + key)
    return sorted(history.values(), key=lambda r: r["time"], reverse=True)


if __name__ == "__main__":
    previous = json.loads(OUTPUT.read_text())["providers"] if OUTPUT.exists() else {}
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs = {key: pool.submit(collect, key, previous.get(key, [])) for key in PROVIDERS}
        providers = {key: job.result() for key, job in jobs.items()}
    checked = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
    body = json.dumps({"checked_on": checked, "providers": providers}, ensure_ascii=False, indent=2)
    OUTPUT.write_text(body + "\n", encoding="utf-8")
