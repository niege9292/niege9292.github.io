"""Localized interfaces for the site’s browser-based tools."""
from html import escape

TOOLS = {
    "quota": {
        "zh": {
            "nav": "返回产品详情", "platform": "平台或模型", "platform_hint": "例如 ChatGPT · GPT-5",
            "reset": "平台显示的恢复时间", "save": "保存倒计时", "edit_save": "保存修改",
            "cancel": "取消编辑", "items": "我的倒计时", "empty": "添加第一条记录，方便安排下一次使用。",
            "note": "请从平台界面查看恢复时间，再手动填入。记录保存在当前浏览器，平台变动时请以实际显示为准。日历文件可导入日历应用。",
            "edit": "编辑", "remove": "移除", "calendar": "导出日历", "ready": "已到记录的恢复时间",
            "remaining": "剩余 {hours} 小时 {minutes} 分钟", "storage_error": "浏览器未能保存记录，刷新后本次变更会丢失。",
            "invalid": "请输入有效的平台名称和恢复时间。",
        },
        "en": {
            "nav": "Product details", "platform": "Platform or model", "platform_hint": "e.g. ChatGPT · GPT-5",
            "reset": "Reset time shown by the platform", "save": "Save countdown", "edit_save": "Save changes",
            "cancel": "Cancel edit", "items": "My countdowns", "empty": "Add a reset time to plan your next session.",
            "note": "Check the reset time in your platform and enter it manually. Records stay in this browser. Refer to the platform if its estimate changes. Calendar files can be imported into a calendar app.",
            "edit": "Edit", "remove": "Remove", "calendar": "Export calendar event", "ready": "Recorded reset time reached",
            "remaining": "{hours} h {minutes} m remaining", "storage_error": "Your browser could not save the changes. They will be lost on reload.",
            "invalid": "Enter a valid platform name and reset time.",
        },
    },
    "archive": {
        "zh": {
            "nav": "返回产品详情", "source": "粘贴正文或 HTML", "file": "或导入本地 HTML / TXT",
            "picture_files": "随 HTML 归档的本地配图（选填）", "prepare": "整理正文", "example": "试用示例", "result": "整理结果",
            "markdown": "下载 Markdown", "html": "下载 HTML", "copy": "复制纯文本",
            "note": "先在浏览器正常打开文章，再粘贴你有权归档的内容，或导入已保存的文件。处理在本地完成。",
            "constraint": "公众号分享链接需要先在微信或浏览器正常打开。图片链接会列在文末。可选取最多 10 MB 的本地配图，内嵌到 HTML 文件里。",
            "size": "文件过大，限 5 MB。", "empty": "请先输入正文或选择文件。",
            "invalid": "没有找到可整理的正文。", "copied": "已复制。", "selected": "已选中文字，可手动复制。",
            "failed": "无法读取此文件。", "images": "原图链接", "local_images": "本地配图", "image_error": "请选择总大小不超过 10 MB 的 PNG、JPG、WebP 或 GIF 图片。",
        },
        "en": {
            "nav": "Product details", "source": "Paste article text or HTML", "file": "Or import a local HTML or TXT file",
            "picture_files": "Local images to include in the HTML (optional)", "prepare": "Prepare archive", "example": "Try an example", "result": "Cleaned text",
            "markdown": "Download Markdown", "html": "Download HTML", "copy": "Copy plain text",
            "note": "Open the article normally first, then paste content you are entitled to archive or import a file you saved. Processing happens locally.",
            "constraint": "Open WeChat share links in WeChat or your browser first. Image URLs appear at the end. Up to 10 MB of selected local images can be embedded in the exported HTML.",
            "size": "File exceeds the 5 MB limit.", "empty": "Paste article content or choose a file.",
            "invalid": "No article text was found.", "copied": "Copied.", "selected": "Text selected for manual copying.",
            "failed": "Could not read that file.", "images": "Original image links", "local_images": "Local images", "image_error": "Choose PNG, JPEG, WebP, or GIF images totaling up to 10 MB.",
        },
    },
    "video": {
        "zh": {
            "nav": "返回产品详情", "direct_mode": "已有授权视频直链", "input": "可直接访问的视频文件链接", "filename": "保存名称（选填）",
            "rights": "我有权保存这个文件", "save": "下载视频文件", "browser": "在浏览器打开视频",
            "note": "桌面浏览器可录制你有权保存的内容。如果已有可访问的 MP4 或 WebM 直链，也可以直接保存文件。",
            "constraint": "站内下载支持允许跨域读取、大小不超过 100 MB 的视频。若源站限制，仍可通过浏览器打开源文件。",
            "invalid": "请输入 HTTPS 的 MP4 或 WebM 文件直链。", "waiting": "正在读取视频…",
            "large": "文件超过 100 MB，请使用浏览器打开源文件。", "not_video": "源地址返回的内容不是 MP4 或 WebM 视频。",
            "failed": "浏览器无法读取此文件。可以打开源文件，或换一个可直接访问的链接。",
            "saved": "已交给浏览器保存。",
        },
        "en": {
            "nav": "Product details", "direct_mode": "I have an authorized direct video link", "input": "Direct video file URL", "filename": "Save as (optional)",
            "rights": "I have permission to save this file", "save": "Download video file", "browser": "Open video in browser",
            "note": "Record content you are authorized to keep in a desktop browser, or save an MP4 or WebM file from an authorized direct link.",
            "constraint": "In-page downloads support files up to 100 MB from servers that allow cross-origin requests. You can also open the original file in your browser.",
            "invalid": "Enter a direct HTTPS link to an MP4 or WebM file.", "waiting": "Reading video…",
            "large": "The file is over 100 MB. Open the original in your browser instead.", "not_video": "The URL did not return MP4 or WebM video.",
            "failed": "Your browser could not read this file. Open the original or choose a different direct link.",
            "saved": "The file was handed to your browser to save.",
        },
    },
}


