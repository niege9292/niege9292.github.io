"""Render both languages to docs/ using the Python standard library."""
from argparse import ArgumentParser
from datetime import date
from html import escape
import json
import re
from urllib.parse import urlsplit
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
import os

from product_tools import personal_countdowns
from qr_view import qr_view
from compress_view import compress_view
from seal_view import seal_view
from reset_view import reset_view
from usage_view import render_usage

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs"
SITE_URL = os.environ.get("NIEGE_SITE_URL", "https://niege9292.github.io").rstrip("/")
GITHUB = "https://github.com/niege9292"
DATE = '<time datetime="2026-12-04">2026-12-04</time>'
HOME, TOOLS, ARTICLE, PRODUCT = "", "tools/", "notes/text-cleaner/", "products/text-cleaner/"

TEXT = json.loads((ROOT / "content" / "ui.json").read_text(encoding="utf-8"))
CATALOG = json.loads((ROOT / "content" / "catalog.json").read_text(encoding="utf-8"))
PAGES = ("products/", "articles/", "works/", "lab/", "collaboration/", "about/")
NAV = tuple(zip(PAGES, ("products", "articles", "works", "lab", "collab", "about")))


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


def shell(locale, route, title, description, content, script="", styles=()):
    t = TEXT[locale]
    href = local_links(locale, route)
    base = href["up"]
    canonical = SITE_URL + "/" + page_path(locale, route)
    navigation = "".join(
        f'<a href="{base + page_path(locale, target)}"{nav_current(route, target)}>{t[label]}</a>'
        for target, label in NAV
    )
    scripts = (script,) if isinstance(script, str) and script else script
    additional = "".join(f'<script defer src="{base}assets/{name}"></script>' for name in scripts)
    stylesheets = "".join(f'<link rel="stylesheet" href="{base}assets/{name}">' for name in styles)
    return f"""<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{escape(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="{escape(SITE_URL)}/{route}">
<link rel="alternate" hreflang="en" href="{escape(SITE_URL)}/en/{route}">
<link rel="icon" href="{base}assets/mark.svg" type="image/svg+xml">
<script src="{base}assets/theme.js"></script>
<link rel="stylesheet" href="{base}assets/site.css">
{stylesheets}{additional}
</head>
<body>
<a class="skip" href="#main">{t['skip']}</a>
<header class="top"><div class="nav wrap">
<a class="brand" href="{href['home']}"><span class="mark" aria-hidden="true">N</span>八步赶蝉 · Niege</a>
<nav class="navlinks" aria-label="{t['nav_label']}">{navigation}</nav>
<div class="controls"><a hreflang="{t['alt_lang']}" lang="{t['alt_lang']}" href="{href['switch']}">{t['switch']}</a>
<button class="theme" id="theme" type="button" data-light="{t['light']}" data-dark="{t['dark']}" aria-label="{t['dark']}">☾</button></div>
</div></header>
{content}
<footer class="footer"><div class="wrap"><span>八步赶蝉 · Niege</span><a href="{GITHUB}">GitHub / niege9292</a></div></footer>
</body>
</html>
"""


def detail(locale, route, heading, description, body, script=""):
    links = local_links(locale, route)
    t = TEXT[locale]
    content = f"""<main id="main" class="page wrap">
<a href="{links['home']}">{t['back']}</a>
<h1>{escape(heading)}</h1><p class="desc">{escape(description)}</p>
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


def nav_current(route, target):
    return ' aria-current="page"' if route == target else ""


def label(item, field, locale):
    values = item[field]
    return escape(values.get(locale) or values["zh"])


def heading(locale, route, title, lead, body):
    return shell(locale, route, title + " · Niege", lead, f"""<main id="main" class="wrap catalog">
