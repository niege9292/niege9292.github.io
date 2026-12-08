"""Public reset history and syndication, from the same set of dated notices."""
from datetime import datetime, timezone, timedelta
from html import escape
import json
from pathlib import Path

PROVIDERS = {"codex": "Codex", "claude": "Claude Code", "gemini": "Gemini · Antigravity"}
KINDS = {"reset": ("额度重置", "Quota reset"), "credit": ("重置卡发放", "Reset credits issued"), "policy": ("额度规则更新", "Limit policy update"), "update": ("额度动态", "Quota update")}
SCOPES = {"paid": ("付费用户", "Paid accounts"), "all": ("所有用户", "All users"), "selected": ("适用套餐见公告", "See announcement for eligible plans")}


def dataset():
    path = Path(__file__).resolve().parents[1] / "content/quota-events.json"
    return json.loads(path.read_text(encoding="utf-8"))


def instant(event):
    return datetime.fromisoformat(event["time"].replace("Z", "+00:00"))


def quota_resources(en):
    def tr(zh, english):
        return english if en else zh

    topics = [
        ("speed", tr("模型速度", "Model Speed")),
        ("changes", tr("更新记录", "Release Notes")),
        ("guide", tr("使用指南", "Guide")),
        ("alerts", tr("提醒订阅", "Subscribe")),
    ]
    nav = "".join(f'<a href="#quota-{key}">{title}</a>' for key, title in topics)
    options = "".join(f'<option value="{key}">{name}</option>' for key, name in PROVIDERS.items())
    questions = [
        (tr("公开重置以后，怎样确认我自己的额度？", "How do I confirm a public reset on my account?"),
         tr("先看公告的适用对象，再去产品内刷新额度。Codex 可以看网页的用量设置，Claude 可以看账户用量页。公告与账户数据可能不同步。",
            "Read the affected plans first, then refresh your usage page. Check Codex or Claude account usage. Announcements and account balances can update at different times.")),
        (tr("公开事件和个人配额周期有什么区别？", "How do public resets and personal quota windows differ?"),
         tr("公告通常覆盖指定平台或套餐。你的日常限额可能按会话或其他使用窗口恢复，具体时间以产品内显示为准。可以把确认过的时间添加到下方的个人额度提醒。",
            "An announcement applies to specified products or plans. Your regular limits may reset on a rolling window. Use the reset time shown in your account and add it to your personal reminders below.")),
        (tr("模型速度怎么读？", "How should I read the benchmarks?"),
         tr("首字时间是发出请求到收到首字的等待时间。表中的 tok/s 用最终答案的 Token 数除以整次耗时，包含等待和思考；实际表现与任务和网络有关。",
            "First-token latency is the wait before output starts. The table divides answer tokens by end-to-end time, including queueing and reasoning. Results vary by task and network.")),
        (tr("如何查看每天使用了多少 Token？", "How do I measure my token use each day?"),
         tr("展开下方「我的 Token 用量」，导入受支持的 Codex 或 Claude Code 日志、官方 API 用量导出，或 CSV，然后选择统计日期。",
            "Under My token usage, import supported Codex or Claude Code logs, an API usage export, or a CSV, and select the reporting date.")),
    ]
    faq = "".join(f'<div><dt>{q}</dt><dd>{a}</dd></div>' for q, a in questions)
    return f"""<div class="quota-resources">
    <section id="quota-speed" class="quota-resource">
    <h2>{topics[0][1]}</h2>
    <p>{tr("对比收录时的吞吐量、首字时间和 24 小时中位数。","Compare the recorded throughput and latency against a 24-hour median.")}</p>
    <div class="actions"><label for="quota-speed-sort">{tr("排序","Sort")}</label>
    <select id="quota-speed-sort"><option value="latest">{tr("最新速度","Latest speed")}</option><option value="median">{tr("24 小时中位数","24h median")}</option><option value="latency">{tr("首字时间","First-token latency")}</option></select></div>
    <p id="quota-speed-status" role="status"></p>
    <div class="quota-data"><table><thead><tr><th>{tr("模型","Model")}</th><th>tok/s</th><th>{tr("首字（秒）","First token (s)")}</th><th>{tr("24h 中位数","24h median")}</th></tr></thead><tbody id="quota-speed-rows"></tbody></table></div>
    </section>
    <section id="quota-changes" class="quota-resource">
    <h2>{topics[1][1]}</h2><p>{tr("按平台查看近期收录的官方版本更新。","Browse recent official releases by provider.")}</p>
    <label for="quota-release-filter">{tr("平台","Provider")}</label>
    <select id="quota-release-filter">{options}</select>
    <p id="quota-release-status" role="status"></p><ul class="quota-releases" id="quota-release-rows"></ul>
    </section>
    <section id="quota-guide" class="quota-resource">
    <h2>{topics[2][1]}</h2><dl>{faq}</dl>
    </section>
    <section id="quota-alerts" class="quota-resource">
    <h2>{topics[3][1]}</h2>
    <p>{tr("保持本页打开，本站收录新的额度动态时可收到浏览器提醒。","Keep this tab open for browser alerts when this site publishes new quota events.")}</p>
    <div class="actions"><a class="button primary compact" href="#reset-dashboard">{tr("本页浏览器提醒","In-tab browser alerts")}</a></div></section>
    </div>""", nav


