"""Token-use dashboard. File contents are processed in the browser."""
from html import escape

WORDS = {
    "zh": {
        "title": "Token 用量", "day": "当天", "week": "本周（周一开始）", "month": "本月", "as_of": "统计日期",
        "files": "导入用量文件", "folder": "选取日志文件夹", "empty": "导入用量后，这里会显示日、周、月的真实 Token 统计。",
        "source": "来源", "input": "输入 Token", "output": "输出 Token", "total": "总计", "reset": "日志中的额度重置",
        "usage_help": "可导入 Codex / Claude Code 的 JSONL 日志、官方用量 API 的 JSON 响应或标准 CSV。文件只在此浏览器处理，只保存计数与日期。",
        "web_limit": "ChatGPT 和 Claude 网页端的用量与订阅额度需从各自账户查看，本页无法直接读取。用量和配额是两套数据。",
        "openai_url": "查看 Codex 官方额度", "claude_url": "查看 Claude 官方额度",
        "formats": "支持的文件", "reading": "正在汇总文件…", "loaded": "已导入 {n} 条日期及平台记录。",
        "skipped": "{n} 个文件未识别或超出本次导入上限。", "no_data": "选中的文件没有识别到用量。请检查格式。",
        "storage": "浏览器无法持久保存数据，本次仍可查看。", "reset_label": "{percent}% 已用，预计 {time} 重置",
        "reset_help": "来自导入日志的最近一次配额快照，以上游为准。", "replace": "再次导入会替换同一数据来源的统计。",
        "import_description": "桌面端可选取本机 Codex sessions 或 Claude Code projects 的日志文件夹，也可选择单个文件。标准 CSV 首行是 date,platform,input_tokens,output_tokens，日期用 YYYY-MM-DD。",
    },
    "en": {
        "title": "Token usage", "day": "Day", "week": "Week (from Monday)", "month": "Month", "as_of": "Report date",
        "files": "Import usage files", "folder": "Choose log folder", "empty": "Import usage to see actual daily, weekly, and monthly totals.",
        "source": "Source", "input": "Input tokens", "output": "Output tokens", "total": "Total", "reset": "Quota resets from logs",
        "usage_help": "Import Codex or Claude Code JSONL logs, official usage API JSON responses, or standard CSV files. Only dates and counts are stored in this browser.",
        "web_limit": "Check your ChatGPT and Claude accounts for their web subscription usage. Subscription limits and token totals are separate measurements.",
        "openai_url": "Codex official usage", "claude_url": "Claude official usage",
        "formats": "Supported files", "reading": "Summarizing files…", "loaded": "Imported {n} source/day records.",
        "skipped": "{n} files were unsupported or over the import limit.", "no_data": "No supported usage records were found in the selected files.",
        "storage": "Your browser could not store the data. You can still view this import.", "reset_label": "{percent}% used, resets at {time}",
        "reset_help": "Most recent quota snapshot from the imported logs. Check the platform for live data.", "replace": "A new import replaces statistics for the sources in that import.",
        "import_description": "On desktop, choose your local Codex sessions or Claude Code projects folder, or select individual files. Standard CSV columns are date,platform,input_tokens,output_tokens, with dates in YYYY-MM-DD.",
    },
}


def render_usage(locale):
    m = {key: escape(value, quote=True) for key, value in WORDS[locale].items()}
    data = " ".join(
        f'data-{name.replace("_", "-")}="{m[name]}"'
        for name in ("reading", "loaded", "skipped", "no_data", "storage", "reset_label")
    )
    periods = "".join(
        f'<div><dt>{m[period]}</dt><dd id="usage-{period}">—</dd></div>'
        for period in ("day", "week", "month")
    )
    return f"""<section class="work-panel usage-dashboard" id="usage-dashboard" {data}>
<h2>{m['title']}</h2>
<p>{m['usage_help']}</p>
<div class="usage-import"><label class="button primary compact">{m['files']}<input id="usage-files" type="file" accept=".jsonl,.json,.csv" multiple></label>
<label class="button compact">{m['folder']}<input id="usage-folder" type="file" webkitdirectory multiple></label></div>
<details class="source-help"><summary>{m['formats']}</summary>
<p>{m['import_description']}</p><p>{m['replace']}</p></details>
<p id="usage-status" role="status"></p>
<label for="usage-date">{m['as_of']} <input id="usage-date" type="date"></label>
<dl class="usage-metrics">{periods}</dl>
<p id="usage-empty">{m['empty']}</p>
<div class="usage-table" id="usage-detail" hidden><table><thead><tr><th scope="col">{m['source']}</th><th scope="col">{m['input']}</th><th scope="col">{m['output']}</th><th scope="col">{m['month']} {m['total']}</th></tr></thead><tbody id="usage-sources"></tbody></table></div>
<section id="usage-quotas" hidden><h3>{m['reset']}</h3><p class="muted">{m['reset_help']}</p><ul id="usage-quota-list" class="quota-list"></ul></section>
<p class="muted">{m['web_limit']}</p>
<div class="actions"><a href="https://chatgpt.com/codex/settings/usage" rel="noreferrer">{m['openai_url']}</a>
<a href="https://claude.ai/settings/usage" rel="noreferrer">{m['claude_url']}</a></div>
</section>"""