<header class="page-heading"><h1>{escape(title)}</h1><p class="desc">{escape(lead)}</p></header>
{body}
</main>""")


def product_image(item, locale):
    return item.get("image_en", item.get("image")) if locale == "en" else item.get("image")


def collection_item(locale, route, item):
    ui = TEXT[locale]
    base = local_links(locale, route)["up"]
    kind = item["kind"]
    group = "works/" if kind in ("stickers", "design") else "products/"
    href = base + page_path(locale, group + item["slug"] + "/")
    title = label(item, "title", locale)
    description = label(item, "description", locale)
    status = f'<span class="state {item["status"]}">{ui[item["status"]]}</span>' if "status" in item else ""
    media = item.get("screenshot") if kind == "mini" else product_image(item, locale)
    image = ""
    if media:
        source = base + "assets/" + escape(media)
        image = f'<img class="card-image {kind}" src="{source}" alt="" loading="lazy" decoding="async">'
    action = ""
    if kind == "mini":
        action = f'<a class="button compact" href="{href}#wechat">{ui["get_mini"]}</a>'
    elif item.get("app"):
        action = f'<a class="button primary compact" href="{base + page_path(locale, app_route(item))}">{ui["try_product"]}</a>'
    elif kind == "web" and item.get("url"):
        action = f'<a class="button primary compact" href="{escape(item["url"])}" rel="noreferrer">{ui["visit"]}</a>'
    if action:
        action = f'<div class="card-actions">{action}</div>'
    return f'<article class="catalog-item {kind}">{image}<div class="card-body">{status}<h3><a href="{href}">{title}</a></h3><p class="muted">{description}</p>{action}</div></article>'


def card_group(locale, route, title, items, css=""):
    if not items:
        return ""
    cards = "".join(collection_item(locale, route, item) for item in items)
    return f'<section class="group"><h2>{title}</h2><div class="collection {css}">{cards}</div></section>'


def articles_list(locale, articles, show_category=True):
    ui = TEXT[locale]
    rows = []
    for item in articles:
        category = f'<span>{label(item, "category", locale)}</span>' if show_category else ""
        published = item["published_on"]
        time = f'<time datetime="{escape(published)}">{escape(published)}</time>' if published else ui["date_missing"]
        reviewed = item["reviewed_on"]
        review = f'<span>{ui["reviewed"]} <time datetime="{escape(reviewed)}">{escape(reviewed)}</time></span>' if reviewed else ""
        title = escape(item["title_original"])
        rows.append(f"""<li><div class="row-meta">{category}<span>{time}</span>{review}</div>
<a lang="zh-CN" href="{escape(item['url'])}">{title}</a><span class="source-label">{ui['read_original']}</span></li>""")
    return '<ul class="reading-list">' + "".join(rows) + "</ul>"


def biography(locale):
    ui = TEXT[locale]
    areas = "".join(f"<li>{escape(area)}</li>" for area in ui["bio_background"])
    return f'<p>{escape(ui["bio_intro"])}</p><ul class="bio-background">{areas}</ul><p>{escape(ui["bio_focus"])}</p>'


def home(locale):
    ui = TEXT[locale]
    path = lambda route: local_links(locale, HOME)["up"] + page_path(locale, route)
    links = local_links(locale, HOME)
    websites = [item for item in CATALOG["products"] if item["kind"] == "web"]
    applications = [item for item in CATALOG["products"] if item["kind"] == "tool"]
    featured = [item for item in CATALOG["articles"] if item["featured"]]
    content = f"""<main id="main">
