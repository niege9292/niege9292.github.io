"""Public URL reader and a browser-local bookmarklet."""
from html import escape

WORDS = {
    "zh": {
        "label": "公开网页链接", "read": "读取正文", "copy": "复制给 AI", "download": "下载 Markdown",
        "out": "正文与来源", "sample": "用示例链接试一次", "loading": "正在读取网页正文…",
        "invalid": "请输入公开的 HTTPS 网页链接。请移除登录凭证、签名参数或内网地址。",
        "blocked": "没有取得可用的正文。可以正常打开原网页，再用下面的书签一键复制正文。",
        "third": "这次使用了 Jina Reader。", "direct": "已由浏览器直接提取正文。",
        "copied": "正文和来源已复制。", "selected": "已选中正文，可按复制键。",
        "notice": "只提交公开链接。浏览器无法直接读取时，会把网址交给第三方 Jina Reader 读取。请勿提交私人分享或登录链接。",
        "bookmark": "正常打开网页后，一键复制正文", "bookmark_label": "复制网页正文",
        "bookmark_help": "把这个按钮拖到桌面浏览器的书签栏。以后打开网页，点一次书签，即可复制当前页的正文与出处。",
        "fallback": "书签在当前网页本地工作，适用于你已正常打开的页面。微信内置浏览器可能不支持书签脚本。",
    },
    "en": {
        "label": "Public webpage URL", "read": "Read page", "copy": "Copy for AI", "download": "Download Markdown",
        "out": "Text and source", "sample": "Try a sample URL", "loading": "Reading the page…",
        "invalid": "Enter a public HTTPS webpage URL. Remove credentials, signed parameters, or internal addresses.",
        "blocked": "No usable text was returned. Open the original page normally, then use the bookmark below to copy the visible text.",
        "third": "Read through Jina Reader.", "direct": "Extracted directly in your browser.",
        "copied": "Text and source copied.", "selected": "Text selected for manual copying.",
        "notice": "Submit only public links. If your browser cannot read a page directly, its URL is sent to the third-party Jina Reader. Keep private or sign-in links out of this tool.",
        "bookmark": "Copy text from a page you already have open", "bookmark_label": "Copy webpage text",
        "bookmark_help": "Drag this button to your desktop browser’s bookmarks bar. On a page you want to read, click the bookmark once to copy visible text and its source.",
        "fallback": "The bookmark runs locally on the page you opened normally. WeChat’s in-app browser may not support bookmark scripts.",
    },
}


def render_url_reader(locale):
    m = {key: escape(value, quote=True) for key, value in WORDS[locale].items()}
    data = " ".join(f'data-{key}="{m[key]}"' for key in
                    ("loading", "invalid", "blocked", "third", "direct", "copied", "selected"))
    return f"""<section class="work-panel link-reader" id="link-reader" {data}>
<form id="link-reader-form">
<label for="link-reader-url">{m['label']}<input id="link-reader-url" type="url" placeholder="https://example.com/" inputmode="url" required></label>
<div class="actions"><button class="button primary" type="submit" id="link-reader-submit">{m['read']}</button>
<button class="button" type="button" id="link-reader-example">{m['sample']}</button></div>
</form>
<p class="muted">{m['notice']}</p>
<p id="link-reader-status" class="status" role="status"></p>
<div id="link-reader-result" hidden>
<label for="link-reader-text">{m['out']}<textarea id="link-reader-text" rows="13" readonly></textarea></label>
<div class="actions"><button class="button primary" id="link-reader-copy" type="button">{m['copy']}</button>
<button class="button" id="link-reader-download" type="button">{m['download']}</button></div>
</div></section>
<section class="work-panel reader-bookmark"><h2>{m['bookmark']}</h2><p>{m['bookmark_help']}</p>
<a class="button" id="link-reader-bookmark" draggable="true">{m['bookmark_label']}</a>
<p class="muted">{m['fallback']}</p></section>"""
