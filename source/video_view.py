"""Links to the independent video tool and its policy pages."""

VIDEO_SITE = "https://shizhen-studio.congenialledge4.chatgpt.site/"


VIDEO_DETAIL = {
    "first_step": {
        "zh": "粘贴公开分享链接，确认有权保存且来源允许下载后，点击「解析作品」。",
        "en": "Paste the public share link. Check that you have permission and the source allows downloads before continuing."
    },
    "workflow": {
        "zh": "优先使用原平台保存功能。没有可用链接时，请联系作者取得原件。也可以在本机处理已有的音视频或字幕。",
        "en": "Prefer the platform’s save feature or request a file from the creator. You can also process local media and captions in your browser."
    }
}


def video_view(locale):
    return f"""<div class="video-workspace">
<section class="work-panel video-panel">
<h2>Save authorized media</h2>
<p>Use the source platform’s own save option first. Only submit a public link if you own the work or have permission and the source allows downloads. WeChat Channels short links may be processed by Aiys and BugPk. Other social links may be sent to BugPk.</p>
<div class="actions"><a class="button primary" href="/tools/video-file-saver/">Open the video tool</a></div>
</section>
<section class="work-panel video-guide">
<h2>Looking for the share link?</h2>
<p>Open the post on your phone, tap Share and scroll through the lower row. If copying is unavailable, ask the creator for a file. Do not bypass restrictions.</p>
<p><a href="/tools/video-file-saver/#guide">Illustrated guide</a> · <a href="/tools/video-file-saver/#terms">Terms</a> · <a href="/tools/video-file-saver/#privacy">Privacy</a> · <a href="/tools/video-file-saver/#report">Copyright complaints</a></p>
</section></div>"""