<div class="hero wrap lab-hero"><div><p class="kicker">{ui['hero']}</p><h1>{ui['headline']}<br>
{ui['headline_end']}</h1>
<p class="lead">{ui['intro']}</p><div class="actions"><a class="button primary" href="{path('products/')}">{ui['browse']}</a>
<a class="button" href="{path('collaboration/')}">{ui['work_together']}</a></div></div>
<figure class="stage" aria-hidden="true"><canvas></canvas><figcaption class="stage-caption mono">八步赶蝉 / NIEGE</figcaption></figure></div>
<section class="section" id="products"><div class="wrap">
{card_group(locale, HOME, ui['web'], websites)}
{card_group(locale, HOME, ui['browser_tools'], applications, 'tool-grid')}
<p class="actions index-links"><a href="{path('products/')}#mini">{ui['mini']}</a><a href="{path('works/')}">{ui['works']}</a><a href="{path('lab/')}">{ui['lab']}</a></p></div></section>
<section class="section" id="about"><div class="wrap intro">
<h2>{ui['about']}</h2><div>{biography(locale)}<p><a href="{path('about/')}">{ui['bio_more']}</a></p></div>
</div></section>
<section class="section" id="notes"><div class="wrap">
<div class="section-head"><h2>{ui['featured']}</h2><a href="{path('articles/')}">{ui['all_articles']}</a></div>
{articles_list(locale, featured)}</div></section>
<section class="section" id="tools"><div class="wrap">
<div class="section-head"><h2>{ui['utility']}</h2><a href="{links['article']}">{ui['site_note']}</a></div>
<div class="feature"><div><h3>{ui['tool']}</h3><p class="muted">{ui['tool_desc']}</p></div>
<a class="button primary" href="{links['tools']}">{ui['open']}</a></div></div></section>
<section class="section contact" id="contact"><div class="wrap intro"><h2>{ui['collab']}</h2>
<div><p>{ui['service_intro']}</p><a class="button" href="{path('collaboration/')}">{ui['work_together']}</a></div></div></section>
<div class="wrap home-about actions"><a id="updates" href="{path('about/')}#updates">{ui['updates']}</a></div>
</main>"""
    return shell(locale, HOME, "八步赶蝉 · Niege", ui["intro"], content, "art.js")


def products(locale):
    ui = TEXT[locale]
    route = "products/"
    groups = {
        kind: [item for item in CATALOG["products"] if item["kind"] == kind]
        for kind in ("web", "tool", "mini")
    }
    body = (f'<nav class="catalog-jump"><a href="#browser-tools">{ui["browser_tools"]}</a>'
            f'<a href="#web-products">{ui["web"]}</a><a href="#mini">{ui["mini"]}</a></nav>')
    body += '<div id="browser-tools">' + card_group(locale, route, ui["browser_tools"], groups["tool"], "tool-grid") + '</div>'
    body += '<div id="web-products">' + card_group(locale, route, ui["web"], groups["web"]) + '</div>'
    body += f'<div id="mini">{card_group(locale, route, ui["mini"], groups["mini"], "mini-grid")}</div>'
    return heading(locale, route, ui["products"], ui["product_intro"], body)


def archive(locale):
    ui = TEXT[locale]
    by_category = {}
    for item in CATALOG["articles"]:
        by_category.setdefault(item["category"]["zh"], []).append(item)
    body = f'<p class="muted">{ui["original_language"]}</p>' if locale == "en" else ""
    body += "".join(
        f'<section class="group"><h2>{label(items[0], "category", locale)}</h2>{articles_list(locale, items, False)}</section>'
        for items in by_category.values()
    )
    return heading(locale, "articles/", ui["articles"], ui["article_intro"], body)


def works(locale):
    ui = TEXT[locale]
    body = "".join(
        card_group(locale, "works/", ui[kind], [item for item in CATALOG["works"] if item["kind"] == kind])
        for kind in ("stickers", "design")
    )
    return heading(locale, "works/", ui["works"], ui["works_intro"], body)


def lab(locale):
    ui = TEXT[locale]
    sections = []
    for status in ("development", "experiment"):
        items = [item for item in CATALOG["lab"] if item["status"] == status]
        rows = "".join(f'<li><h3>{label(item, "title", locale)}</h3><p>{label(item, "description", locale)}</p></li>' for item in items)
        if rows:
            sections.append(f'<section class="group"><h2>{ui[status]}</h2><ul class="lab-list">{rows}</ul></section>')
    return heading(locale, "lab/", ui["lab"], ui["lab_intro"], "".join(sections))


def collaboration(locale, preview_wechat):
    ui = TEXT[locale]
    cards = "".join(
        f'<section class="card"><h2>{label(service, "title", locale)}</h2><p class="muted">{label(service, "description", locale)}</p></section>'
        for service in CATALOG["services"]
    )
    contact = preview_wechat or CATALOG["contact"]["wechat_id"]
    direct = f'<p><strong>{ui["wechat_contact"]}</strong> <span class="mono">{escape(contact)}</span></p>' if contact else ""
    contact_note = f'<p class="muted">{ui["preview_contact"]}</p>' if preview_wechat else ""
    body = f"""<div class="services">{cards}</div>
<section class="brief"><h2>{ui['work_together']}</h2><p>{ui['brief']}</p>
{direct}{contact_note}<p><strong>{ui['wechat_account']}</strong> {ui['wechat_search']}</p></section>"""
    return heading(locale, "collaboration/", ui["collab"], ui["service_intro"], body)


def about(locale):
    ui = TEXT[locale]
    body = f"""{biography(locale)}<div class="brief"><p><strong>{ui["wechat_account"]}</strong> {ui["wechat_search"]}</p>
