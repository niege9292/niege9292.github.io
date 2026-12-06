(() => {
  const panel = document.getElementById("recording");
  if (!panel) return;
  const field = (name) => document.getElementById(`recording-${name}`);
  const rights = field("rights");
  const audio = field("audio");
  const start = field("start");
  const stop = field("stop");
  const preview = field("preview");
  const video = field("video");
  const download = field("download");
  const clear = field("clear");
  const status = field("status");
  const supported = Boolean(window.isSecureContext && navigator.mediaDevices?.getDisplayMedia &&
    typeof MediaRecorder === "function");
  const maxBytes = 100 * 1024 * 1024;
  const maxDuration = 10 * 60 * 1000;
  let session = null;
  let resultUrl = null;

  function show(message) {
    status.textContent = panel.dataset[message] || "";
  }

  function syncControls() {
    start.disabled = !supported || Boolean(session) || !rights.checked || Boolean(resultUrl);
    stop.disabled = !session?.recorder || session.stopping;
    rights.disabled = audio.disabled = !supported || Boolean(session);
  }

  function stopTracks(stream) {
    for (const track of stream?.getTracks() || []) track.stop();
  }

  function release(recording) {
    clearTimeout(recording.timer);
    stopTracks(recording.stream);
  }

  function cancel(recording, message) {
    if (session !== recording) return;
    session = null;
    if (recording.recorder && recording.recorder.state !== "inactive") {
      try { recording.recorder.stop(); } catch { /* The tracks will be stopped below. */ }
    }
    release(recording);
    recording.chunks.length = 0;
    show(message);
    syncControls();
  }

  function finish(recording) {
    if (session !== recording) return;
    session = null;
    release(recording);
    if (recording.chunks.length === 0) {
      show("empty");
    } else {
      const type = recording.recorder.mimeType || recording.chunks[0].type || "video/webm";
      const extension = type.startsWith("video/mp4") ? "mp4" : "webm";
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      const file = new Blob(recording.chunks, { type });
      resultUrl = URL.createObjectURL(file);
      video.src = resultUrl;
      download.href = resultUrl;
      download.download = `niege-recording-${timestamp}.${extension}`;
      preview.hidden = false;
      show(recording.limited ? "limited" : "ready");
    }
    recording.chunks.length = 0;
    syncControls();
  }

  function requestStop(recording) {
    if (session !== recording || recording.stopping) return;
    recording.stopping = true;
    show("stopping");
    syncControls();
    try {
      if (recording.recorder.state !== "inactive") recording.recorder.stop();
    } catch {
      cancel(recording, "failed");
    } finally {
      release(recording);
    }
  }

  function keepChunk(recording, chunk) {
    if (session !== recording || recording.full || chunk.size === 0) return;
    if (recording.bytes + chunk.size > maxBytes) {
      recording.full = true;
      recording.limited = true;
      requestStop(recording);
      return;
    }
    recording.chunks.push(chunk);
    recording.bytes += chunk.size;
  }

  async function begin() {
    if (!supported || !rights.checked || session || resultUrl) return;
    const includeAudio = audio.checked;
    const recording = { stream: null, recorder: null, chunks: [], bytes: 0 };
    session = recording;
    syncControls();
    show("selecting");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 24, max: 30 } },
        audio: includeAudio,
      });
      if (session !== recording) {
        stopTracks(stream);
        return;
      }
      recording.stream = stream;
      const type = ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm"]
        .find((mime) => MediaRecorder.isTypeSupported?.(mime));
      const options = { videoBitsPerSecond: 2500000 };
      if (type) options.mimeType = type;
      const recorder = new MediaRecorder(stream, options);
      recording.recorder = recorder;
      recorder.addEventListener("dataavailable", (event) => keepChunk(recording, event.data));
      recorder.addEventListener("stop", () => finish(recording));
      recorder.addEventListener("error", () => cancel(recording, "failed"));
      const [display] = stream.getVideoTracks();
      display.addEventListener("ended", () => requestStop(recording), { once: true });
      recorder.start(1000);
      recording.timer = setTimeout(() => {
        recording.limited = true;
        requestStop(recording);
      }, maxDuration);
      show(includeAudio && stream.getAudioTracks().length === 0 ? "silent" : "recording");
      syncControls();
    } catch (error) {
      const canceled = error.name === "NotAllowedError" || error.name === "AbortError";
      cancel(recording, canceled ? "canceled" : "failed");
    }
  }

  function clearResult() {
    if (!resultUrl) return;
    video.removeAttribute("src");
    video.load();
    download.removeAttribute("href");
    download.removeAttribute("download");
    URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    preview.hidden = true;
    syncControls();
  }

  rights.addEventListener("change", syncControls);
  start.addEventListener("click", begin);
  stop.addEventListener("click", () => {
    if (session?.recorder) requestStop(session);
  });
  clear.addEventListener("click", () => {
    clearResult();
    show("cleared");
    start.focus();
  });
  window.addEventListener("pagehide", () => {
    if (session) cancel(session);
    clearResult();
    rights.checked = false;
    show(supported ? "" : "unsupported");
    syncControls();
  });
  syncControls();
  if (!supported) show("unsupported");
})();