def reset_view(locale):
    data = dataset()
    en = locale == "en"
    zone = timezone.utc if en else timezone(timedelta(hours=8))
    last_checked = data["checked_on"]
    if data.get("checked_at"):
        last_checked = instant({"time": data["checked_at"]}).astimezone(zone).strftime("%Y-%m-%d %H:%M")

    def tr(zh, eng):
        return eng if en else zh
    def stamp(e):
        value = instant(e).astimezone(zone).strftime("%Y-%m-%d %H:%M")
        return f'<time datetime="{escape(e["time"])}">{value}</time>'
    nav = "".join(f'<a href="#{key}" data-provider="{key}">{name}</a>' for key, name in PROVIDERS.items())
    resources, resource_links = quota_resources(en)
    panels = []
    for key, name in PROVIDERS.items():
        events = data["providers"][key]
        top = events[0]
        title = KINDS[top["kind"]][en]
        details = top.get("details", {})
        scope = details.get("scope", {}).get(locale) or SCOPES[top["scope"]][en]
        announcement = escape(details.get("announcement", {}).get(locale, ""))
        context = escape(details.get("context", {}).get(locale, ""))
        quote = escape(details.get("quote", ""))
        rows = "".join(f'<li>{stamp(e)}<strong>{KINDS[e["kind"]][en]}</strong><span>{SCOPES[e["scope"]][en]}</span><a href="{escape(e["source"])}" rel="noreferrer">{tr("公告", "Source")}</a></li>' for e in events[:6])
        panels.append(f"""<section id="{key}" class="reset-provider" aria-label="{name}">
<div class="reset-feature"><div class="reset-label">{tr("最近收录", "Latest on record")} · {name}</div>
<h2><span data-reset-kind>{title}</span> <span class="reset-age"></span></h2><p class="reset-date">{stamp(top)} · {escape(scope)}</p>
<div class="reset-detail">
<h3>{tr("本轮重置详情","Reset details")}</h3>
<p class="reset-detail-copy"><strong>{tr("公告摘要","Announcement summary")}</strong> <span data-reset-announcement>{announcement}</span></p>
<blockquote lang="en" data-reset-quote{"" if quote else " hidden"}>{quote}</blockquote>
<p class="reset-detail-copy"><strong>{tr("事件背景","Context")}</strong> <span data-reset-context>{context}</span></p>
<a data-reset-source href="{escape(top["source"])}" rel="noreferrer" target="_blank">{tr("核对官方原帖","Verify the official post")}</a>
</div></div>
<h2 class="reset-history-title">{tr("历史记录","Event history")} <small>{len(events)}</small></h2>
<ul class="reset-list">{rows}</ul></section>""")
    return f"""<nav class="quota-nav"><a href="#reset-dashboard">{tr("额度动态","Reset events")}</a>{resource_links}</nav>
<div class="reset-dashboard" id="reset-dashboard">
<div class="reset-tabs" aria-label="{tr('选择平台','Choose a platform')}">{nav}</div>
<div class="reset-meta"><span id="reset-checked">{tr('北京时间 · 最近检查','UTC · Last checked')} {escape(last_checked)}</span>
<div class="reset-actions"><button id="reset-refresh" class="button compact" type="button">{tr('刷新动态','Refresh')}</button><button id="reset-watch" class="button compact" type="button">{tr('开启本页提醒','Notify while open')}</button></div></div><p id="reset-status" role="status"></p>{''.join(panels)}
<p class="reset-credit">{tr('本站整理公开公告。个人账户剩余额度以产品内显示为准。','This site summarizes public announcements. Check your account for your individual balance.')}</p></div>{resources}"""
