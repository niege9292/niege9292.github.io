(() => {
  const panel = document.getElementById("link-reader");
  if (!panel) return;
  const field = (name) => document.getElementById("link-reader-" + name);
  const input = field("url");
  const output = field("text");
  const button = field("submit");
  const messages = panel.dataset;
  const status = (message = "") => { field("status").textContent = message; };
  const maxBytes = 6 * 1024 * 1024;
  let active;

  function publicAddress(value) {
    try {
      const url = new URL(value.trim());
      const host = url.hostname.replace(/\.$/, "");
      const local = !host.includes(".") || /(?:^|\.)(?:local|localhost|lan|internal|test|invalid|onion|home\.arpa)$/i.test(host);
      if (url.protocol !== "https:" || url.username || url.password || url.port || local ||
          /^[\d.]+$/.test(host) || host.includes(":") || url.href.length > 1800) return null;
      for (const key of [...url.searchParams.keys()]) {
        const normalized = key.toLowerCase();
        if (/^(utm_|fbclid$|gclid$)/.test(normalized)) url.searchParams.delete(key);
        else if (/(?:token|signature|credential|session|authorization|password|secret|authkey|apikey|invite|ticket)|^(?:key|sig|code|access|auth|wssecret|wstime)$/i.test(normalized)) return null;
      }
      url.hash = "";
      return url;
    } catch { return null; }
  }

  async function limitedText(response) {
    if (!response.ok || !response.body || Number(response.headers.get("Content-Length")) > maxBytes) throw new Error();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let length = 0, text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      length += value.length;
      if (length > maxBytes) { await reader.cancel(); throw new Error(); }
      text += decoder.decode(value, { stream: true });
    }
  }

  function extractHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const root = template.content;
    const title = root.querySelector("title")?.textContent.trim();
    const node = root.querySelector("#js_content") || root.querySelector("article") || root.querySelector("main") || root;
    node.querySelectorAll("script, style, iframe, nav, footer, form, menu, svg, [hidden], noscript").forEach(el => el.remove());
    for (const element of node.querySelectorAll("p, div, br, h1, h2, h3, h4, li, blockquote, pre, section")) {
      element.before("\n");
      element.after("\n");
    }
    return { title, content: node.textContent.split("\n").map(line => line.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim() };
  }

  function usable(data) {
    if (typeof data?.content !== "string" || data.content.trim().length < 45) return false;
    const title = String(data.title || "").slice(0, 160);
    const preview = data.content.slice(0, 600);
    const challenge = /环境异常|访问受限|请完成安全验证|请在微信客户端打开|checking your browser|verify you are human/i;
    return !/^(?:just a moment|access denied|captcha|登录后查看)/i.test(title) &&
      !(data.content.length < 1500 && challenge.test(title + " " + preview));
  }

  async function readPage(url, signal) {
    const options = { signal, mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" };
    const direct = new AbortController();
    const directTimeout = setTimeout(() => direct.abort(), 3000);
    const stopDirect = () => direct.abort();
    signal.addEventListener("abort", stopDirect, {once: true});
    try {
      const result = await fetch(url, { ...options, signal: direct.signal });
      const type = result.headers.get("Content-Type") || "";
      if (/^text\/(?:html|plain)\b/i.test(type)) {
        const body = await limitedText(result);
        const data = type.toLowerCase().startsWith("text/html") ? extractHtml(body) : { content: body };
        if (usable(data)) return { data, route: "direct" };
      }
    } catch {} finally {
      clearTimeout(directTimeout);
      signal.removeEventListener("abort", stopDirect);
    }
    if (signal.aborted) throw new Error();
    const result = await fetch("https://r.jina.ai/" + url.href, {
      ...options, headers: { Accept: "application/json" },
    });
    const report = JSON.parse(await limitedText(result));
    if (report.code !== 200 || !usable(report.data)) throw new Error();
    return { data: report.data, route: "third" };
  }

  field("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const url = publicAddress(input.value);
    if (!url) return status(messages.invalid);
    active?.abort();
    const current = new AbortController();
    active = current;
    const timeout = setTimeout(() => current.abort(), 22000);
    button.disabled = true;
    field("result").hidden = true;
    output.value = "";
    status(messages.loading);
    try {
      const { data, route } = await readPage(url, current.signal);
      if (active !== current) return;
      const title = String(data.title || "").trim();
      const sourceLabel = document.documentElement.lang === "en" ? "Source" : "来源";
      output.value = [title, sourceLabel + " " + url.href, "", data.content.trim()].filter((line, i) => i || line).join("\n");
      field("result").hidden = false;
      status(messages[route]);
    } catch {
      if (active === current) status(messages.blocked);
    } finally {
      clearTimeout(timeout);
      if (active === current) { active = undefined; button.disabled = false; }
    }
  });

  input.addEventListener("input", () => {
    active?.abort();
    active = undefined;
    button.disabled = false;
    field("result").hidden = true;
    status();
  });
  field("example").addEventListener("click", () => {
    input.value = "https://www.w3.org/TR/png/";
    field("form").requestSubmit();
  });
  field("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(output.value); status(messages.copied); }
    catch { output.focus(); output.select(); status(messages.selected); }
  });
  field("download").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([output.value], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "webpage-for-ai.md";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });

  function copyCurrentPage() {
    const root = document.querySelector("#js_content") || document.querySelector("article") ||
      document.querySelector("main") || document.body;
    const text = root?.innerText.trim();
    if (!text) return;
    const payload = [document.title, "Source " + location.origin + location.pathname, "", text].join("\n");
    const fallback = () => {
      const box = document.createElement("textarea");
      box.value = payload;
      Object.assign(box.style, { position: "fixed", top: "1rem", left: "1rem", width: "min(55rem,90vw)", height: "55vh", zIndex: 2147483647 });
      box.setAttribute("aria-label", "Copy webpage text");
      document.body.append(box);
      box.focus();
      box.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch {}
      if (copied) { box.remove(); alert("已复制正文 / Page text copied"); }
      else box.addEventListener("keydown", event => { if (event.key === "Escape") box.remove(); });
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(payload).then(() => alert("已复制正文 / Page text copied"), fallback);
    } else fallback();
  }

  field("bookmark").href = "javascript:" + encodeURIComponent("(" + copyCurrentPage.toString() + ")()");
  field("bookmark").addEventListener("click", (event) => event.preventDefault());
})();