def quota(m):
    return f"""<form id="product-form" class="work-panel">
<div class="field-pair"><label for="quota-platform">{m['platform']}<input id="quota-platform" required maxlength="80" placeholder="{m['platform_hint']}"></label>
<label for="quota-reset">{m['reset']}<input id="quota-reset" type="datetime-local" required></label></div>
<div class="actions"><button class="button primary" type="submit" id="quota-save">{m['save']}</button>
<button class="button" type="button" id="quota-cancel" hidden>{m['cancel']}</button></div>
</form>
<section class="work-panel"><h2>{m['items']}</h2><p id="quota-empty">{m['empty']}</p><ul id="quota-list" class="quota-list"></ul></section>"""


def archive(m):
    return f"""<form id="product-form" class="work-panel">
<label for="archive-input">{m['source']}<textarea id="archive-input" rows="6"></textarea></label>
<label for="archive-file">{m['file']}<input id="archive-file" type="file" accept=".html,.htm,.txt,text/html,text/plain"></label>
<label for="archive-images">{m['picture_files']}<input id="archive-images" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple></label>
<div class="actions"><button class="button primary" type="submit">{m['prepare']}</button>
<button class="button" type="button" id="archive-example">{m['example']}</button></div></form>
<section class="work-panel" id="archive-result" hidden>
<label for="archive-output">{m['result']}<textarea id="archive-output" rows="9" readonly></textarea></label>
<div class="actions"><button class="button" type="button" id="archive-copy">{m['copy']}</button>
<button class="button primary" type="button" id="archive-markdown">{m['markdown']}</button>
<button class="button" type="button" id="archive-html">{m['html']}</button></div></section>"""


def video(m):
    return f"""<details class="work-panel"><summary>{m['direct_mode']}</summary>
<form id="product-form">
<label for="video-url">{m['input']}<input id="video-url" type="url" placeholder="https://example.com/video.mp4" required></label>
<label for="video-filename">{m['filename']}<input id="video-filename" maxlength="120"></label>
<label class="consent"><input id="video-rights" type="checkbox" required>{m['rights']}</label>
<div class="actions"><button class="button primary" id="video-save" type="submit">{m['save']}</button>
<a class="button" id="video-original" target="_blank" rel="noopener noreferrer" hidden>{m['browser']}</a></div>
</form></details>"""


RENDERERS = {"quota": quota, "archive": archive, "video": video}


def render_tool(kind, locale, backlink, extra=""):
    messages = {key: escape(value, quote=True) for key, value in TOOLS[kind][locale].items()}
    attributes = " ".join(f'data-{key.replace("_", "-")}="{value}"' for key, value in messages.items())
    limit = f'<p class="muted">{messages["constraint"]}</p>' if "constraint" in messages else ""
    return f"""<p><a href="{escape(backlink, quote=True)}">{messages['nav']}</a></p>
<div class="product-tool" data-kind="{kind}" {attributes}>
<p>{messages['note']}</p>{extra}{RENDERERS[kind](messages)}
<p class="status" id="product-status" role="status"></p>{limit}</div>"""
