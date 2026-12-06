(() => {
  const tool = document.querySelector(".product-tool");
  if (!tool) return;
  const message = tool.dataset;
  const field = (id) => document.getElementById(id);
  const form = field("product-form");
  const status = (text = "") => { field("product-status").textContent = text; };

  function saveFile(data, filename) {
    const address = URL.createObjectURL(data);
    const anchor = document.createElement("a");
    anchor.href = address;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(address), 60000);
  }

  function quotaTracker() {
    const key = "niege-quota-tracker-v1";
    const platform = field("quota-platform");
    const reset = field("quota-reset");
    const save = field("quota-save");
    const cancel = field("quota-cancel");
    const list = field("quota-list");
    let editing = null;
    let records = [];
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(saved)) records = saved.filter((item) => item &&
        typeof item.name === "string" && typeof item.id === "string" &&
        typeof item.input === "string" && Number.isFinite(item.time));
    } catch {}
    const clock = new Intl.DateTimeFormat(document.documentElement.lang, {
      dateStyle: "medium", timeStyle: "short",
    });
    let clocks = [];

    function exportCalendar(record) {
      const calendarDate = (time) => new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
      const summary = record.name.replace(/[\\;,]/g, "\\$&").replace(/[\r\n]/g, " ");
      const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Niege//AI Quota Tracker//EN",
        "BEGIN:VEVENT", `UID:${record.id}@niege9292.github.io`, `DTSTAMP:${calendarDate(Date.now())}`,
        `DTSTART:${calendarDate(record.time)}`, `SUMMARY:${summary}`, "BEGIN:VALARM", "ACTION:DISPLAY",
        "TRIGGER:PT0S", `DESCRIPTION:${summary}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
      const encoder = new TextEncoder();
      const fold = (line) => {
        let length = 0;
        let folded = "";
        for (const char of line) {
          const size = encoder.encode(char).length;
          if (length + size > 75) { folded += "\r\n "; length = 1; }
          folded += char;
          length += size;
        }
        return folded;
      };
      saveFile(new Blob([lines.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }), "quota-reset.ics");
    }

    function updateTimers() {
      for (const [timer, time] of clocks) {
        const minutes = Math.ceil((time - Date.now()) / 60000);
        timer.textContent = minutes <= 0 ? message.ready : message.remaining
          .replace("{hours}", String(Math.floor(minutes / 60))).replace("{minutes}", String(minutes % 60));
      }
    }

    function resetForm() {
      editing = null;
      form.reset();
      save.textContent = message.save;
      cancel.hidden = true;
    }

    function persist() {
      try { localStorage.setItem(key, JSON.stringify(records)); }
      catch { status(message.storageError); }
      render();
    }

    function render() {
      list.replaceChildren();
      clocks = [];
      field("quota-empty").hidden = records.length > 0;
      for (const record of [...records].sort((a, b) => a.time - b.time)) {
        const row = document.createElement("li");
        const title = document.createElement("strong");
        title.textContent = record.name;
        const date = document.createElement("time");
        date.dateTime = new Date(record.time).toISOString();
        date.textContent = clock.format(record.time);
        const timer = document.createElement("span");
        clocks.push([timer, record.time]);
        const controls = document.createElement("div");
        controls.className = "actions";
        for (const [caption, action] of [[message.edit, () => {
          editing = record.id;
          platform.value = record.name;
          reset.value = record.input;
          save.textContent = message.editSave;
          cancel.hidden = false;
          platform.focus();
        }], [message.calendar, () => exportCalendar(record)], [message.remove, () => {
          records = records.filter((item) => item.id !== record.id);
          if (editing === record.id) resetForm();
          status();
          persist();
          platform.focus();
        }]]) {
          const control = document.createElement("button");
          control.type = "button";
          control.className = "button compact";
          control.textContent = caption;
          control.setAttribute("aria-label", `${caption} ${record.name}`);
          control.addEventListener("click", action);
          controls.append(control);
        }
        row.append(title, date, timer, controls);
        list.append(row);
      }
      updateTimers();
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const time = new Date(reset.value).getTime();
      const name = platform.value.trim();
      if (!name || !Number.isFinite(time)) return status(message.invalid);
      const id = editing || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const record = { id, name, time, input: reset.value };
      records = records.filter((item) => item.id !== id).concat(record);
      status();
      resetForm();
      persist();
    });
    cancel.addEventListener("click", resetForm);
    render();
    setInterval(updateTimers, 15000);
  }

  function articleArchiver() {
    const input = field("archive-input");
    const output = field("archive-output");
    const file = field("archive-file");
    const result = field("archive-result");
    const fileLimit = 5 * 1024 * 1024;
    let prepared = null;
    function clearResult() {
      prepared = null;
      result.hidden = true;
    }
    function prepare() {
      clearResult();
      const raw = input.value.trim();
      if (!raw) return status(message.empty);
      if (raw.length > fileLimit) return status(message.size);

      // Content remains in an inert template. It is never inserted into the live page.
      const template = document.createElement("template");
      const isHtml = /<(?:!doctype|html|article|main|p|div|section|h[1-6]|br|img)\b/i.test(raw);
      let text;
      const images = new Set();
      if (isHtml) {
        template.innerHTML = raw;
        const content = template.content.querySelector("#js_content, article, main") || template.content;
        content.querySelectorAll("script, style, iframe, object, embed, template, svg, form, nav, noscript")
          .forEach((node) => node.remove());
        for (const node of content.querySelectorAll("img")) {
          const src = node.getAttribute("data-src") || node.getAttribute("src");
          if (!src) continue;
          try {
            const url = new URL(src.startsWith("//") ? "https:" + src : src);
            if (url.protocol === "https:" && !url.username && !url.password) images.add(url.href);
          } catch {}
        }
        for (const node of content.querySelectorAll("br, p, div, li, h1, h2, h3, h4, h5, h6, blockquote, pre")) {
          node.before("\n");
          node.after("\n");
        }
        text = content.textContent;
      } else {
        text = raw;
      }
      text = text.replace(/\r\n?/g, "\n").split("\n").map((line) => line.trim()).join("\n")
        .replace(/\n{3,}/g, "\n\n").trim();
      if (!text) return status(message.invalid);
      prepared = { text, images: [...images] };
      output.value = text;
      result.hidden = false;
      status();
    }
    input.addEventListener("input", clearResult);
    form.addEventListener("submit", (event) => { event.preventDefault(); prepare(); });
    file.addEventListener("change", async () => {
      const selected = file.files[0];
      file.value = "";
      if (!selected) return;
      clearResult();
      if (selected.size > fileLimit) return status(message.size);
      try { input.value = await selected.text(); prepare(); }
      catch { status(message.failed); }
    });
    field("archive-example").addEventListener("click", () => {
      input.value = document.documentElement.lang === "zh-CN"
        ? "<article><h1>一份示例笔记</h1><p>记下今天试过的做法。</p><p>下次回来复查结果。</p></article>"
        : "<article><h1>A sample note</h1><p>Write down what you tried today.</p><p>Return to check the results later.</p></article>";
      prepare();
    });
    field("archive-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(output.value); status(message.copied); }
      catch { output.focus(); output.select(); status(message.selected); }
    });
    field("archive-markdown").addEventListener("click", () => {
      if (!prepared) return;
      // Escape markup in untrusted article text so Markdown renderers cannot load embedded HTML.
      const text = prepared.text.replace(/[\\<>`!*_[\]()#~|]/g, "\\$&");
      const links = prepared.images.length
        ? "\n\n## " + message.images + "\n\n" + prepared.images.map((url) => `- <${url.replace(/[<>]/g, encodeURIComponent)}>`).join("\n")
        : "";
      saveFile(new Blob([text + links + "\n"], { type: "text/markdown;charset=utf-8" }), "article.md");
    });
    async function localImages() {
      const files = [...field("archive-images").files];
      const formats = ["image/png", "image/jpeg", "image/webp", "image/gif"];
      if (files.reduce((sum, file) => sum + file.size, 0) > 10 * 1024 * 1024 ||
          files.some((file) => !formats.includes(file.type))) throw new Error();
      return Promise.all(files.map((file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve({ name: file.name, src: reader.result }));
        reader.addEventListener("error", reject);
        reader.readAsDataURL(file);
      })));
    }
    field("archive-html").addEventListener("click", async () => {
      if (!prepared) return;
      const selected = prepared;
      let pictures;
      try { pictures = await localImages(); } catch { return status(message.imageError); }
      const doc = document.implementation.createHTMLDocument("Article archive");
      doc.documentElement.lang = document.documentElement.lang;
      const meta = doc.createElement("meta");
      meta.setAttribute("charset", "utf-8");
      doc.head.prepend(meta);
      const text = doc.createElement("pre");
      text.style.whiteSpace = "pre-wrap";
      text.textContent = selected.text;
      doc.body.append(text);
      if (selected.images.length) {
        const heading = doc.createElement("h2");
        heading.textContent = message.images;
        const links = doc.createElement("ul");
        for (const url of selected.images) {
          const item = doc.createElement("li");
          const link = doc.createElement("a");
          link.href = url;
          link.rel = "noreferrer";
          link.textContent = url;
          item.append(link);
          links.append(item);
        }
        doc.body.append(heading, links);
      }
      if (pictures.length) {
        const heading = doc.createElement("h2");
        heading.textContent = message.localImages;
        doc.body.append(heading);
        for (const picture of pictures) {
          const image = doc.createElement("img");
          image.src = picture.src;
          image.alt = picture.name;
          image.style.maxWidth = "100%";
          doc.body.append(image);
        }
      }
      status();
      saveFile(new Blob(["<!doctype html>\n" + doc.documentElement.outerHTML], { type: "text/html;charset=utf-8" }), "article.html");
    });
  }

  function videoSaver() {
    const input = field("video-url");
    const rights = field("video-rights");
    const button = field("video-save");
    const original = field("video-original");
    const maxBytes = 100 * 1024 * 1024;
    let downloading = false;
    function source() {
      try {
        const url = new URL(input.value.trim());
        const ext = url.pathname.match(/\.(mp4|webm)$/i);
        if (url.protocol === "https:" && !url.username && !url.password && ext) {
          return { url, extension: ext[1].toLowerCase() };
        }
      } catch {}
      return null;
    }
    function showOriginal() {
      const item = source();
      original.hidden = !item || !rights.checked;
      if (original.hidden) original.removeAttribute("href");
      else original.href = item.url.href;
    }
    input.addEventListener("input", showOriginal);
    rights.addEventListener("change", showOriginal);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (downloading || !rights.checked) return;
      const item = source();
      if (!item) return status(message.invalid);
      downloading = true;
      button.disabled = true;
      showOriginal();
      status(message.waiting);
      const controller = new AbortController();
      const deadline = setTimeout(() => controller.abort(), 120000);
      try {
        const response = await fetch(item.url, {
          mode: "cors", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: controller.signal,
        });
        if (!response.ok || !response.body) throw new Error();
        const type = (response.headers.get("Content-Type") || "").split(";", 1)[0].trim().toLowerCase();
        if (!["", "application/octet-stream", "video/mp4", "video/webm"].includes(type)) {
          controller.abort();
          return status(message.notVideo);
        }
        if (Number(response.headers.get("Content-Length")) > maxBytes) {
          controller.abort();
          return status(message.large);
        }
        const stream = response.body.getReader();
        const chunks = [];
        let size = 0;
        while (true) {
          const { done, value } = await stream.read();
          if (done) break;
          size += value.length;
          if (size > maxBytes) {
            controller.abort();
            return status(message.large);
          }
          chunks.push(value);
        }
        if (!size) throw new Error();
        const name = field("video-filename").value.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, "_")
          .replace(/\.(mp4|webm)$/i, "") || "video";
        saveFile(new Blob(chunks, { type: "video/" + item.extension }), name + "." + item.extension);
        status(message.saved);
      } catch {
        status(message.failed);
      } finally {
        clearTimeout(deadline);
        downloading = false;
        button.disabled = false;
      }
    });
  }

  ({ quota: quotaTracker, archive: articleArchiver, video: videoSaver })[message.kind]();
})();
