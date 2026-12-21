"""Render both languages to docs/ using the Python standard library."""
from argparse import ArgumentParser
from datetime import date
from html import escape
from html.parser import HTMLParser
import json
import re
from urllib.parse import urljoin, urlsplit
from xml.etree.ElementTree import Element, SubElement, tostring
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
from video_view import VIDEO_SITE, VIDEO_DETAIL, video_view
from video_guides import guide_pages

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs"
SITE_URL = os.environ.get("NIEGE_SITE_URL", "https://niege9292.github.io").rstrip("/")
SITE_HOSTS = {urlsplit(site).netloc for site in (SITE_URL, VIDEO_SITE)}
GITHUB = "https://github.com/niege9292"
SITE_UPDATE_DATE = "2026-12-21"
MEMBERS = "https://babuchan-members.allangkang92.workers.dev/"
HOME = ""

TEXT = json.loads((ROOT / "content" / "ui.json").read_text(encoding="utf-8"))
CATALOG = json.loads((ROOT / "content" / "catalog.json").read_text(encoding="utf-8"))
PAGES = ("products/", "articles/", "works/", "lab/", "collaboration/", "about/")
NAV = tuple(zip(PAGES, ("products", "articles", "works", "lab", "collab", "about")))


HAN = r"[\u3400-\u4dbf\u4e00-\u9fff\U00020000-\U000323af]"
MIXED_GAP = re.compile(rf"(?<={HAN})[ \u2009]*(?=[A-Za-z0-9])|(?<=[A-Za-z0-9])[ \u2009]*(?={HAN})")
VERBATIM_TAGS = {"script", "style", "pre", "code", "kbd", "samp", "textarea", "svg", "template"}


class PageMarkup(HTMLParser):
    def __init__(self, page, canonical):
        super().__init__(convert_charrefs=False)
        self.canonical = canonical
        self.line_offsets = [0, *(match.end() for match in re.finditer("\n", page))]
        self.edits = []
        self.verbatim = None
        self.feed(page)
        self.close()

    def handle_starttag(self, tag, attrs):
        if self.verbatim:
            return
        if tag in VERBATIM_TAGS:
            self.verbatim = tag
            return
        if tag != "a":
            return
        link = dict(attrs)
        href = link.get("href")
        if not href or href.startswith("#") or "target" in link or "download" in link:
            return
        destination = urlsplit(urljoin(self.canonical, href))
        if destination.scheme not in ("https", "http") or destination.netloc in SITE_HOSTS:
            return
        line, column = self.getpos()
        offset = self.line_offsets[line - 1] + column + len(self.get_starttag_text()) - 1
        attributes = ' target="_blank"' if "rel" in link else ' target="_blank" rel="noopener"'
        self.edits.append((offset, offset, attributes))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == self.verbatim:
            self.verbatim = None

    def handle_data(self, value):
        if self.verbatim or not value.strip():
            return
        spaced = MIXED_GAP.sub("\u2009", value)
        if spaced != value:
            line, column = self.getpos()
            start = self.line_offsets[line - 1] + column
            self.edits.append((start, start + len(value), spaced))


def format_page(page, canonical):
    for start, end, replacement in reversed(PageMarkup(page, canonical).edits):
        page = page[:start] + replacement + page[end:]
    return page


def page_path(locale, route):
    return ("en/" if locale == "en" else "") + route


def local_links(locale, route):
    current = page_path(locale, route)
    up = "../" * current.count("/")
    return {
        "up": up,
        "home": up + page_path(locale, HOME) or "./",
        "switch": up + page_path("en" if locale == "zh" else "zh", route) or "./",
    }


