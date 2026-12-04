"""Render both languages to docs/ using the Python standard library."""
from html import escape
from pathlib import Path
from shutil import copytree
import os

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs"
SITE_URL = os.environ.get("NIEGE_SITE_URL", "https://niege9292.github.io").rstrip("/")
GITHUB = "https://github.com/niege9292"
ISSUES = GITHUB + "/niege9292.github.io/issues/new?template=collaboration.md"
DATE = '<time datetime="2026-12-04">2026-12-04</time>'
HOME, TOOLS, ARTICLE, PRODUCT = "", "tools/", "notes/text-cleaner/", "products/text-cleaner/"

TEXT = {
    "zh": {
        "lang": "zh-CN", "alt_lang": "en", "switch": "EN", "skip": "跳到正文",
        "light": "切换浅色模式", "dark": "切换深色模式", "back": "回到首页",
        "nav": (("products", "产品"), ("tools", "免费工具"), ("notes", "文章"), ("contact", "合作")),
        "hero_title": '把麻烦<br><span class="accent">做成工具</span>',
        "role": "独立开发者 · AI 产品创作者",
        "hero": "我是 Niege，八步赶蝉。我做 AI 应用、效率工具和内容创作工具，想让每天重复的小事更省力。",
        "browse": "查看产品方向", "try": "试用文本整理器",
        "about": "关于我", "about_text": "我关注工作里反复出现的具体问题。把原始素材整理成能继续处理的内容，把一次次手动操作变成一个顺手的小工具。",
        "products": "产品矩阵", "matrix_desc": "目前关注三个方向。能直接使用的工具列在下方。",
        "areas": (
            ("AI 应用", "把 AI 用在明确的任务里，让构思、整理与迭代更容易。"),
            ("效率工具", "减少复制、格式整理和转换中的重复操作。"),
            ("内容创作工具", "让素材收集、写作和发布之间的衔接更顺手。"),
        ),
        "tools": "免费工具", "tool": "文本整理器", "tool_desc": "去掉每行首尾的空格，统一换行，按需压缩连续空行。文本在浏览器本地处理。",
        "details": "详情与教程", "open": "打开工具", "notes": "文章", "updates": "更新动态",
        "note": "整理文本时，哪些空格该保留？",
        "note_desc": "从聊天记录、网页或草稿中复制文本后，先分清段落和缩进，再做清理。",
        "update_title": "官网与文本整理器开放访问",
        "update_desc": "首版提供中英文页面、浏览器文本整理工具和公开反馈入口。",
        "contact": "合作与反馈",
        "contact_desc": "欢迎交流明确的使用场景、工具反馈和合作想法。GitHub 讨论内容公开，请只分享适合公开的信息。",
        "issue": "在 GitHub 发起讨论", "wechat": "公众号：在微信内搜索「八步赶蝉」。",
        "input": "原始文本", "output": "整理结果", "collapse": "将多个连续空行压缩为一个",
        "clear": "清空", "copy": "复制结果", "count": "共 {n} 行", "copied": "已复制。", "selected": "已选中结果，可手动复制。",
        "noscript": "请启用 JavaScript 以在浏览器中使用此工具。",
        "guide": "使用教程", "guide_steps": (
            "把要整理的内容粘贴到「原始文本」。",
            "根据需要选择是否压缩连续空行。每行首尾多余空格会自动移除。",
            "检查结果，再点击「复制结果」带回原来的文档。",
        ),
        "download": "下载", "download_desc": "当前版本直接在浏览器使用，暂无独立下载。",
        "note_sections": (
            ("先看段落", "保留有意义的段落边界。把许多连续空行压缩成一个空行，通常比删光空行更容易阅读。"),
            ("留意有结构的缩进", "代码、Markdown 列表和一些逐行对齐的数据可能依赖缩进。处理这类内容之前保留原稿，或者只选取需要整理的普通段落。"),
            ("整理后再复制", "先在结果区检查标题、段落边界和特殊字符，再复制到目标位置。这一步能减少重复粘贴和返工。"),
        ),
    },
    "en": {
        "lang": "en", "alt_lang": "zh-CN", "switch": "中文", "skip": "Skip to content",
        "light": "Switch to light mode", "dark": "Switch to dark mode", "back": "Back to home",
        "nav": (("products", "Products"), ("tools", "Tools"), ("notes", "Writing"), ("contact", "Contact")),
        "hero_title": 'Tools for<br><span class="accent">everyday work</span>',
        "role": "Independent developer · AI product creator",
        "hero": "I’m Niege, also known as 八步赶蝉. I make AI applications, productivity utilities, and tools for people who create.",
        "browse": "Explore what I build", "try": "Try Text Cleaner",
        "about": "About Niege", "about_text": "I work on recurring, concrete problems, from turning raw material into something usable to replacing repetitive steps with a small utility.",
        "products": "What I build", "matrix_desc": "Three areas I’m exploring. The tools you can use today are listed below.",
        "areas": (
            ("AI applications", "Use AI in well-defined tasks to make drafting, organizing, and refining easier."),
            ("Productivity tools", "Cut down repetitive copying, formatting, and conversion."),
            ("Creator tools", "Make it easier to move from collecting material to writing and publishing."),
        ),
        "tools": "Free tools", "tool": "Text Cleaner", "tool_desc": "Trim each line, normalize line breaks, and collapse extra blank lines. Processing happens inside your browser.",
        "details": "Details and guide", "open": "Open tool", "notes": "Writing", "updates": "Updates",
        "note": "Which whitespace is worth keeping?",
        "note_desc": "When content comes from a chat, a webpage, or a draft, check its paragraphs and indentation before cleaning it.",
        "update_title": "Website and Text Cleaner are available",
        "update_desc": "The first release includes Chinese and English pages, an in-browser text utility, and a public feedback channel.",
        "contact": "Collaboration and feedback",
        "contact_desc": "Share a concrete use case, tool feedback, or an idea for working together. GitHub discussions here are public, so share only public information.",
        "issue": "Start a GitHub issue", "wechat": "WeChat official account: search for 八步赶蝉 in WeChat.",
        "input": "Original text", "output": "Cleaned text", "collapse": "Collapse consecutive blank lines",
        "clear": "Clear", "copy": "Copy result", "count": "{n} lines", "copied": "Copied.", "selected": "Result selected. You can copy it manually.",
        "noscript": "Enable JavaScript to use this tool in your browser.",
        "guide": "How to use it", "guide_steps": (
            "Paste the content you want to clean into Original text.",
            "Choose whether to collapse consecutive blank lines. Text Cleaner automatically trims the edges of each line.",
            "Review the result, then use Copy result to take it back to your document.",
        ),
        "download": "Download", "download_desc": "This version runs in the browser. A standalone download is currently unavailable.",
        "note_sections": (
            ("Look at paragraphs first", "Keep meaningful paragraph breaks. Collapsing multiple blank lines into one often makes a passage easier to read."),
            ("Check structured indentation", "Code, Markdown lists, and some aligned data depend on indentation. Keep the original or select only the plain paragraphs you want to clean."),
            ("Review before copying", "Look through the result for headings, paragraph breaks, and special characters before moving the text back to its destination."),
        ),
    },
}