<a href="{GITHUB}">GitHub / niege9292</a></div>
<section class="group" id="updates"><h2>{ui["updates"]}</h2><article class="entry">
{DATE}<h3>{ui["update_title"]}</h3><p>{ui["update_desc"]}</p></article></section>"""
    return heading(locale, "about/", ui["about"], ui["intro"], body)


def item_detail(locale, item, group):
    ui = TEXT[locale]
    route = f"{group}/{item['slug']}/"
    base = local_links(locale, route)["up"]
    listing = base + page_path(locale, group + "/")
    body = f'<p><a href="{listing}">{ui[group]}</a></p>'
    url = item.get("url")
    if "status" in item:
        body += f'<p><span class="state {item["status"]}">{ui[item["status"]]}</span></p>'
    if item.get("app"):
        launch = base + page_path(locale, app_route(item))
        body += f'<p><a class="button primary" href="{launch}">{ui["try_product"]}</a></p>'
    elif url:
        body += f'<p><a class="button primary" href="{escape(url)}" rel="noreferrer">{ui["visit"]}</a></p>'
        check_label = {"homepage": "homepage_checked", "restricted": "limited"}.get(item.get("access_check"))
        if check_label and item.get("checked_at"):
            checked = escape(item["checked_at"])
            body += f'<p class="muted">{ui[check_label]} · <time datetime="{checked}">{checked}</time></p>'
    if item.get("first_step"):
        body += f'<section class="first-step"><h2>{ui["first_step"]}</h2><p>{label(item, "first_step", locale)}</p></section>'
    if locale == "en" and item["kind"] in {"mini", "stickers"}:
        body += f'<p lang="zh-CN">{label(item, "title", "zh")}</p>'
    screenshot = item.get("screenshot")
    if screenshot:
        src = base + "assets/" + escape(screenshot)
        body += f'<figure class="product-screenshot"><img src="{src}" alt="{label(item, "title", locale)}"></figure>'
    image = product_image(item, locale)
    if image:
        src = base + "assets/" + escape(image)
        action = f'<a href="{src}">{ui["open_image"]}</a>'
        asset = f'<img class="detail-image {item["kind"]}" src="{src}" alt="{label(item, "title", locale)}">'
        if item["kind"] == "mini":
            body += f"""<details class="mini-access" id="wechat" open><summary>{ui["scan"]}</summary><p>{ui["scan_tip"]}</p>
{asset}<p>{action}</p></details>"""
        else:
            body += f'<p>{action}</p>{asset}'
            if item["kind"] == "stickers":
                body += f'<p>{ui["scan"]} · {ui["scan_tip"]}</p>'
    if item.get("credit"):
        body += f'<p>{ui["sticker_credit"]} · {escape(item["credit"])}</p>'
    if not item.get("image") and not url and not item.get("app"):
        body += f'<p>{ui["entry_pending"]}</p>'
    return detail(locale, route, item["title"][locale], item["description"][locale], body)


def app_route(item):
    return f"tools/{item['slug']}/"


def quota_app(locale):
    en = locale == "en"
    usage = "My token usage" if en else "我的 Token 用量"
    countdowns = "My reset reminders" if en else "我的额度提醒"
    return (reset_view(locale)
            + f'<details class="reset-personal"><summary>{usage}</summary>{render_usage(locale)}</details>'
            + f'<details class="reset-personal"><summary>{countdowns}</summary>{personal_countdowns(locale)}</details>')


APPS = {
    "quota": (quota_app, ("product-tools.js", "token-usage.js", "reset-feed.js"), "reset-tool.css"),
    "qr": (qr_view, ("vendor/qrcode-generator-1.4.4.js", "qr-tool.js"), "qr-tool.css"),
    "compress": (compress_view, ("compress-tool.js",), "compress-tool.css"),
    "seal": (seal_view, ("seal-tool.js",), "seal-tool.css"),
}


def tool_app(locale, item):
    route = app_route(item)
    render, scripts, style = APPS[item["app"]]
    base = local_links(locale, route)["up"]
    ui = TEXT[locale]
    title = label(item, "title", locale)
    description = item["description"][locale]
    listing = base + page_path(locale, "products/") + "#browser-tools"
    body = f"""<main id="main" class="wrap tool-workspace">