def footer_topics(locale, base):
    ui = TEXT[locale]
    routes = (
        ("ChatGPT", "tools/quota-returned/#codex"),
        ("Claude", "tools/quota-returned/#claude"),
        (ui["topic_products"], "products/"),
        (ui["topic_design"], "works/#design"),
        (ui["mini"], "products/#mini"),
        (ui["topic_wechat"], "articles/#wechat-follow"),
        (ui["topic_ai_writing"], "products/inkloom/"),
        (ui["stickers"], "works/#stickers"),
        (ui["articles"], "articles/"),
    )
    evidence = "https://www.cochrane.org/zh-hans/evidence" if locale == "zh" else "https://www.cochrane.org/evidence"
    links = "".join(f'<a href="{base + page_path(locale, target)}">{escape(topic)}</a>' for topic, target in routes)
    return (links + f'<a href="{evidence}" title="Cochrane">{ui["topic_ebm"]}</a>'
            f'<a href="{GITHUB}?tab=repositories">{ui["topic_source"]}</a>')


def shell(locale, route, title, description, content, script="", styles=()):
    t = TEXT[locale]
    href = local_links(locale, route)
    base = href["up"]
    canonical = SITE_URL + "/" + page_path(locale, route)
    brand = t["headline"]
    translation_opt_out = ' translate="no" class="notranslate"' if locale == "en" else ""
    navigation = "".join(
        f'<a href="{base + page_path(locale, target)}"{nav_current(route, target)}>{t[label]}</a>'
        for target, label in NAV
    )
    tools = sorted((item for item in CATALOG["products"] if item.get("app")), key=lambda item: item.get("home_order", 999))
    footer_links = "".join(f'<a href="{base + page_path(locale, app_route(item))}">{label(item, "title", locale)}</a>' for item in tools)
    scripts = (script,) if isinstance(script, str) and script else script
    additional = "".join(f'<script defer src="{base}assets/{name}"></script>' for name in scripts)
    additional += f'<script defer src="{base}assets/account.js?v=1"></script>'
    stylesheets = "".join(f'<link rel="stylesheet" href="{base}assets/{name}">' for name in styles)
    page = f"""<!doctype html>
<html lang="{t['lang']}"{translation_opt_out}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{escape(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="{t['lang'].replace('-', '_')}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:url" content="{escape(canonical)}">
<link rel="alternate" hreflang="x-default" href="{escape(SITE_URL)}/{route}">
<link rel="alternate" hreflang="zh-CN" href="{escape(SITE_URL)}/{route}">
<link rel="alternate" hreflang="en" href="{escape(SITE_URL)}/en/{route}">
<link rel="icon" href="{base}assets/media/profile/cicada.webp" type="image/webp">
<script src="{base}assets/theme.js"></script>
<link rel="stylesheet" href="{base}assets/site.css?v=20261220-open">
{stylesheets}{additional}
</head>
<body>
<a class="skip" href="#main">{t['skip']}</a>
<header class="top"><div class="nav wrap">
<a class="brand notranslate" translate="no" href="{href['home']}"><img class="mark" width="36" height="36" alt="" src="{base}assets/media/profile/cicada.webp">{brand}</a>
<nav class="navlinks" aria-label="{t['nav_label']}">{navigation}</nav>
<div class="controls"><a class="member-login" data-account href="{MEMBERS}">{t["signin"]}</a><a hreflang="{t['alt_lang']}" lang="en" href="{href['switch']}">{t['switch']}</a>
<button class="theme" id="theme" type="button" data-light="{t['light']}" data-dark="{t['dark']}" aria-label="{t['dark']}">☾</button></div>
</div></header>
{content}
<footer class="footer"><div class="wrap footer-inner">
<div><strong class="notranslate" translate="no">{brand}</strong><p><a href="{base + page_path(locale, 'about/')}">{t['about']}</a><a href="{base + page_path(locale, 'collaboration/')}">{t['collab']}</a><a href="{MEMBERS}">{t['members']}</a><a href="{GITHUB}">GitHub</a></p></div>
<div class="footer-nav">
<nav aria-label="{t['footer_tools']}" class="footer-tools">{footer_links}</nav>
<nav aria-label="{t['footer_topics']}" class="footer-topics">{footer_topics(locale, base)}</nav>
</div></div></footer>
</body>
</html>
"""
    return format_page(page, canonical)