def page_path(locale, route):
    return ("en/" if locale == "en" else "") + route


def local_links(locale, route):
    current = page_path(locale, route)
    up = "../" * current.count("/")
    return {
        "up": up,
        "home": up + page_path(locale, HOME) or "./",
        "tools": up + page_path(locale, TOOLS),
        "article": up + page_path(locale, ARTICLE),
        "product": up + page_path(locale, PRODUCT),
        "switch": up + page_path("en" if locale == "zh" else "zh", route) or "./",
    }


def shell(locale, route, title, description, content, script=""):
    t = TEXT[locale]
    href = local_links(locale, route)
    base = href["up"]
    canonical = SITE_URL + "/" + page_path(locale, route)
    navigation = "".join(
        f'<a href="{href["home"] if route else ""}#{target}">{label}</a>'
        for target, label in t["nav"]
    )
    additional = f'<script defer src="{base}assets/{script}"></script>' if script else ""
    return f"""<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{escape(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="{SITE_URL}/{route}">
<link rel="alternate" hreflang="en" href="{SITE_URL}/en/{route}">
<link rel="icon" href="{base}assets/mark.svg" type="image/svg+xml">
<script src="{base}assets/theme.js"></script>
<link rel="stylesheet" href="{base}assets/site.css">
{additional}
</head>
<body>
<a class="skip" href="#main">{t['skip']}</a>
<header class="top"><div class="nav wrap">
<a class="brand" href="{href['home']}"><span class="mark" aria-hidden="true">N</span>八步赶蝉 · Niege</a>
<nav class="navlinks" aria-label="{'主导航' if locale == 'zh' else 'Main navigation'}">{navigation}</nav>
<div class="controls"><a hreflang="{t['alt_lang']}" lang="{t['alt_lang']}" href="{href['switch']}">{t['switch']}</a>
<button class="theme" id="theme" type="button" data-light="{t['light']}" data-dark="{t['dark']}" aria-label="{t['dark']}">☾</button></div>
</div></header>
{content}
<footer class="footer"><div class="wrap"><span>八步赶蝉 · Niege</span><a href="{GITHUB}">GitHub / niege9292</a></div></footer>
</body>
</html>
"""


