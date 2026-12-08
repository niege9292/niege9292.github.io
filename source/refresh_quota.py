"""Merge public quota announcements into the site's bilingual snapshot."""
from argparse import ArgumentParser
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "content" / "quota-events.json"
SHANGHAI = timezone(timedelta(hours=8))
PROVIDERS = {
    "codex": ("codex", "Codex", {"thsottiaux", "openaidevs", "openai", "chatgptapp"}),
    "claude-code": ("claude", "Claude Code", {"claudedevs", "claudeai", "anthropicai", "lydiahallie", "bcherny"}),
    "antigravity": ("gemini", "Antigravity", {"_mohansolo", "google", "googleai", "googledeepmind", "antigravity", "sundarpichai"}),
}
OFFICIAL_DOMAINS = {
    "codex": {"openai.com", "help.openai.com", "developers.openai.com"},
    "claude": {"anthropic.com", "www.anthropic.com", "support.claude.com", "claude.com"},
    "gemini": {"blog.google", "antigravity.google", "ai.google.dev", "support.google.com"},
}
KINDS = {
    "usage_reset": ("reset", "额度重置", "Quota reset"),
    "reset_card": ("credit", "重置卡发放", "Reset credits issued"),
    "credit_grant": ("credit", "额度补偿", "Credits granted"),
    "policy": ("policy", "额度规则更新", "Limit policy update"),
}
STAGES = {"completed", "announced", "scheduled", "rolling_out", "confirmed"}


def timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.astimezone(timezone.utc) if parsed.tzinfo else None
    except ValueError:
        return None


def official_url(value, provider, handles):
    if not isinstance(value, str):
        return None
    try:
        url = urlsplit(value)
        if url.scheme != "https" or url.username or url.password or url.port:
            return None
    except ValueError:
        return None
    if url.hostname in ("x.com", "twitter.com"):
        post = re.fullmatch(r"/([A-Za-z0-9_]+)/status/(\d+)/?", url.path)
        if post and post[1].lower() in handles:
            return f"https://x.com/{post[1]}/status/{post[2]}"
        return None
    if url.hostname in OFFICIAL_DOMAINS[provider] and url.path not in ("", "/"):
        return url._replace(query="", fragment="").geturl()
    return None


def clean_text(value, length=200):
    if not isinstance(value, str):
        return ""
    value = re.sub(r"https?://\S+", "", value)
    return " ".join(value.split())[:length].rstrip()


def quote_excerpt(value):
    excerpt = clean_text(value, 350)
    if not excerpt or re.search(r"[\u3400-\u9fff]", excerpt):
        return ""
    words = excerpt.split()
    return " ".join(words[:23]) + ("…" if len(words) > 23 else "")


def make_record(event, now):
    provider = PROVIDERS.get(event.get("tool"))
    kind = KINDS.get(event.get("type"))
    if not provider or not kind or event.get("stage") not in STAGES:
        return None
    key, name, handles = provider
    posts = list(reversed(event.get("posts") or []))
    for post in posts + (event.get("sources") or []):
        if not isinstance(post, dict):
            continue
        source = official_url(post.get("url"), key, handles)
        if source:
            break
    else:
        return None
    # The timestamp describes the linked notice. A planned reset can still be pending.
    at = timestamp(post.get("at") or event.get("announcedAt") or event.get("completedAt"))
    if not at or at > now + timedelta(minutes=5):
        return None
    planned = event["stage"] != "completed" or post.get("role") == "announce"
    en = {
        key: value for key, value in ((event.get("i18n") or {}).get("en") or {}).items()
        if isinstance(value, str) and not re.search(r"[\u3400-\u9fff]", value)
    }
    scope_zh = clean_text(event.get("scope")) or "适用套餐见公告"
    scope_en = clean_text(en.get("scope")) or "See announcement for eligible plans"
    scope = {"所有付费用户": "paid", "所有用户": "all"}.get(scope_zh, "selected")
    summary_zh = clean_text(event.get("summary"))
    summary_en = clean_text(en.get("summary"))
    if planned:
        # Feed summaries sometimes describe a rollout as already complete.
        summary_zh = f"{name} 已发布{kind[1]}公告。"
        summary_en = f"{name} published a notice: {kind[2].lower()}."
    context_zh = clean_text(event.get("occasion")) or f"适用范围为{scope_zh}。具体到账以账户用量页为准。"
    context_en = clean_text(en.get("occasion")) or f"Affected accounts: {scope_en}. See account usage for delivery."
    details = {
        "announcement": {
            "zh": summary_zh or f"{name} 发布了{kind[1]}公告。",
            "en": summary_en or f"{name} published a quota notice.",
        },
        "context": {"zh": context_zh, "en": context_en},
        "scope": {"zh": scope_zh, "en": scope_en},
    }
    if planned:
        details["scope"] = {"zh": scope_zh + " · 已公告", "en": scope_en + " · Announced"}
    quote = quote_excerpt(post.get("text"))
    if quote:
        details["quote"] = quote
    record = {
        "time": at.isoformat(timespec="seconds").replace("+00:00", "Z"),
        "kind": kind[0], "scope": scope, "source": source, "details": details,
    }
    event_id = event.get("id")
    if isinstance(event_id, str) and re.fullmatch(r"[A-Za-z0-9_-]{1,160}", event_id):
        record["event_id"] = event_id
    return key, record


def refresh(snapshot, payload, now):
    events = payload.get("events")
    if not isinstance(events, list) or not events:
        raise ValueError("Feed did not contain a valid event list")
    providers = snapshot["providers"]
    candidates = {key: [] for key in providers}
    for event in events:
        if isinstance(event, dict):
            record = make_record(event, now)
            if record:
                key, value = record
                candidates[key].append(value)
    if not all(candidates.values()):
        raise ValueError("Feed did not provide verified source links for all three platforms")

    added = 0
    for key, incoming in candidates.items():
        current = providers[key]
        newest = max(timestamp(row["time"]) for row in current)
        known = {row["source"].casefold().rstrip("/") for row in current}
        tracked = {row["event_id"]: row for row in current if "event_id" in row}
        for record in sorted(incoming, key=lambda row: row["time"], reverse=True):
            identity = record["source"].casefold().rstrip("/")
            event_id = record.get("event_id")
            old = tracked.get(event_id)
            if old:
                if record["time"] >= old["time"] and (identity not in known or old["source"] == record["source"]):
                    old.update(record)
                    known.add(identity)
                continue
            if identity in known or timestamp(record["time"]) < newest:
                continue
            current.append(record)
            known.add(identity)
            if event_id:
                tracked[event_id] = record
            added += 1
        current.sort(key=lambda row: timestamp(row["time"]), reverse=True)
    snapshot["checked_on"] = now.astimezone(SHANGHAI).date().isoformat()
    snapshot["checked_at"] = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    return added


def main():
    arguments = ArgumentParser()
    arguments.add_argument("feed", type=Path)
    arguments.add_argument("--snapshot", type=Path, default=SNAPSHOT)
    args = arguments.parse_args()
    path = args.snapshot
    data = json.loads(path.read_text(encoding="utf-8"))
    payload = json.loads(args.feed.read_text(encoding="utf-8"))
    added = refresh(data, payload, datetime.now(timezone.utc))
    with NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as output:
        output.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        temporary = Path(output.name)
    temporary.replace(path)
    print(f"Checked all three providers and added {added} new quota events.")


if __name__ == "__main__":
    main()