def detail(locale, route, heading, description, body, script=""):
    links = local_links(locale, route)
    t = TEXT[locale]
    content = f"""<main id="main" class="page wrap">
<a href="{links['home']}">{t['back']}</a>
<h1>{escape(heading)}</h1><p class="desc">{escape(description)}</p>
{body}
</main>"""
    return shell(locale, route, heading + " · " + TEXT[locale]["headline"], description, content, script)


def nav_current(route, target):
    return ' aria-current="page"' if route == target else ""


def label(item, field, locale):
    values = item[field]
    return escape(values.get(locale) or values["zh"])


def heading(locale, route, title, lead, body, script=""):
    return shell(locale, route, title + " · " + TEXT[locale]["headline"], lead, f"""<main id="main" class="wrap catalog">
<header class="page-heading"><h1>{escape(title)}</h1><p class="desc">{escape(lead)}</p></header>
{body}
</main>""", script)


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
    status = f'<span class="state {item["status"]}">{ui[item["status"]]}</span>' if "status" in item and kind == "web" else ""
    media = item.get("screenshot") if kind == "mini" else product_image(item, locale)
    image = ""
    if media:
        source = base + "assets/" + escape(media)
        visual = f'<img class="card-image {kind}" src="{source}" alt="" loading="lazy" decoding="async">'
        image = f'<a class="card-visual" href="{href}" aria-label="{title}">{visual}</a>'
    if kind == "design":
        status = f'<span class="state">{ui["concept_note"]}</span>'
    action = ""
    if kind == "mini":
        action = f'<a class="button compact" href="{href}#wechat">{ui["get_mini"]}</a>'
    elif item.get("app"):
        action = f'<a class="button primary compact" href="{base + page_path(locale, app_route(item))}">{ui["try_product"]}</a>'
    elif kind == "web" and item.get("url"):
        action = f'<a class="button primary compact" href="{creator_entry(base, item)}" rel="noreferrer">{ui["visit"]}</a>'
    if action:
        action = f'<div class="card-actions">{action}</div>'
    return f'<article class="catalog-item {kind}" data-product="{item["slug"]}">{image}<div class="card-body">{status}<h3><a href="{href}">{title}</a></h3><p class="muted">{description}</p>{action}</div></article>'


def card_group(locale, route, title, items, css=""):
    if not items:
        return ""
    cards = "".join(collection_item(locale, route, item) for item in items)
    return f'<section class="group"><h2>{title}</h2><div class="collection {css}">{cards}</div></section>'


def articles_list(locale, articles, show_category=True):
    ui = TEXT[locale]
    rows = []
    for item in sorted(articles, key=lambda item: item["published_on"] or "", reverse=True):
        category = f'<span>{label(item, "category", locale)}</span>' if show_category else ""
        published = item["published_on"]
        time = f'<time datetime="{escape(published)}">{escape(published)}</time>' if published else ""
        reviewed = item["reviewed_on"]
        review = f'<span>{ui["reviewed"]} <time datetime="{escape(reviewed)}">{escape(reviewed)}</time></span>' if reviewed else ""
        title = escape(item["title_en"] if locale == "en" else item["title_original"])
        date_markup = f"<span>{time}</span>" if time else ""
        rows.append(f"""<li><div class="row-meta">{category}{date_markup}{review}</div>
<a hreflang="zh-CN" href="{escape(item['url'])}">{title}</a><span class="source-label">{ui['read_original']}</span></li>""")
    return '<ul class="reading-list">' + "".join(rows) + "</ul>"


def biography(locale):
    ui = TEXT[locale]
    paragraphs = "".join(f'<p>{escape(paragraph)}</p>' for paragraph in ui["about_body"])
    return f'<div class="bio-copy">{paragraphs}</div>'


