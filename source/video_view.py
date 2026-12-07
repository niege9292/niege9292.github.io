"""Browser interface for previewing and saving a locally selected video."""

LABELS = {
    "zh": {
        "choose": "选择视频文件",
        "local": "视频在当前设备处理。保存副本保留视频原有格式和画质。",
        "preview": "本地视频预览",
        "name": "新文件名（不含扩展名）",
        "save": "保存副本",
        "share": "系统分享",
        "clear": "移除视频",
        "help": "怎么从 App 取出视频？",
        "export_title": "先找 App 的保存或导出入口",
        "export": "在分享菜单里找「保存视频」「保存到相册」或「存储到文件」。保存后回到本页，从相册或文件中选取。",
        "record_title": "没有导出选项时，检查能否录屏",
        "record": "你有权录制且 App 允许时，可用系统录屏，再导入录像。录屏保留的是播放画面。App 如果限制录制，请向发布者索取原文件。",
        "iphone": "iPhone 录屏说明",
        "android": "Android 录屏说明",
    },
    "en": {
        "choose": "Choose a video file",
        "local": "The file stays on your device. Saving a copy keeps its format and quality.",
        "preview": "Local video preview",
        "name": "New filename (without extension)",
        "save": "Save a copy",
        "share": "Share via device",
        "clear": "Remove video",
        "help": "How do I get a video out of an app?",
        "export_title": "Look for an export option",
        "export": "In the app’s share menu, look for Save Video, Save to Photos or Save to Files. Then return here and choose the file from your device.",
        "record_title": "Check whether recording is allowed",
        "record": "If you have permission and the app allows it, use your phone’s screen recorder and import the recording. The recording captures playback. If the app restricts recording, ask the publisher for the original file.",
        "iphone": "iPhone screen recording",
        "android": "Android screen recording",
    },
}


def video_view(locale):
    text = LABELS[locale]
    android_locale = "zh-Hans" if locale == "zh" else "en"
    return f"""<div class="video-workspace">
<section class="work-panel video-panel" data-local-video>
<label for="local-file">{text['choose']}</label>
<input id="local-file" type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.mkv,.3gp" data-video-input aria-describedby="video-privacy">
<p id="video-privacy" class="muted">{text['local']}</p>
<p class="video-status" role="status" data-video-status></p>
<div class="video-result" data-video-result hidden>
<video controls playsinline preload="metadata" aria-label="{text['preview']}"></video>
<p class="muted video-file-info" data-video-info></p>
<label for="local-name">{text['name']}</label>
<input id="local-name" type="text" maxlength="110" data-video-name>
<div class="actions">
<button class="button primary" type="button" data-video-save>{text['save']}</button>
<button class="button" type="button" data-video-share hidden>{text['share']}</button>
<button class="button" type="button" data-video-clear>{text['clear']}</button>
</div>
</div>
</section>
<aside class="work-panel video-guide">
<h2>{text['help']}</h2>
<h3>{text['export_title']}</h3>
<p>{text['export']}</p>
<h3>{text['record_title']}</h3>
<p>{text['record']}</p>
<p><a href="https://support.apple.com/en-us/102653">{text['iphone']}</a> ·
<a href="https://support.google.com/android/answer/9075928?hl={android_locale}">{text['android']}</a></p>
</aside>
</div>"""
