"""Bilingual entry points for web downloads and phone saving options."""

VIDEO_SITE = "https://shizhen-studio.congenialledge4.chatgpt.site/"

LABELS = {
    "zh": {
        "links": "有分享链接",
        "launch": "打开视频下载器",
        "link_note": "粘贴网页网址或分享文字，点击「下载视频」。B 站网页访问失败时，会提供复制链接和打开开源桌面版的入口。",
        "mobile": "App 里没有链接",
        "mobile_note": "手机和电脑连同一 Wi-Fi。用 res-downloader 的正式安装包接入手机，播放后在电脑上预览并下载可识别的媒体。",
        "guide": "打开手机接入与安装指南",
        "setup": "开发者选项",
        "setup_note": "旧版桌面助手为源码包，需 Python 3。可在下载器页面的「开发者选项」找到。",
    },
    "en": {
        "links": "Download from a link",
        "launch": "Open the video downloader",
        "link_note": "Paste a page URL or share text and click Download. If Bilibili is unavailable to the web tool, copy the link to the open-source desktop app for Bilibili.",
        "mobile": "When the app has no link",
        "mobile_note": "Connect your phone and computer to the same Wi-Fi. Use the official res-downloader release to connect your phone, then play the video and preview any detected media on the computer.",
        "guide": "Open the phone setup and install guide",
        "setup": "Developer options",
        "setup_note": "The older desktop assistant is a source archive that requires Python 3. It’s available under Developer options on the downloader website.",
    },
}


def video_view(locale):
    text = LABELS[locale]
    return f"""<div class="video-workspace">
<section class="work-panel video-panel">
<h2>{text['links']}</h2>
<p>{text['link_note']}</p>
<div class="actions"><a class="button primary" href="{VIDEO_SITE}">{text['launch']}</a></div>
</section>
<section class="work-panel video-guide">
<h2>{text['mobile']}</h2>
<p>{text['mobile_note']}</p>
<p><a href="{VIDEO_SITE}#local-video">{text['guide']}</a></p>
<details><summary>{text['setup']}</summary><p>{text['setup_note']}</p>
<p><a href="{VIDEO_SITE}#developer">{text['setup']}</a> · <a href="https://github.com/ScottSloan/Bili23-Downloader/releases/latest">Bili23-Downloader</a> ·
<a href="https://github.com/JunkFood02/Seal">Seal</a> · <a href="https://github.com/deniscerri/ytdlnis">YTDLnis</a></p></details>
</section>
</div>"""