def contact_line(locale, value=None):
    ui = TEXT[locale]
    value = value or CATALOG["contact"]["wechat_id"]
    if not value:
        return ""
    return f"""<div class="wechat-line"><span>{ui['wechat_contact']} <strong class="mono notranslate" translate="no">{escape(value)}</strong></span>
<button type="button" class="button compact" data-copy-wechat="{escape(value)}" data-copied="{ui['copied_wechat']}">{ui['copy_wechat']}</button></div>"""


def follow(locale, route):
    ui = TEXT[locale]
    base = local_links(locale, route)["up"]
    media = escape(CATALOG["contact"]["follow_image"])
    return f"""<aside class="wechat-follow" id="wechat-follow"><a href="{base}assets/{media}" aria-label="{ui['follow']}">
<img src="{base}assets/{media}" alt="{ui['follow']}" loading="lazy" width="120" height="120"></a>
<div><strong>{ui['follow']}</strong><p>{ui['wechat_search']}</p></div></aside>"""


def home_product(locale, item, base):
    title = label(item, "title", locale)
    if " · " in title:
        title = title.split(" · ")[-1 if item["slug"] == "dispatch" else 0]
    description = label(item, "home_copy" if item.get("home_copy") else "description", locale)
    target = base + page_path(locale, app_route(item)) if item["kind"] == "tool" else creator_entry(base, item)
    preview = ""
    if item.get("home_image"):
        preview = f'<img src="{base}assets/{escape(item["home_image"])}" alt="" width="500" height="240">'
    return f'<li><a href="{target}">{preview}<div><strong>{title}</strong><span>{description}</span></div></a></li>'


def home_mini(locale, item, base):
    ui = TEXT[locale]
    title = label(item, "title", locale)
    target = base + page_path(locale, "products/" + item["slug"] + "/")
    asset = base + "assets/" + escape(item["image"])
    scan_image = base + "assets/" + escape(item["scan_preview"])
    preview = base + "assets/" + escape(item["screenshot"])
    return f"""<article class="home-mini-card" data-product="{item['slug']}">
    <a class="mini-preview" href="{target}" aria-label="{title}"><img src="{preview}" alt="" loading="lazy"></a>
    <div><h3><a href="{target}">{title}</a></h3><p>{label(item, 'description', locale)}</p>
    <details><summary>{ui['get_mini']}</summary>
    <a class="mini-qr" href="{asset}"><picture><source type="image/webp" srcset="{scan_image}"><img src="{asset}" alt="{title} · {ui['scan_home']}" loading="eager" width="459" height="459"></picture></a>
    </details></div></article>"""


