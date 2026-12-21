"""Check the rendered site without accessing external services."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import sys

from build import ROOT, CATALOG, HAN, OUTPUT, page_path

HAN_TEXT = re.compile(HAN)
VISIBLE_ATTRIBUTES = ("alt", "aria-label", "title", "placeholder", "content")


class Page(HTMLParser):
    def __init__(self, path, markup=None):
        super().__init__()
        self.path = path
        self.ids = set()
        self.refs = []
        self.article_links = []
        self.lang = ""
        self.raw_text = None
        self.feed(markup or path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "source" and values.get("srcset"):
            for candidate in values["srcset"].split(","):
                if candidate.strip():
                    self.refs.append((candidate.split()[0], True))
        if tag == "html":
            self.lang = values.get("lang")
        if tag in ("script", "style"):
            self.raw_text = tag
        if self.lang == "en":
            for key in VISIBLE_ATTRIBUTES:
                self.check_english(values.get(key) or "")
        if "id" in values:
            if values["id"] in self.ids:
                raise ValueError(f"Duplicate HTML ID in {self.path.name}")
            self.ids.add(values["id"])
        if tag in {"img", "script", "link", "a"}:
            for key in ("href", "src"):
                if key not in values:
                    continue
                link = values[key]
                if tag == "a" and urlsplit(link).hostname == "mp.weixin.qq.com":
                    self.article_links.append(link)
                asset = tag in {"img", "script"} or values.get("rel") in {"stylesheet", "icon"}
                self.refs.append((link, asset))

    def handle_endtag(self, tag):
        if tag == self.raw_text:
            self.raw_text = None

    def handle_data(self, text):
        if self.lang == "en" and not self.raw_text:
            self.check_english(text)

    def check_english(self, text):
        if HAN_TEXT.search(text):
            raise ValueError(f"Untranslated text on English page {self.path}: {text.strip()[:80]}")


def check_site(output):
    pages = {path: Page(path) for path in output.rglob("*.html") if path.relative_to(output).parts[0] != "apps"}
    if not pages:
        raise ValueError("Build docs before checking")
    bundle = json.loads((ROOT / "member-system/src/pages.json").read_text(encoding="utf-8"))
    expected = {path.relative_to(output).as_posix() for path in output.rglob("*.html") if "data-tool=" in path.read_text(encoding="utf-8") and path != output / "member/index.html" and "/assets/membership.js" in path.read_text(encoding="utf-8")}
    assert set(bundle) == expected and len(expected) >= 14
    for relative, html in bundle.items():
        path = output / relative
        assert f'data-tool="{relative}"' in path.read_text(encoding="utf-8")
        if output == OUTPUT.resolve():
            payload = path.read_text(encoding="utf-8").split('<script id="guest-page" type="application/json">', 1)[1].split('</script>', 1)[0]
            assert json.loads(payload) == html, relative
        if not relative.startswith("apps/"):
            pages[path].ids.update(Page(path, html).ids)
            pages[path].refs.extend(Page(path, html).refs)
    for path, page in pages.items():
        relative = path.relative_to(output)
        expected_lang = "en" if relative.parts[0] == "en" else "zh-CN"
        assert page.lang == expected_lang, relative
        for link, asset in page.refs:
            parsed = urlsplit(link)
            if parsed.netloc:
                assert parsed.scheme == "https" and not asset, (relative, link)
                continue
            assert not parsed.scheme, (relative, link)
            target = (output / parsed.path[1:]).resolve() if parsed.path.startswith("/") else (path.parent / parsed.path).resolve() if parsed.path else path
            if target.is_dir():
                target /= "index.html"
            assert output in target.parents and target.is_file(), (relative, link)
            if parsed.fragment:
                assert target in pages and parsed.fragment in pages[target].ids, (relative, link)
    for loc in ("zh", "en"):
        for route, featured_only in (("", True), ("articles/", False)):
            page = pages[output / page_path(loc, route) / "index.html"]
            expected = {item["url"] for item in CATALOG["articles"] if not featured_only or item["featured"]}
            assert set(page.article_links) == expected and len(page.article_links) == len(expected), route
    sensitive = re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----")
    for path in output.rglob("*"):
        if path.suffix in {".html", ".js", ".css", ".json"}:
            assert not sensitive.search(path.read_text(encoding="utf-8")), path.name
    apps = [item for item in CATALOG["products"] if item.get("local_app")]
    for item in apps:
        index = output / "apps" / item["slug"] / "index.html"
        assert index.is_file(), index
        for link, asset in Page(index, bundle[index.relative_to(output).as_posix()]).refs:
            if asset:
                parsed = urlsplit(link)
                assert not parsed.netloc and not parsed.scheme and (index.parent / parsed.path).is_file(), (index, link)
    print(f"Verified {len(pages)} bilingual pages and {len(apps)} creator app entries, assets and links.")


if __name__ == "__main__":
    check_site(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else OUTPUT)
