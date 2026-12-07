(() => {
  "use strict";
  const app = document.getElementById("compress-app");
  if (!app) return;
  const words = JSON.parse(app.dataset.labels);
  const get = name => app.querySelector("#cmp-" + name);
  const sampleURL = new URL("media/mini/bamboo-cicada-screen.jpg", document.currentScript.src);
  const accepted = ["image/png", "image/jpeg", "image/webp", "image/gif"];
  const extensions = { "image/jpeg": "jpg", "image/webp": "webp", "image/png": "png" };
  const number = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
  let source = null;
  let outputURL = null;
  let revision = 0;
  let selection = 0;
  let timer;

  function byteSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return number.format(bytes / 1024) + " KB";
    return number.format(bytes / 1048576) + " MB";
  }

  function metadata(bytes, width, height) {
    return byteSize(bytes) + " · " + width + " × " + height;
  }

  function status(message, error = false) {
    get("status").textContent = message;
    get("status").toggleAttribute("data-error", error);
  }

  function clearOutput() {
    const download = get("download");
    download.removeAttribute("href");
    download.removeAttribute("download");
    download.setAttribute("aria-disabled", "true");
    get("after").hidden = true;
    get("after").removeAttribute("src");
    get("after-meta").textContent = "—";
    get("saving").textContent = "";
    if (outputURL) URL.revokeObjectURL(outputURL);
    outputURL = null;
  }

  function clearSource() {
    revision++;
    clearTimeout(timer);
    clearOutput();
    get("before").hidden = true;
    get("before").removeAttribute("src");
    get("before-meta").textContent = "—";
    get("clear").hidden = true;
    get("file").value = "";
    if (source) {
      URL.revokeObjectURL(source.url);
      source.bitmap?.close();
      source = null;
    }
    status("");
  }

  function readImage(url) {
    const image = new Image();
    return new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(words.badImage));
      image.src = url;
    });
  }

  function fileType(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (accepted.includes(file.type)) return file.type;
    if (!file.type && ["png", "jpg", "jpeg", "webp", "gif"].includes(extension)) {
      return "image/" + (extension === "jpg" ? "jpeg" : extension);
    }
    return "";
  }

  async function loadFile(file, token = ++selection) {
    clearSource();
    let url;
    try {
      const type = fileType(file);
      if (!type) throw new Error(words.badType);
      if (file.size > 50 * 1048576) throw new Error(words.large);
      status(words.working);
      url = URL.createObjectURL(file);
      const image = await readImage(url);
      if (token !== selection) return;
      if (image.naturalWidth * image.naturalHeight > 40e6) throw new Error(words.pixels);
      let bitmap = null;
      if (typeof createImageBitmap === "function") {
        try { bitmap = await createImageBitmap(file); } catch { /* Fall back to the decoded image. */ }
      }
      if (token !== selection) { bitmap?.close(); return; }
      const width = bitmap ? bitmap.width : image.naturalWidth;
      const height = bitmap ? bitmap.height : image.naturalHeight;
      source = { file, type, image, bitmap, url, width, height };
      get("before").src = url;
      url = null;
      get("before").hidden = false;
      get("before-meta").textContent = metadata(file.size, width, height);
      get("clear").hidden = false;
      schedule(0);
    } catch (error) {
      if (token === selection) status(error.message || words.badImage, true);
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  function boundedInteger(field, max, message) {
    const value = field.valueAsNumber;
    if (!Number.isInteger(value) || value < 1 || value > max) throw new Error(message);
    return value;
  }

  function dimensions(input) {
    const preset = get("preset").value;
    let scale = 1;
    if (preset === "custom") {
      const maxWidth = boundedInteger(get("width"), 12000, words.badSize);
      const maxHeight = boundedInteger(get("height"), 12000, words.badSize);
      scale = Math.min(1, maxWidth / input.width, maxHeight / input.height);
    } else if (preset !== "keep") {
      scale = Math.min(1, Number(preset) / Math.max(input.width, input.height));
    }
    return [Math.max(1, Math.round(input.width * scale)), Math.max(1, Math.round(input.height * scale))];
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (!blob) reject(new Error(words.badImage));
        else resolve(blob);
      }, type, quality);
    });
  }

  // Try the highest requested quality before spending time on a bounded search.
  async function encodeAtSize(canvas, type, quality, limit, check) {
    const encode = async q => {
      check();
      const blob = await canvasBlob(canvas, type, q);
      check();
      if (blob.type !== type) throw new Error(words.unsupported);
      return blob;
    };
    const bestQuality = await encode(quality);
    if (!limit || bestQuality.size <= limit || type === "image/png") return bestQuality;
    let low = Math.min(.24, quality);
    let high = quality;
    let smallest = await encode(low);
    if (smallest.size > limit || high === low) return smallest;
    for (let i = 0; i < 6; i++) {
      const mid = (low + high) / 2;
      const blob = await encode(mid);
      if (blob.size > limit) high = mid;
      else { low = mid; smallest = blob; }
    }
    return smallest;
  }

  async function render(id) {
    const input = source;
    if (!input || id !== revision) return;
    const check = () => {
      if (id !== revision) throw new Error("Canceled");
    };
    const canvas = document.createElement("canvas");
    try {
      let [width, height] = dimensions(input);
      const target = get("target");
      const limit = target.value || target.validity.badInput ? boundedInteger(target, 51200, words.badTarget) * 1024 : 0;
      const format = get("format").value;
      const quality = Number(get("quality").value) / 100;
      let type = format === "auto" ? "image/webp" : format;
      let blob;
      while (true) {
        check();
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error(words.badImage);
        if (type === "image/jpeg") {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(input.bitmap || input.image, 0, 0, width, height);
        try {
          blob = await encodeAtSize(canvas, type, quality, limit, check);
        } catch (error) {
          if (error.message === words.unsupported && format === "auto" && type === "image/webp") {
            type = input.type === "image/jpeg" ? "image/jpeg" : "image/png";
            continue;
          }
          throw error;
        }
        if (!limit || blob.size <= limit || Math.max(width, height) <= 1) break;
        const fraction = Math.min(.88, .94 * Math.sqrt(limit / blob.size));
        const nextScale = Math.max(1, Math.floor(Math.max(width, height) * fraction)) / Math.max(input.width, input.height);
        width = Math.max(1, Math.round(input.width * nextScale));
        height = Math.max(1, Math.round(input.height * nextScale));
      }
      check();
      let keptOriginal = false;
      if (format === "auto" && input.type === "image/jpeg" && width === input.width &&
          height === input.height && blob.size >= input.file.size && (!limit || input.file.size <= limit)) {
        blob = input.file;
        type = input.type;
        keptOriginal = true;
      }
      if (limit && blob.size > limit) throw new Error(words.failTarget);
      outputURL = URL.createObjectURL(blob);
      get("after").src = outputURL;
      get("after").hidden = false;
      get("after-meta").textContent = metadata(blob.size, width, height) + " · " + extensions[type].toUpperCase();
      const percent = 100 * Math.abs(1 - blob.size / input.file.size);
      const change = blob.size === input.file.size ? words.same : (blob.size < input.file.size ? words.saved : words.larger);
      get("saving").textContent = keptOriginal ? words.asSource : change.replace("{n}", number.format(percent));
      const link = get("download");
      link.href = outputURL;
      link.download = (input.file.name.replace(/\.[^.]*$/, "") || "image") + "-optimized." + extensions[type];
      link.removeAttribute("aria-disabled");
      status(input.file.name + " · " + words.ready);
    } catch (error) {
      if (id === revision) status(Object.values(words).includes(error.message) ? error.message : words.badImage, true);
    } finally {
      canvas.width = canvas.height = 1;
    }
  }

  function schedule(ms = 180) {
    const id = ++revision;
    clearTimeout(timer);
    clearOutput();
    get("bounds").hidden = get("preset").value !== "custom";
    get("quality-field").hidden = get("format").value === "image/png";
    get("quality-value").textContent = get("quality").value + "%";
    if (!source) return;
    status(words.working);
    timer = setTimeout(() => render(id), ms);
  }

  function chooseFiles(files) {
    if (!files.length) return;
    if (files.length === 1) loadFile(files[0]);
    else status(words.single, true);
  }
  get("choose").addEventListener("click", () => get("file").click());
  get("file").addEventListener("change", event => chooseFiles([...event.target.files]));
  get("clear").addEventListener("click", () => { selection++; clearSource(); get("choose").focus(); });
  app.querySelector(".compress-controls").addEventListener("input", () => schedule());
  get("sample").addEventListener("click", async () => {
    const token = ++selection;
    clearSource();
    status(words.working);
    try {
      const response = await fetch(sampleURL);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (token === selection) await loadFile(new File([blob], words.sampleName, {type: "image/jpeg"}), token);
    } catch {
      if (token === selection) status(words.offline, true);
    }
  });
  const drop = get("drop");
  drop.addEventListener("dragover", event => {
    event.preventDefault();
    drop.toggleAttribute("data-drag", true);
  });
  drop.addEventListener("dragleave", event => {
    if (!drop.contains(event.relatedTarget)) drop.removeAttribute("data-drag");
  });
  drop.addEventListener("drop", event => {
    event.preventDefault();
    drop.removeAttribute("data-drag");
    chooseFiles([...event.dataTransfer.files]);
  });
  document.addEventListener("paste", event => {
    const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith("image/"));
    if (files.length) { event.preventDefault(); chooseFiles(files); }
  });
})();
