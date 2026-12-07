"""Bilingual landing page for the local Shizhen download assistant."""

LABELS = {
    "zh": {
        "setup": "安装桌面助手",
        "download": "下载测试版",
        "setup_note": "适用于可运行 Python 的 Windows、macOS 和 Linux。解压后按 README 安装，启动成功会自动打开电脑上的工作台。",
        "dependencies": "链接下载需要 yt-dlp，手机发现还需要 mitmproxy。分离音画合并时需要 FFmpeg。",
        "links": "有链接",
        "link_note": "粘贴视频播放页链接、文件直链或包含网址的分享文字。支持范围以 yt-dlp 和来源站点实际可访问情况为准。",
        "mobile": "App 里没有链接",
        "mobile_note": "电脑和手机连接同一 Wi-Fi。在手机配置桌面助手提供的代理后，播放视频并查看电脑列出的候选媒体。域名未知时可先发现域名，HTTPS 播放需信任本次会话证书。",
        "limits": "手机发现依赖 App 使用系统代理并接受会话证书。需要专用客户端解密或 DRM 的视频超出当前功能。",
        "source": "参考工具",
        "reference": "res-downloader 采用电脑代理和站点插件。Seal 与 YTDLnis 面向 Android 的链接分享下载。",
    },
    "en": {
        "setup": "Install the desktop assistant",
        "download": "Download the beta",
        "setup_note": "For computers running Python on Windows, macOS or Linux. Extract the archive and follow the README. Launching the assistant opens its local workspace.",
        "dependencies": "Link downloads require yt-dlp. Phone discovery also needs mitmproxy. FFmpeg combines separate audio and video.",
        "links": "Download from a link",
        "link_note": "Paste a video page, direct media URL or a share message with a link. Availability depends on yt-dlp support and the source site.",
        "mobile": "Discover media on a phone",
        "mobile_note": "Put the computer and phone on the same Wi-Fi. Configure the proxy shown in the assistant, play the video and check the detected media list. You can look up connection domains first. HTTPS media requires trusting the session certificate.",
        "limits": "Discovery requires the app to use the Wi-Fi proxy and accept the session certificate. App-specific decryption and DRM are outside the current scope.",
        "source": "Related tools",
        "reference": "res-downloader uses a desktop proxy and site plugins. Seal and YTDLnis download from links shared on Android.",
    },
}


def video_view(locale):
    text = LABELS[locale]
    assets = "../../../assets/" if locale == "en" else "../../assets/"
    return f"""<div class="video-workspace">
<section class="work-panel video-panel">
<h2>{text['setup']}</h2>
<p>{text['setup_note']}</p>
<p class="muted">{text['dependencies']}</p>
<div class="actions"><a class="button primary" href="{assets}shizhen-desktop.zip" download>{text['download']}</a></div>
</section>
<section class="work-panel video-guide">
<h2>{text['links']}</h2>
<p>{text['link_note']}</p>
<h2>{text['mobile']}</h2>
<p>{text['mobile_note']}</p>
<p class="muted">{text['limits']}</p>
</section>
</div>
<section class="work-panel video-guide">
<h2>{text['source']}</h2>
<p>{text['reference']}</p>
<p><a href="https://res.putyy.com/">res-downloader</a> · <a href="https://github.com/yt-dlp/yt-dlp">yt-dlp</a> ·
<a href="https://github.com/JunkFood02/Seal">Seal</a> · <a href="https://github.com/deniscerri/ytdlnis">YTDLnis</a></p>
</section>"""