<header class="workspace-intro"><a href="{listing}">{ui['browser_tools']}</a>
<h1>{title}</h1><p>{escape(description)}</p></header>
<noscript><p>{ui['noscript']}</p></noscript>{render(locale)}</main>"""
    return shell(locale, route, item["title"][locale] + " · Niege", description, body, scripts, (style,))


def video_status(locale, route):
    ui = TEXT[locale]
    lab_link = local_links(locale, route)["up"] + page_path(locale, "lab/")
    body = f'<p><a class="button" href="{lab_link}">{ui["lab"]}</a></p>'
    return detail(locale, route, ui["video_status_title"], ui["video_status_note"], body)


def output_pages(locale, preview_wechat):
    yield from (
        (HOME, home(locale)), ("products/", products(locale)), ("articles/", archive(locale)),
        ("works/", works(locale)), ("lab/", lab(locale)), ("collaboration/", collaboration(locale, preview_wechat)),
        ("about/", about(locale)), (TOOLS, utility(locale)), (PRODUCT, product(locale)), (ARTICLE, article(locale)),
    )
    for route in ("products/video-file-saver/", "tools/video-file-saver/"):
        yield route, video_status(locale, route)
    for group in ("products", "works"):
        for item in CATALOG[group]:
            yield f"{group}/{item['slug']}/", item_detail(locale, item, group)
            if item.get("app"):
                yield app_route(item), tool_app(locale, item)


def validate_catalog():
    ids = set()
    slugs = {"text-cleaner"}
    article_urls = set()
    media = (ROOT / "source" / "assets" / "media").resolve()
    allowed = {"products": {"mini", "web", "tool"}, "works": {"stickers", "design"}, "lab": {"lab"}}
    for section, entries in CATALOG.items():
        if section == "contact":
            continue
        for item in entries:
            identifier = item["id"]
            if identifier in ids or not re.fullmatch(r"[A-Z0-9]+", identifier):
                raise ValueError(f"Duplicate or invalid ID: {identifier}")
            ids.add(identifier)
            if "slug" in item:
                slug = item["slug"]
                if slug in slugs or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
                    raise ValueError(f"Duplicate or invalid slug: {identifier}")
                slugs.add(slug)
            if section in allowed and item.get("kind") not in allowed[section]:
                raise ValueError(f"Invalid category: {identifier}")
            if section in {"products", "lab"} and item.get("status") not in {"available", "early", "development", "experiment"}:
                raise ValueError(f"Invalid status: {identifier}")
            for field in ("title", "description", "category", "first_step"):
                if field in item and any(not item[field].get(loc, "").strip() for loc in TEXT):
                    raise ValueError(f"Missing translation: {identifier}/{field}")
            url = item.get("url")
            if url:
                parsed = urlsplit(url)
                if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
                    raise ValueError(f"Invalid public link: {identifier}")
            if section == "articles":
                if not url or urlsplit(url).hostname != "mp.weixin.qq.com" or url in article_urls or not item["title_original"].strip():
                    raise ValueError(f"Missing or duplicate original article: {identifier}")
                article_urls.add(url)
            for field in ("published_on", "reviewed_on", "checked_at"):
                if item.get(field):
                    date.fromisoformat(item[field])
            if item.get("kind") == "tool" and item.get("app") not in APPS:
                raise ValueError(f"Unknown product tool: {identifier}")
            for field in ("image", "image_en", "screenshot"):
                if item.get(field):
                    file = (ROOT / "source" / "assets" / item[field]).resolve()
                    if media not in file.parents or not file.is_file():
                        raise ValueError(f"Missing or invalid media file: {identifier}")


def write_site(output, preview_wechat):
    output = output.resolve()
    manifest_name = ".generated-files.json"
    manifest = output / manifest_name
    old = json.loads(manifest.read_text(encoding="utf-8")) if manifest.is_file() else []
    with TemporaryDirectory(prefix="niege-build-") as temp:
        stage = Path(temp)
        copytree(ROOT / "source" / "assets", stage / "assets")
        (stage / ".nojekyll").touch()
        for locale in TEXT:
            for route, html in output_pages(locale, preview_wechat):
                destination = stage / page_path(locale, route) / "index.html"
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_text(html, encoding="utf-8")
        files = {path.relative_to(stage).as_posix() for path in stage.rglob("*") if path.is_file()}
        stale = [output / path for path in set(old) - files]
        if any(output not in candidate.resolve().parents or candidate == manifest for candidate in stale):
            raise ValueError("Invalid path in generated file manifest")
        copytree(stage, output, dirs_exist_ok=True)
    for candidate in stale:
        if candidate.is_file():
            candidate.unlink()
    manifest.write_text(json.dumps(sorted(files), indent=2) + "\n", encoding="utf-8")


def main():
    parser = ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    output = args.output.resolve()
    preview_wechat = os.environ.get("NIEGE_PREVIEW_WECHAT")
    if preview_wechat and (output == ROOT or ROOT in output.parents):
        parser.error("Preview contact can only be rendered outside the repository")
    validate_catalog()
    write_site(output, preview_wechat)


if __name__ == "__main__":
    main()
