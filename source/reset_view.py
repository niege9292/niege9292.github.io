"""Public reset history and syndication, from the same set of dated notices."""
from datetime import datetime, timezone, timedelta
from html import escape
import json
from pathlib import Path

PROVIDERS = {"codex": "Codex", "claude": "Claude Code", "gemini": "Gemini · Antigravity"}
KINDS = {"reset": ("额度重置", "Quota reset"), "credit": ("重置卡发放", "Reset credits issued"), "policy": ("额度规则更新", "Limit policy update"), "update": ("额度动态", "Quota update")}
SCOPES = {"paid": ("付费用户", "Paid accounts"), "all": ("所有用户", "All users"), "selected": ("适用套餐见公告", "See announcement for eligible plans")}
NOTES = {
    "2128395632465576043": ("Codex 团队确认，本轮重置已完成。", "The Codex team confirmed completion of this reset."),
    "2120275296637321476": ("符合条件的订阅用户可在 Claude 的用量设置中查看补偿重置。", "Eligible subscribers can check their Claude usage settings for a compensatory reset."),
    "2129336314948681895": ("Antigravity 达到 500 万周活跃用户后，团队宣布为用户重置 Gemini 额度。", "The Antigravity team announced a Gemini quota reset after reaching five million weekly active users."),
}


def dataset():
    path = Path(__file__).resolve().parents[1] / "content/quota-events.json"
    return json.loads(path.read_text(encoding="utf-8"))


def instant(event):
    return datetime.fromisoformat(event["time"].replace("Z", "+00:00"))


def reset_view(locale):
    data = dataset()
    en = locale == "en"
    def tr(zh, eng):
        return eng if en else zh
    def stamp(e):
        zone = timezone.utc if en else timezone(timedelta(hours=8))
        value = instant(e).astimezone(zone).strftime("%Y-%m-%d %H:%M")
        return f'<time datetime="{escape(e["time"])}">{value}</time>'
    nav = "".join(f'<a href="#{key}" data-provider="{key}">{name}</a>' for key, name in PROVIDERS.items())
    panels = []
    for key, name in PROVIDERS.items():
        events = data["providers"][key]
        top = events[0]
        source = escape(top["source"])
        title = KINDS[top["kind"]][en]
        scope = SCOPES[top["scope"]][en]
        note = NOTES.get(top["source"].split("/")[-1])
        description = f'<p class="reset-note">{note[en]}</p>' if note else ""
        rows = "".join(f'<li>{stamp(e)}<strong>{KINDS[e["kind"]][en]}</strong><span>{SCOPES[e["scope"]][en]}</span><a href="{escape(e["source"])}" rel="noreferrer">{tr("公告", "Source")}</a></li>' for e in events)
        panels.append(f"""<section id="{key}" class="reset-provider" aria-label="{name}">
<div class="reset-feature"><div class="reset-label">{tr("最近收录", "Latest on record")} · {name}</div>
<h2>{title} <span class="reset-age"></span></h2><p class="reset-date">{stamp(top)} · {scope}</p>{description}
<div class="actions"><a class="button primary compact" href="{source}" rel="noreferrer">{tr("阅读原始公告","Read announcement")}</a>
<a href="{escape(top["detail"])}" rel="noreferrer">{tr("查看事件背景","Event context")}</a></div></div>
<h2 class="reset-history-title">{tr("历史记录","Event history")} <small>{len(events)}</small></h2>
<ul class="reset-list">{rows}</ul></section>""")
    return f"""<div class="reset-dashboard" id="reset-dashboard">
<div class="reset-tabs" aria-label="{tr('选择平台','Choose a platform')}">{nav}</div>
<div class="reset-meta"><span id="reset-checked">{tr('北京时间 · 收录至','UTC · Sources checked')} {escape(data['checked_on'])}</span>
<div class="reset-actions"><button id="reset-refresh" class="button compact" type="button">{tr('刷新动态','Refresh')}</button><button id="reset-watch" class="button compact" type="button">{tr('开启本页提醒','Notify while open')}</button></div></div><p id="reset-status" role="status"></p>{''.join(panels)}
<p class="reset-credit">{tr('动态索引来自 AI 哨兵。每条记录均链接到公告，个人账户剩余额度请在平台内查看。','Events are indexed from AI Reset Alert and linked to announcements. Check your account on the platform for individual balances.')} <a href="https://airesetalert.com/">{tr('来源索引','Source index')}</a></p></div>"""
