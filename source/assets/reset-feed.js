(() => {
  const dashboard = document.querySelector("#reset-dashboard");
  const links = Array.from(dashboard.querySelectorAll("[data-provider]"));
  function activate() {
    const selected = links.find(a => a.hash === location.hash) || links[0];
    for (const link of links) {
      const active = link === selected;
      document.getElementById(link.dataset.provider).hidden = !active;
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }
  for (const link of links) link.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.replaceState(null, "", link.hash);
    activate();
  });
  window.addEventListener("hashchange", activate);
  activate();
})();

(() => {
  const en = document.documentElement.lang === "en";
  const t = (zh, english) => en ? english : zh;
  const platforms = ["codex", "claude", "gemini"];
  const types = {
    reset:t("额度重置", "Quota reset"), credit:t("重置卡发放", "Reset credits issued"),
    policy:t("额度规则更新", "Limit policy update"), update:t("额度动态", "Quota update"),
  };
  const scopes = {
    paid:t("付费用户", "Paid accounts"), all:t("所有用户", "All users"),
    selected:t("适用套餐见公告", "See announcement for eligible plans"),
  };
  const locale = en ? "en" : "zh";
  const feed = new URL("quota-events.json", document.currentScript.src);
  const timeZone = en ? "UTC" : "Asia/Shanghai";
  const dateFormat = new Intl.DateTimeFormat(en ? "en-GB" : "zh-CN", {
    year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23", timeZone
  });
  const relative = new Intl.RelativeTimeFormat(en ? "en" : "zh-CN", {numeric:"auto"});
  function age(timestamp) {
    const minutes = Math.trunc((timestamp - Date.now()) / 60000);
    if (Math.abs(minutes) < 60) return relative.format(minutes,"minute");
    const hours = Math.trunc(minutes / 60);
    return Math.abs(hours) < 24 ? relative.format(hours,"hour") : relative.format(Math.trunc(hours / 24),"day");
  }
  for (const panel of document.querySelectorAll(".reset-provider")) {
    const feature = panel.querySelector(".reset-feature");
    feature.querySelector(".reset-age").textContent = age(Date.parse(feature.querySelector("time").dateTime));
  }
  const status = document.getElementById("reset-status");
  const refresh = document.getElementById("reset-refresh");
  const watch = document.getElementById("reset-watch");
  const seen = new Map();
  const historyLimits = new Map();
  let activeRequest = false;
  let watching = false;
  function sourceURL(value) {
    try {
      const u = new URL(value);
      const allowed = ["openai.com","help.openai.com","developers.openai.com","anthropic.com","www.anthropic.com","support.claude.com","claude.com","blog.google","antigravity.google","ai.google.dev","support.google.com"];
      const post = ["x.com","twitter.com"].includes(u.hostname) && /^\/[\w]+\/status\/\d+\/?$/.test(u.pathname);
      return u.protocol === "https:" && !u.username && !u.password && !u.port && (post || allowed.includes(u.hostname)) ? u.href : "";
    } catch { return ""; }
  }
  function normalize(event) {
    const at = Date.parse(event.time);
    const src = sourceURL(event.source);
    if (!Number.isFinite(at) || !src || !Object.hasOwn(types,event.kind)) return null;
    const details = event.details ?? {};
    return {
      at, src, type:types[event.kind], scope:details.scope?.[locale] || scopes[event.scope] || scopes.selected,
      announcement:details.announcement?.[locale] || t("本站尚未收录本条公告摘要。", "This announcement has no summary on file yet."),
      quote:details.quote || "",
      context:details.context?.[locale] || t("见官方公告。", "See the official notice."),
    };
  }
  function node(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function time(item) {
    const el = node("time",dateFormat.format(item.at));
    el.dateTime = new Date(item.at).toISOString();
    return el;
  }
  function showHistory(panel, items, platform) {
    const list = panel.querySelector("ul");
    const count = historyLimits.get(platform) || 6;
    const rows = items.slice(0,count).map(item => {
      const row = document.createElement("li");
      const link = node("a",t("公告","Source"));
      link.href = item.src;
      link.rel = "noreferrer";
      row.append(time(item), node("strong",item.context || item.type), node("span",item.scope), link);
      return row;
    });
    list.replaceChildren(...rows);
    let more = panel.querySelector(".reset-more");
    if (!more) {
      more = node("button","");
      more.className = "button compact reset-more";
      list.after(more);
    }
    more.hidden = count >= items.length;
    more.textContent = t("显示更多记录","Show more events");
    more.onclick = () => { historyLimits.set(platform,count+12); showHistory(panel,items,platform); };
  }
  function render(platform, items) {
    const panel = document.getElementById(platform);
    const top = items[0];
    const feature = panel.querySelector(".reset-feature");
    feature.querySelector("[data-reset-kind]").textContent = top.type;
    feature.querySelector(".reset-age").textContent = age(top.at);
    feature.querySelector(".reset-date").replaceChildren(time(top),document.createTextNode(" · " + top.scope));
    feature.querySelector("[data-reset-announcement]").textContent = top.announcement;
    feature.querySelector("[data-reset-context]").textContent = top.context;
    const quote = feature.querySelector("[data-reset-quote]");
    quote.textContent = top.quote;
    quote.hidden = !top.quote;
    feature.querySelector("[data-reset-source]").href = top.src;
    panel.querySelector("h2 small").textContent = items.length;
    showHistory(panel,items,platform);
    if (watching && seen.has(platform) && top.at > seen.get(platform)) {
      const message = panel.getAttribute("aria-label")+" · "+top.type;
      status.textContent = message;
      try { new Notification(message, {body:dateFormat.format(top.at),tag:"niege-quota-"+platform}); } catch {}
    }
    seen.set(platform,top.at);
  }
  async function sync() {
    if (activeRequest) return;
    activeRequest = true;
    refresh.disabled = true;
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(),10000);
    try {
      const response = await fetch(feed,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-cache",signal:abort.signal});
      if (!response.ok) throw Error();
      const payload = await response.json();
      const groups = platforms.map(key => [key, (payload.providers?.[key] ?? []).map(normalize).filter(Boolean).sort((a,b) => b.at-a.at)]);
      if (groups.some(([,items])=>!items.length) || !/^\d{4}-\d{2}-\d{2}$/.test(payload.checked_on)) throw Error();
      status.textContent = "";
      groups.forEach(([key,items])=>render(key,items));
      const checkedAt = Date.parse(payload.checked_at);
      const checked = Number.isFinite(checkedAt) ? dateFormat.format(checkedAt) : payload.checked_on;
      document.getElementById("reset-checked").textContent = t("北京时间 · 最近检查 ", "UTC · Last checked ") + checked;
    } catch {
      status.textContent = t("暂时无法获取新动态。当前显示上次收录的记录。","The live index is unavailable. Showing the last available records.");
    } finally {
      clearTimeout(timeout);
      activeRequest = false;
      refresh.disabled = false;
    }
  }
  watch.addEventListener("click",async()=>{
    if (watching) {
      watching=false;
      watch.textContent=t("开启本页提醒","Notify while open");
      status.textContent=t("本页提醒已关闭。","Alerts are off.");
      return;
    }
    try {
      if (!("Notification" in window) || await Notification.requestPermission() !== "granted") throw Error();
      watching=true;
      watch.textContent=t("关闭本页提醒","Turn alerts off");
      status.textContent=t("保持页面打开。本站发布新的收录记录时，浏览器会提醒你。","Keep this tab open to receive alerts when new events are published here.");
    } catch {
      status.textContent=t("当前浏览器未允许通知。你仍可手动刷新动态。","Notifications are unavailable in this browser. Use Refresh to check for updates.");
    }
  });
  refresh.addEventListener("click",sync);
  setInterval(()=>{if(watching || !document.hidden) sync();}, 300000);
  sync();
})();
