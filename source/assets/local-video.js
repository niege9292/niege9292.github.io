(() => {
  const panel = document.querySelector("[data-local-video]");
  if (!panel) return;

  const input = panel.querySelector("[data-video-input]");
  const result = panel.querySelector("[data-video-result]");
  const preview = panel.querySelector("video");
  const status = panel.querySelector("[data-video-status]");
  const name = panel.querySelector("[data-video-name]");
  const info = panel.querySelector("[data-video-info]");
  const share = panel.querySelector("[data-video-share]");
  const format = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
  const en = document.documentElement.lang === "en";
  const fallbackName = en ? "video" : "我的视频";
  const messages = en ? {
    invalid: "Choose a non-empty video file, such as MP4, MOV or WebM.",
    ready: "Video imported on this device.",
    unplayable: "This browser cannot play the video. You can still save the original file.",
    saved: "Video sent to your browser for download.",
    shared: "Video handed off to your device’s share menu.",
    shareError: "Sharing is unavailable. Use Save a copy to keep the video.",
  } : {
    invalid: "请选择非空的视频文件，例如 MP4、MOV 或 WebM。",
    ready: "已在设备上导入视频。",
    unplayable: "当前浏览器无法播放这段视频，仍可保存原文件。",
    saved: "已交给浏览器下载，可查看下载记录。",
    shared: "视频已交给系统分享菜单。",
    shareError: "当前无法打开系统分享，可以使用「保存副本」。",
  };
  const extensions = /\.(mp4|mov|m4v|webm|mkv|ogv|avi|3gp|3g2|mpeg|mpg|mts|m2ts|ts|wmv)$/i;
  let current;

  function getExtension(file) {
    return extensions.exec(file.name)?.[0] ?? "";
  }

  function cleanName(value) {
    return value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim().replace(/^[. ]+|[. ]+$/g, "");
  }

  function outputName() {
    const base = cleanName(name.value.replace(extensions, ""));
    return (base || fallbackName) + current.extension;
  }

  function canShareFile(file) {
    try {
      return typeof navigator.share === "function" && navigator.canShare?.({ files: [file] });
    } catch {
      return false;
    }
  }

  function clearVideo() {
    preview.pause();
    preview.removeAttribute("src");
    preview.load();
    if (current) URL.revokeObjectURL(current.url);
    current = undefined;
    result.hidden = true;
    status.textContent = "";
  }

  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;

    clearVideo();
    const extension = getExtension(file);
    const genericType = !file.type || file.type === "application/octet-stream";
    if (!file.size || (!file.type.startsWith("video/") && !(genericType && extension))) {
      input.value = "";
      status.textContent = messages.invalid;
      return;
    }

    current = { file, extension, url: URL.createObjectURL(file) };
    name.value = extension ? file.name.slice(0, -extension.length) : file.name;
    const size = file.size < 1024 * 1024
      ? `${format.format(file.size / 1024)} KB`
      : `${format.format(file.size / (1024 * 1024))} MB`;
    info.textContent = `${file.name} · ${size}`;
    share.hidden = !canShareFile(file);
    result.hidden = false;
    preview.src = current.url;
    status.textContent = messages.ready;
  });

  preview.addEventListener("error", () => {
    if (current && preview.error) status.textContent = messages.unplayable;
  });

  panel.querySelector("[data-video-save]").addEventListener("click", () => {
    if (!current) return;

    const url = URL.createObjectURL(current.file);
    const link = document.createElement("a");
    link.href = url;
    link.download = outputName();
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = messages.saved;
  });

  share.addEventListener("click", async () => {
    if (!current) return;

    const selection = current;
    const file = new File([selection.file], outputName(), { type: selection.file.type });
    try {
      await navigator.share({ files: [file] });
      if (current === selection) status.textContent = messages.shared;
    } catch (error) {
      if (current === selection && error.name !== "AbortError") status.textContent = messages.shareError;
    }
  });

  panel.querySelector("[data-video-clear]").addEventListener("click", () => {
    clearVideo();
    input.value = "";
    input.focus();
  });
})();
