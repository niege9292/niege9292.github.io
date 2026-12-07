"""Bilingual entry points for web downloads and phone media discovery."""

VIDEO_SITE = "https://shizhen-studio.congenialledge4.chatgpt.site/"

LABELS = {
    "zh": {
        "links": "有分享链接",
        "launch": "打开视频下载器",
        "link_note": "复制 B 站公开视频页或分享文字，点击「下载视频」。来源限制网页下载时，可以将原链接带到桌面助手继续。",
        "mobile": "App 里没有链接",
        "download": "下载桌面助手",
        "mobile_note": "手机和电脑连接同一 Wi-Fi。在手机设置助手提供的代理，然后打开 App 播放视频。找到的视频会显示在电脑上，可以尝试下载。",
        "setup": "安装和接入",
        "setup_note": "解压后按 README 启动。助手用 Python 运行，桌面 B 站 MP4 下载使用系统的 curl。手机发现与下载另需 mitmproxy 和 yt-dlp。HTTPS 视频需要手机信任本次会话证书，能否发现视 App 的设置而定。",
        "refs": "相关工具",
        "reference": "res-downloader 使用电脑代理和站点插件。Seal 与 YTDLnis 可处理 Android 分享出来的视频链接。",
    },
    "en": {
        "links": "Download from a link",
        "launch": "Open the video downloader",
        "link_note": "Paste a public Bilibili URL or share message and click Download. If the source restricts web downloads, pass the link to the desktop assistant. The downloader interface is in Chinese.",
        "mobile": "When the app has no link",
        "download": "Download the desktop assistant",
        "mobile_note": "Connect the phone and computer to the same Wi-Fi. Configure the proxy shown in the assistant, then play the video in the app. Detected videos appear on the computer.",
        "setup": "Install and connect",
        "setup_note": "Extract the archive and follow the README. The assistant runs on Python and uses your system’s curl for Bilibili MP4 downloads. Phone media discovery and downloading need mitmproxy and yt-dlp. HTTPS media discovery depends on the app’s proxy and certificate settings.",
        "refs": "Related tools",
        "reference": "res-downloader uses a desktop proxy and site plugins. Seal and YTDLnis handle shared video links on Android.",
    },
}


def video_view(locale):
    text = LABELS[locale]
    assets = "../../../assets/" if locale == "en" else "../../assets/"
    return f"""<div class="video-workspace">
<section class="work-panel video-panel">
<h2>{text['links']}</h2>
<p>{text['link_note']}</p>
<div class="actions"><a class="button primary" href="{VIDEO_SITE}" rel="noreferrer">{text['launch']}</a></div>
</section>
<section class="work-panel video-guide">
<h2>{text['mobile']}</h2>
<p>{text['mobile_note']}</p>
<p><a class="button" href="{assets}shizhen-desktop.zip" download>{text['download']}</a></p>
<details><summary>{text['setup']}</summary><p>{text['setup_note']}</p></details>
</section>
</div>
<section class="work-panel video-guide">
<h2>{text['refs']}</h2>
<p>{text['reference']}</p>
<p><a href="https://res.putyy.com/">res-downloader</a> · <a href="https://github.com/yt-dlp/yt-dlp">yt-dlp</a> ·
<a href="https://github.com/JunkFood02/Seal">Seal</a> · <a href="https://github.com/deniscerri/ytdlnis">YTDLnis</a></p>
</section>"""