def home(locale):
    ui = TEXT[locale]
    base = local_links(locale, HOME)["up"]
    # Home paths are relative to the current locale; media links use the site root.
    groups = {
        kind: sorted((item for item in CATALOG["products"] if item["kind"] == kind and "home_order" in item),
                     key=lambda item: item["home_order"])
        for kind in ("tool", "mini", "web")
    }
    featured = [item for item in CATALOG["articles"] if item["featured"]]
    designs = [item for item in CATALOG["works"] if item["kind"] == "design"]
    tool_links = "".join(home_product(locale, item, base) for item in groups["tool"])
    creator_links = "".join(home_product(locale, item, base) for item in groups["web"])
    mini_cards = "".join(home_mini(locale, item, base) for item in groups["mini"])
    samples = "".join(f'<img src="{base}assets/{escape(item["image"])}" alt="" loading="lazy">' for item in designs[:3])
    content = f"""<main id="main" class="homepage">
<header class="wrap personal-home"><div><h1 class="notranslate" translate="no">{ui['headline']}</h1><p>{escape(ui['intro'])}</p><p>{escape(ui['intro_more'])}</p>
<div class="actions"><a class="button primary" href="#selected-projects">{ui['browse']}</a>
<a href="collaboration/">{ui['work_together']}</a><a href="about/">{ui['bio_more']}</a></div></div>
{contact_line(locale)}</header>
<div class="section" id="selected-projects"><div class="wrap">
<p class="guest-note"><span data-days>{ui['product_intro']}</span> <a href="{MEMBERS}">{ui['members']}</a></p>
<section>
<div class="section-head"><h2>{ui['home_websites']}</h2><a href="products/#browser-tools">{ui['all_websites']}</a></div>
<ul class="home-product-list">{tool_links}</ul></section>
<section class="home-creators">
<div class="section-head"><h2>{ui['web']}</h2><a href="products/#web-products">{ui['all_creative_tools']}</a></div>
<ul class="home-product-list">{creator_links}</ul></section>
<section class="home-mini-section" id="mini">
<div class="section-head"><h2>{ui['mini_home']}</h2><a href="products/#mini">{ui['all_mini']}</a></div>
<div class="home-mini-list">{mini_cards}</div></section>
</div></div>
<section class="section" id="notes"><div class="wrap">
<div class="section-head"><h2>{ui['featured']}</h2><a href="articles/">{ui['all_articles']}</a></div>
<p class="muted">{ui['article_intro']}</p>
<div class="reading-spread">{articles_list(locale, featured)}{follow(locale, HOME)}</div></div></section>
<section class="section home-design-section"><div class="wrap">
<a class="home-design" href="works/"><div><h2>{ui['works']}</h2><p>{ui['design_intro']}</p><span>{ui['all_work']}</span></div>
<div class="home-design-thumbs" aria-hidden="true">{samples}</div></a></div></section>
</main>"""
    title = ui["headline"]
    return shell(locale, HOME, title, ui["intro"] + " " + ui["intro_more"], content, "contact.js")


