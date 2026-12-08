"""Bilingual entry points for web downloads and phone saving options."""

VIDEO_SITE = "https://shizhen-studio.congenialledge4.chatgpt.site/"

LABELS = {
    "zh": {
        "links": "有分享链接",
        "launch": "打开视频下载器",
        "link_note": "粘贴网页网址或分享文字，点击「下载视频」。网页直接使用，无需安装 Python 3。",
        "mobile": "App 里没有链接",
        "mobile_note": "先在 App 里找「保存到相册」。如果 App 允许录屏，可以用手机自带的功能保存播放画面。需要原文件时，从创作者后台导出或向发布者索取。",
        "guide": "查看手机保存办法",
        "setup": "开发者选项",
        "setup_note": "旧版桌面助手为源码包，需 Python 3。可在下载器页面的「开发者选项」找到。",
    },
    "en": {
        "links": "Download from a link",
        "launch": "Open the video downloader",
        "link_note": "Paste a page URL or share text and click Download. The web tool works without installing Python 3. Its interface is in Chinese.",
        "mobile": "When the app has no link",
        "mobile_note": "Look for Save to Photos in the app. If the app allows it, use your phone’s screen recorder. For the original file, export it from your creator dashboard or ask the publisher.",
        "guide": "See ways to save on your phone",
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
<p><a href="{VIDEO_SITE}#developer">{text['setup']}</a> · <a href="https://res.putyy.com/">res-downloader</a> ·
<a href="https://github.com/JunkFood02/Seal">Seal</a> · <a href="https://github.com/deniscerri/ytdlnis">YTDLnis</a></p></details>
</section>
</div>"""
