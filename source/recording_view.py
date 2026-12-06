from html import escape


RECORDING_TEXT = {
    "zh": {
        "title": "录制已打开的视频",
        "intro": "在支持屏幕共享的桌面浏览器中打开视频。开始录制后，在浏览器的共享窗口中选择视频所在标签页或窗口。",
        "rights": "这是我发布的内容，或我已获得录制和保存的授权",
        "audio": "录制共享来源的声音（浏览器支持时）",
        "start": "选择画面并录制",
        "stop": "停止录制",
        "download": "下载录制文件",
        "clear": "清空录制",
        "preview": "录制预览",
        "limit": "录制暂存在当前页面，离开前请下载。每次最长 10 分钟，文件上限约 100 MB。",
        "unsupported": "当前浏览器不支持屏幕录制。可在电脑上使用支持屏幕共享和录制的浏览器。",
        "selecting": "请在浏览器共享窗口中选择要录制的画面。",
        "recording": "正在录制。录完后点击「停止录制」，也可在浏览器中停止共享。",
        "silent": "正在录制画面，当前共享来源没有提供声音。",
        "stopping": "正在整理录制文件…",
        "ready": "录制完成，可以预览和下载。",
        "limited": "已达到时间或文件大小上限。可以预览并下载已录制的部分。",
        "canceled": "未开始录制。可以再次选择画面。",
        "empty": "本次没有生成可保存的画面。请延长录制时间后重试。",
        "failed": "浏览器未能完成录制。请重新选择画面后重试。",
        "cleared": "录制已清空，可以开始下一次录制。",
        "noscript": "启用 JavaScript 后可以使用浏览器录制。",
    },
    "en": {
        "title": "Record a video you have open",
        "intro": "Open the video in a desktop browser with screen-sharing support. Start recording, then select the video tab or window in the browser’s sharing dialog.",
        "rights": "I published this content or have permission to record and save it",
        "audio": "Include audio from the selected source when supported",
        "start": "Choose what to record",
        "stop": "Stop recording",
        "download": "Download recording",
        "clear": "Clear recording",
        "preview": "Recording preview",
        "limit": "The recording stays on this page until you download it. Each recording is limited to 10 minutes and about 100 MB.",
        "unsupported": "This browser cannot record the screen. Try a desktop browser that supports screen sharing and recording.",
        "selecting": "Select what to record in the browser’s sharing dialog.",
        "recording": "Recording. Use Stop recording or stop sharing in your browser when you are finished.",
        "silent": "Recording video. The selected source did not provide audio.",
        "stopping": "Preparing the recording…",
        "ready": "Recording ready to preview and download.",
        "limited": "Reached the duration or file-size limit. You can preview and download the recorded portion.",
        "canceled": "Recording did not start. You can choose a source again.",
        "empty": "No video was captured. Try recording for a little longer.",
        "failed": "The browser could not finish recording. Select a source and try again.",
        "cleared": "Recording cleared. You can start another one.",
        "noscript": "Enable JavaScript to record from this browser.",
    },
}


def render_recording(locale):
    text = {key: escape(value, quote=True) for key, value in RECORDING_TEXT[locale].items()}
    statuses = (
        "unsupported", "selecting", "recording", "silent", "stopping", "ready",
        "limited", "canceled", "empty", "failed", "cleared",
    )
    messages = " ".join(f'data-{key}="{text[key]}"' for key in statuses)
    return f"""<section class="work-panel authorized-recorder" id="recording" {messages}>
<h2>{text["title"]}</h2>
<p>{text["intro"]}</p>
<label class="consent"><input id="recording-rights" type="checkbox" autocomplete="off">{text["rights"]}</label>
<label class="consent"><input id="recording-audio" type="checkbox" autocomplete="off">{text["audio"]}</label>
<div class="actions">
<button class="button primary" type="button" id="recording-start" disabled>{text["start"]}</button>
<button class="button" type="button" id="recording-stop" disabled>{text["stop"]}</button>
</div>
<p class="muted">{text["limit"]}</p>
<p class="status" id="recording-status" role="status"></p>
<div class="recording-preview" id="recording-preview" hidden>
<video id="recording-video" controls playsinline preload="metadata" aria-label="{text["preview"]}"></video>
<div class="actions">
<a class="button primary" id="recording-download" download>{text["download"]}</a>
<button class="button" type="button" id="recording-clear">{text["clear"]}</button>
</div>
</div>
<noscript><p>{text["noscript"]}</p></noscript>
</section>"""