def products(locale):
    ui = TEXT[locale]
    route = "products/"
    groups = {
        kind: sorted((item for item in CATALOG["products"] if item["kind"] == kind), key=lambda item: item.get("home_order", 999))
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
    articles = "".join(
        f'<section class="group"><h2>{label(items[0], "category", locale)}</h2>{articles_list(locale, items, False)}</section>'
        for items in by_category.values()
    )
    body += f'<div class="reading-spread article-archive"><div>{articles}</div>{follow(locale, "articles/")}</div>'
    return heading(locale, "articles/", ui["articles"], ui["article_intro"], body)


def works(locale):
    ui = TEXT[locale]
    body = "".join(
        f'<div id="{kind}">' + card_group(
            locale, "works/", ui[kind], [item for item in CATALOG["works"] if item["kind"] == kind],
            "creative-grid" if kind == "design" else "",
        ) + "</div>"
        for kind in ("design", "stickers")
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
    direct = contact_line(locale, contact)
    contact_note = f'<p class="muted">{ui["preview_contact"]}</p>' if preview_wechat else ""
    paragraphs = "".join(f'<p>{escape(paragraph)}</p>' for paragraph in ui["contact_body"])
    body = f"""<section class="contact-brief" aria-label="{ui['wechat_contact']}">{paragraphs}
{direct}{contact_note}</section>
<div class="services">{cards}</div>
{follow(locale, "collaboration/")}"""
    return heading(locale, "collaboration/", ui["collab"], ui["service_intro"], body, "contact.js")


def about(locale):
    ui = TEXT[locale]
    base = local_links(locale, "about/")["up"]
    products_link = base + page_path(locale, "products/")
    articles_link = base + page_path(locale, "articles/")
    body = f"""{biography(locale)}<p class="actions"><a class="button primary" href="{products_link}">{ui['about_products']}</a></p><div class="brief">{contact_line(locale)}
<a href="{GITHUB}">GitHub / niege9292</a></div>
<section class="group" id="updates"><h2>{ui["updates"]}</h2><article class="entry">
<time datetime="{SITE_UPDATE_DATE}">{SITE_UPDATE_DATE}</time>
<h3>{ui["update_title"]}</h3><p>{ui["update_desc"]}</p>
<a href="{articles_link}">{ui["all_articles"]}</a></article></section>"""
    return heading(locale, "about/", ui["about"], ui["about_lead"], body, "contact.js")


def creator_entry(base, item):
    return base + "apps/" + item["slug"] + "/" if item.get("local_app") else escape(item["url"])


def item_detail(locale, item, group):
    if item.get("app") == "video":
        item = {**item, **VIDEO_DETAIL}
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
        entry = creator_entry(base,item)
        if item.get("local_app") and not url.startswith(SITE_URL + "/apps/"):
            body += f'<div class="actions"><a class="button primary" href="{entry}">{ui["local_creator"]}</a> <a href="{escape(url)}" rel="noreferrer">{ui["original_site"]}</a></div>'
            if locale == "en":
                body += f'<p class="muted">{ui["creator_language"]}</p>'
        else:
            body += f'<p><a class="button primary" href="{entry}" rel="noreferrer">{ui["visit"]}</a></p>'

        check_label = {"homepage": "homepage_checked", "restricted": "limited"}.get(item.get("access_check"))
        if check_label and item.get("checked_at"):
            checked = escape(item["checked_at"])
            body += f'<p class="muted">{ui[check_label]} · <time datetime="{checked}">{checked}</time></p>'
    if item.get("code_url"):
        body += f'<p><a href="{escape(item["code_url"])}">{ui["github_projects"]} · GitHub</a></p>'
    if item.get("first_step"):
        body += f'<section class="first-step"><h2>{ui["first_step"]}</h2><p>{label(item, "first_step", locale)}</p></section>'
    if item.get("workflow"):
        heading_text = "How it fits your workflow" if locale == "en" else "适合用在哪一步"
        body += f'<section class="first-step"><h2>{heading_text}</h2><p>{label(item, "workflow", locale)}</p>'
        related = item.get("related")
        if related:
            body += f'<p><a href="{escape(related["url"])}" rel="noreferrer">{label(related, "title", locale)}</a></p>'
        body += '</section>'
    screenshot = item.get("screenshot")
    if screenshot:
        src = base + "assets/" + escape(screenshot)
        body += f'<figure class="product-screenshot"><a href="{src}"><img src="{src}" alt="{label(item, "title", locale)}"></a></figure>'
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


def qr_app(locale):
    return qr_view(locale, SITE_URL)


def quota_app(locale):
    en = locale == "en"
    usage = "My token usage" if en else "我的 Token 用量"
    countdowns = "My reset reminders" if en else "我的额度提醒"
    return (reset_view(locale)
            + f'<details class="reset-personal"><summary>{usage}</summary>{render_usage(locale)}</details>'
            + f'<details class="reset-personal"><summary>{countdowns}</summary>{personal_countdowns(locale)}</details>')


APPS = {
    "quota": (quota_app, ("product-tools.js", "token-usage.js", "reset-feed.js", "quota-resources.js"), "reset-tool.css"),
    "qr": (qr_app, ("vendor/qrcode-generator-1.4.4.js", "qr-tool.js?v=2"), "qr-tool.css?v=2"),
    "compress": (compress_view, ("compress-tool.js",), "compress-tool.css"),
    "seal": (seal_view, ("seal-tool.js",), "seal-tool.css"),
    "video": (video_view, (), "video-tool.css"),
}


def tool_app(locale, item):
    route = app_route(item)
    if item["app"] == "video" and locale == "zh":
        # Keep the full downloader usable at its original Pages URL.
        canonical = f"{SITE_URL}/{route}"
        template = (ROOT / "source" / "video-saver.html").read_text(encoding="utf-8")
        return template.replace("{members}", MEMBERS).replace("{canonical}", escape(canonical)).replace(
            "{en_url}", escape(f"{SITE_URL}/en/{route}"))
    render, scripts, style = APPS[item["app"]]
    base = local_links(locale, route)["up"]
    ui = TEXT[locale]
    title = label(item, "title", locale)
    description = item["description"][locale]
    listing = base + page_path(locale, "products/") + "#browser-tools"
    notice = f"<noscript><p>{ui['noscript']}</p></noscript>" if scripts else ""
    body = f"""<main id="main" class="wrap tool-workspace">
<header class="workspace-intro"><a href="{listing}">{ui['browser_tools']}</a>
<h1>{title}</h1><p>{escape(description)}</p></header>
{notice}{render(locale)}</main>"""
    if item["app"] == "video":
        body = body.replace("</main>", f'<p><a href="{MEMBERS}">{ui["members"]}</a></p></main>')
    return shell(locale, route, item["title"][locale] + " · " + TEXT[locale]["headline"], description, body, scripts, (style,))


def output_pages(locale, preview_wechat):
    if locale == "zh":
        yield from guide_pages(SITE_URL)
    yield from (
        (HOME, home(locale)), ("products/", products(locale)), ("articles/", archive(locale)),
        ("works/", works(locale)), ("lab/", lab(locale)), ("collaboration/", collaboration(locale, preview_wechat)),
        ("about/", about(locale)),
    )
    for group in ("products", "works"):
        for item in CATALOG[group]:
            yield f"{group}/{item['slug']}/", item_detail(locale, item, group)
            if item.get("app"):
                yield app_route(item), tool_app(locale, item)


def validate_catalog():
    ids = set()
    slugs = set()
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
            for field in ("title", "description", "category", "first_step", "workflow"):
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
                if not item.get("title_en", "").strip():
                    raise ValueError(f"Missing English article title: {identifier}")
                article_urls.add(url)
            for field in ("published_on", "reviewed_on", "checked_at"):
                if item.get(field):
                    date.fromisoformat(item[field])
            if item.get("kind") == "tool" and item.get("app") not in APPS:
                raise ValueError(f"Unknown product tool: {identifier}")
            if "home_order" in item and (section != "products" or type(item["home_order"]) is not int):
                raise ValueError(f"Invalid home order: {identifier}")
            for field in ("image", "image_en", "screenshot", "scan_preview", "home_image"):
                if item.get(field):
                    file = (ROOT / "source" / "assets" / item[field]).resolve()
                    if media not in file.parents or not file.is_file():
                        raise ValueError(f"Missing or invalid media file: {identifier}")


def copy_creator_apps(stage, sitemap):
    source = ROOT / "source" / "creator_apps"
    versions = json.loads((source / "versions.json").read_text(encoding="utf-8"))
    for item in CATALOG["products"]:
        if not item.get("local_app"):
            continue
        slug = item["slug"]
        entry = "apps/" + slug + "/"
        local_url = SITE_URL + "/" + entry.rstrip("/")
        origin = versions[slug]["origin"]
        if item["url"] != origin:
            raise ValueError(f"Published source origin mismatch: {slug}")
        target = stage / entry
        copytree(source / slug, target)
        for page in target.rglob("*.html"):
            html = page.read_text(encoding="utf-8")
            html = html.replace(origin, local_url)
            page.write_text(html, encoding="utf-8")
        SubElement(SubElement(sitemap, "url"), "loc").text = local_url + "/"


def member_gate(tool, title, en=False, guest=None):
    lang = "en" if en else "zh-CN"
    label = "Babuganchan" if en else "八步赶蝉"
    checking = ("Opening…" if en else "正在打开…") if tool else ("Connecting…" if en else "正在连接…")
    # Only this trusted build can supply the anonymous version. Escape HTML
    # delimiters so scripts inside the tool cannot end the JSON element.
    payload = json.dumps(guest, ensure_ascii=False).replace("<", r"\u003c") if guest else ""
    embedded = f'<script id="guest-page" type="application/json">{payload}</script>' if guest else ""
    hidden = 'hidden' if guest else ''
    home = "Home" if en else "返回首页"
    member = "Membership" if en else "会员中心"
    metadata = ""
    if guest:
        # Expose the tool description and canonical URL before JavaScript runs.
        metadata = "\n".join(re.findall(r'<(?:link rel="(?:canonical|alternate)"|meta (?:name="description"|property="og:[^"]+"))[^>]*>', guest.split("</head>", 1)[0]))
    return f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title><meta name="referrer" content="no-referrer">
{metadata}
<link rel="icon" href="/assets/media/profile/cicada.webp">
<style>body{{font:16px/1.7 system-ui;margin:0;background:#f6f6ed;color:#202719}}main{{max-width:30rem;padding:2rem;margin:9vh auto}}img{{border-radius:16px}}h1{{font-size:clamp(25px,5vw,34px);line-height:1.3}}button{{font:inherit;font-weight:650;background:#184d3e;color:white;padding:12px 20px;border:0;border-radius:10px;cursor:pointer}}a{{color:#315746}}p{{margin:1.4rem 0;color:#54594c}}</style>
<script defer src="/assets/membership.js?v=3"></script></head>
<body data-tool="{escape(tool)}">{embedded}<main {hidden}><img width="62" height="62" alt="{label}" src="/assets/media/profile/cicada.webp">
<h1>{escape(title)}</h1><p id="member-message" role="status">{checking}</p><button hidden id="member-start"></button>
<p><a href="{'/en/' if en else '/'}">{home}</a> · <a href="{MEMBERS}">{member}</a></p></main><noscript>{'Enable JavaScript to use this tool.' if en else '请启用 JavaScript 后使用工具。'}</noscript></body></html>"""


def protect_tools(stage, output, preview_wechat):
    pages = {}
    for item in CATALOG["products"]:
        if item.get("app"):
            paths = [page_path(loc, app_route(item)) + "index.html" for loc in TEXT]
        elif item.get("local_app"):
            paths = [file.relative_to(stage).as_posix() for file in sorted((stage / "apps" / item["slug"]).rglob("*.html"))]
        else:
            continue
        for path in paths:
            file = stage / path
            pages[path] = file.read_text(encoding="utf-8")
            en = path.startswith("en/")
            file.write_text(member_gate(path, item["title"]["en" if en else "zh"], en, pages[path]), encoding="utf-8")
    (stage / "member").mkdir(exist_ok=True)
    (stage / "member/index.html").write_text(member_gate("", "八步赶蝉"), encoding="utf-8")
    if output == OUTPUT.resolve() and not preview_wechat:
        bundle = ROOT / "member-system/src/pages.json"
        bundle.write_text(json.dumps(pages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_site(output, preview_wechat):
    output = output.resolve()
    manifest_name = ".generated-files.json"
    manifest = output / manifest_name
    old = json.loads(manifest.read_text(encoding="utf-8")) if manifest.is_file() else []
    with TemporaryDirectory(prefix="niege-build-") as temp:
        stage = Path(temp)
        copytree(ROOT / "source" / "assets", stage / "assets")
        (stage / "assets" / "quota-events.json").write_bytes((ROOT / "content" / "quota-events.json").read_bytes())
        (stage / ".nojekyll").touch()
        sitemap = Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for locale in TEXT:
            for route, html in output_pages(locale, preview_wechat):
                relative = page_path(locale, route)
                destination = stage / relative / "index.html"
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_text(html, encoding="utf-8")
                SubElement(SubElement(sitemap, "url"), "loc").text = SITE_URL + "/" + relative
        copy_creator_apps(stage, sitemap)
        protect_tools(stage, output, preview_wechat)
        (stage / "sitemap.xml").write_bytes(tostring(sitemap, encoding="utf-8", xml_declaration=True))
        (stage / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")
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