def home(locale):
    t = TEXT[locale]
    links = local_links(locale, HOME)
    cards = "".join(f'<section class="card"><h3>{name}</h3><p class="muted">{description}</p></section>' for name, description in t["areas"])
    content = f"""<main id="main">
<div class="hero wrap">
<div><p class="kicker">{t['role']}</p><h1>{t['hero_title']}</h1><p class="lead">{t['hero']}</p>
<div class="actions"><a class="button primary" href="#products">{t['browse']}</a><a class="button" href="{links['tools']}">{t['try']}</a></div></div>
<figure class="stage" aria-hidden="true"><canvas></canvas><figcaption class="stage-caption mono">八步赶蝉 / NIEGE</figcaption></figure>
</div>
<section class="section" id="about"><div class="wrap intro"><h2>{t['about']}</h2><p class="desc">{t['about_text']}</p></div></section>
<section class="section" id="products"><div class="wrap"><h2>{t['products']}</h2><p class="desc">{t['matrix_desc']}</p><div class="matrix">{cards}</div></div></section>
<section class="section" id="tools"><div class="wrap"><h2>{t['tools']}</h2>
<div class="feature"><div><h3>{t['tool']}</h3><p class="muted">{t['tool_desc']}</p></div>
<div class="actions"><a href="{links['product']}">{t['details']}</a><a class="button primary" href="{links['tools']}">{t['open']}</a></div></div></div></section>
<div class="section"><div class="wrap split">
<section id="notes"><h2>{t['notes']}</h2><article class="entry"><span class="mono muted">{DATE}</span><h3><a href="{links['article']}">{t['note']}</a></h3><p class="muted">{t['note_desc']}</p></article></section>
<section id="updates"><h2>{t['updates']}</h2><article class="entry"><span class="mono muted">{DATE}</span><h3>{t['update_title']}</h3><p class="muted">{t['update_desc']}</p></article></section>
</div></div>
<section class="section contact" id="contact"><div class="wrap intro"><h2>{t['contact']}</h2>
<div><p class="desc">{t['contact_desc']}</p><p class="contact-links"><a href="{ISSUES}">{t['issue']}</a><a href="{GITHUB}">GitHub</a></p><p>{t['wechat']}</p></div></div></section>
</main>"""
    return shell(locale, HOME, "八步赶蝉 · Niege", t["hero"], content, "art.js")


def detail(locale, route, heading, description, body, script=""):
    links = local_links(locale, route)
    t = TEXT[locale]
    content = f"""<main id="main" class="page wrap">
<a href="{links['home']}">{t['back']}</a>
<h1>{heading}</h1><p class="desc">{description}</p>
{body}
</main>"""
    return shell(locale, route, heading + " · Niege", description, content, script)


def utility(locale):
    t = TEXT[locale]
    links = local_links(locale, TOOLS)
    body = f"""<noscript><p>{t['noscript']}</p></noscript>
<section class="text-tool" data-count="{t['count']}" data-copied="{t['copied']}" data-selected="{t['selected']}">
<label for="input">{t['input']}</label><textarea id="input" spellcheck="false"></textarea>
<label class="tool-option"><input id="collapse" type="checkbox" checked> {t['collapse']}</label>
<div class="actions"><button class="button" id="clear" type="button">{t['clear']}</button><a href="{links['product']}">{t['guide']}</a></div>
<div class="tool-result"><label for="output">{t['output']}</label><textarea id="output" readonly></textarea>
<div class="actions"><button class="button primary" id="copy" type="button" disabled>{t['copy']}</button><span class="status" id="status" role="status"></span></div></div>
</section>"""
    return detail(locale, TOOLS, t["tool"], t["tool_desc"], body, "tool.js")


def product(locale):
    t = TEXT[locale]
    links = local_links(locale, PRODUCT)
    steps = "".join(f"<li>{step}</li>" for step in t["guide_steps"])
    body = f"""<a class="button primary" href="{links['tools']}">{t['open']}</a>
<section id="guide"><h2>{t['guide']}</h2><ol>{steps}</ol></section>
<section id="download"><h2>{t['download']}</h2><p>{t['download_desc']}</p></section>"""
    return detail(locale, PRODUCT, t["tool"], t["tool_desc"], body)


def article(locale):
    t = TEXT[locale]
    links = local_links(locale, ARTICLE)
    sections = "".join(f"<h2>{title}</h2><p>{paragraph}</p>" for title, paragraph in t["note_sections"])
    body = f'<article class="article"><p class="mono muted">{DATE}</p>{sections}<p><a href="{links["tools"]}">{t["try"]}</a></p></article>'
    return detail(locale, ARTICLE, t["note"], t["note_desc"], body)


def main():
    copytree(ROOT / "source" / "assets", OUTPUT / "assets", dirs_exist_ok=True)
    (OUTPUT / ".nojekyll").touch()
    for locale in TEXT:
        for route, render in ((HOME, home), (TOOLS, utility), (PRODUCT, product), (ARTICLE, article)):
            destination = OUTPUT / page_path(locale, route) / "index.html"
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text(render(locale), encoding="utf-8")


if __name__ == "__main__":
    main()
