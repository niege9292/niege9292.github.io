"""Bilingual image compressor. Encoding and previews run on the visitor's device."""
from html import escape
import json

LABELS = {
    "zh": {
        "image": "选择图片", "drop": "把图片拖到这里", "formats": "JPG、PNG、WebP、GIF · 单张最大 50 MB",
        "choose": "选择图片", "sample": "试用示例图", "settings": "导出设置", "format": "输出格式",
        "preset": "尺寸", "keep": "原图尺寸", "web": "网页配图 · 最长边 1600 px",
        "share": "社交分享 · 最长边 1080 px", "avatar": "小图 · 最长边 480 px",
        "custom": "自定义最大宽高", "width": "最大宽度 (px)", "height": "最大高度 (px)",
        "ratio": "保持原图比例，按宽高上限缩小。", "quality": "画质",
        "target": "文件体积上限 (KB)", "optional": "可选，例如 200",
        "targetHelp": "设置体积上限后，工具会先调整画质，必要时再缩小尺寸。",
        "preview": "压缩对比", "source": "原图", "result": "导出图", "download": "下载图片",
        "note": "图片在本机处理。动态图导出为静态图，JPG 使用白色底。",
        "working": "正在处理图片…", "badType": "请选择 JPG、PNG、WebP 或 GIF 图片。",
        "large": "图片超过 50 MB，请换一张较小的图片。", "pixels": "这张图片太大，请选择不超过 4000 万像素的图片。",
        "badImage": "浏览器无法读取这张图片，请检查文件是否完整。",
        "badSize": "请填写 1 到 12000 之间的整数像素。", "badTarget": "文件体积上限须为 1 到 51200 之间的整数。",
        "unsupported": "当前浏览器无法导出此格式，请选择 JPG 或 PNG。",
        "saved": "体积减少 {n}%", "larger": "体积增加 {n}% · 可降低画质或尝试 WebP",
        "same": "体积相同", "failTarget": "已达到最小尺寸，仍超过指定上限。",
        "reset": "清除图片", "sampleName": "竹知了挑战示例.jpg", "offline": "示例图暂时无法载入，请选择本机图片。",
        "single": "每次处理一张图片，请选择一个文件。", "previewFile": "图片预览",
        "ready": "图片已处理，可下载。", "auto": "自动选择 · 优先减小体积", "asSource": "原文件已足够小，保留原图。",
    },
    "en": {
        "image": "Choose an image", "drop": "Drop an image here", "formats": "JPG, PNG, WebP or GIF · Up to 50 MB each",
        "choose": "Choose image", "sample": "Try a sample", "settings": "Export settings", "format": "Output format",
        "preset": "Dimensions", "keep": "Original size", "web": "Web image · up to 1600 px",
        "share": "Social sharing · up to 1080 px", "avatar": "Thumbnail · up to 480 px",
        "custom": "Custom bounds", "width": "Max width (px)", "height": "Max height (px)",
        "ratio": "Fits within these limits and keeps the original proportions.", "quality": "Quality",
        "target": "File size limit (KB)", "optional": "Optional, e.g. 200",
        "targetHelp": "With a size limit, quality is adjusted first. Dimensions are reduced only if needed.",
        "preview": "Compression preview", "source": "Original", "result": "Export", "download": "Download image",
        "note": "Images stay on this device. Animation exports as a still image. JPG uses a white background.",
        "working": "Processing image…", "badType": "Choose a JPG, PNG, WebP or GIF image.",
        "large": "This image exceeds 50 MB. Choose a smaller file.", "pixels": "Choose an image of 40 megapixels or less.",
        "badImage": "Your browser could not read this image. Check that the file is complete.",
        "badSize": "Enter whole pixel values between 1 and 12000.", "badTarget": "Enter a whole number between 1 and 51200 KB.",
        "unsupported": "Your browser cannot export this format. Select JPG or PNG.",
        "saved": "{n}% smaller", "larger": "{n}% larger · Try lower quality or WebP",
        "same": "Same file size", "failTarget": "The smallest output still exceeds the requested limit.",
        "reset": "Clear image", "sampleName": "bamboo-cicada-sample.jpg", "offline": "The sample could not be loaded. Choose a local image.",
        "single": "Choose one image at a time.", "previewFile": "Image preview",
        "ready": "Your image is ready to download.", "auto": "Automatic · favor smaller files", "asSource": "The original is already smaller and has been kept.",
    },
}


def compress_view(lang):
    labels = LABELS[lang]
    messages = escape(json.dumps(labels, ensure_ascii=False), quote=True)
    presets = "".join(f'<option value="{value}">{labels[key]}</option>' for value, key in (
        ("keep", "keep"), ("1600", "web"), ("1080", "share"), ("480", "avatar"), ("custom", "custom")))
    return f'''<div class="compress-app" id="compress-app" data-labels="{messages}">
<section class="compress-drop" id="cmp-drop" aria-label="{labels['image']}">
<span class="compress-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4zM5 17l5-6 4 4 2-3 4 4"/><circle cx="15.5" cy="8.5" r="1.5"/></svg></span>
<div><h2>{labels['drop']}</h2><p>{labels['formats']}</p></div>
<div class="compress-actions"><button id="cmp-choose" class="button primary" type="button">{labels['choose']}</button>
<button id="cmp-sample" type="button" class="cmp-text">{labels['sample']}</button></div>
<input id="cmp-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden></section>
<div class="compress-layout">
<section class="compress-controls"><h2>{labels['settings']}</h2>
<label>{labels['format']}<select id="cmp-format"><option value="auto">{labels['auto']}</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
<label>{labels['preset']}<select id="cmp-preset">{presets}</select></label>
<div id="cmp-bounds" hidden><div class="compress-pair"><label>{labels['width']}<input id="cmp-width" type="number" min="1" max="12000" step="1" value="1600"></label>
<label>{labels['height']}<input id="cmp-height" type="number" min="1" max="12000" step="1" value="1600"></label></div><p>{labels['ratio']}</p></div>
<label id="cmp-quality-field"><span class="compress-line">{labels['quality']}<output id="cmp-quality-value" for="cmp-quality">82%</output></span>
<input id="cmp-quality" type="range" min="10" max="100" step="1" value="82"></label>
<label>{labels['target']}<input id="cmp-target" type="number" min="1" max="51200" step="1" placeholder="{labels['optional']}" aria-describedby="cmp-target-help"></label>
<p id="cmp-target-help">{labels['targetHelp']}</p></section>
<section class="compress-preview"><h2>{labels['preview']}</h2>
<p id="cmp-status" class="compress-status" role="status"></p>
<div class="compress-comparison"><figure><div class="compress-frame"><img id="cmp-before" alt="{labels['source']}" hidden></div><figcaption>{labels['source']}<strong id="cmp-before-meta">—</strong></figcaption></figure>
<figure><div class="compress-frame"><img id="cmp-after" alt="{labels['result']}" hidden></div><figcaption>{labels['result']}<strong id="cmp-after-meta">—</strong></figcaption></figure></div>
<p id="cmp-saving" aria-live="polite"></p><div class="compress-actions">
<a id="cmp-download" class="button primary" aria-disabled="true">{labels['download']}</a>
<button id="cmp-clear" class="cmp-text" hidden type="button">{labels['reset']}</button></div>
<p class="compress-note">{labels['note']}</p></section></div></div>'''
