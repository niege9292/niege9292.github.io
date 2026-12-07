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
  const platforms = {codex:"codex", "claude-code":"claude", antigravity:"gemini"};
  const types = {
    usage_reset:t("额度重置", "Quota reset"), reset_card:t("重置卡发放", "Reset credits issued"),
    credit_grant:t("额度补偿", "Credits granted"), policy:t("额度规则更新", "Limit policy update")
  };
  const timeZone = en ? "UTC" : "Asia/Shanghai";
  const dateFormat = new Intl.DateTimeFormat(en ? "en-GB" : "zh-CN", {
    year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23", timeZone
  });
  const relative = new Intl.RelativeTimeFormat(en ? "en" : "zh-CN", {numeric:"auto"});
  const seedNotes = new Map();
  function age(timestamp) {
    const minutes = Math.trunc((timestamp - Date.now()) / 60000);
    if (Math.abs(minutes) < 60) return relative.format(minutes,"minute");
    const hours = Math.trunc(minutes / 60);
    return Math.abs(hours) < 24 ? relative.format(hours,"hour") : relative.format(Math.trunc(hours / 24),"day");
  }
  for (const panel of document.querySelectorAll(".reset-provider")) {
    const feature = panel.querySelector(".reset-feature");
    const note = feature.querySelector(".reset-note");
    if (note) seedNotes.set(feature.querySelector("a").href,note.textContent);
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
      const allowed = ["openai.com","help.openai.com","developers.openai.com","anthropic.com","www.anthropic.com","support.claude.com","claude.com","blog.google","antigravity.google"];
      const post = ["x.com","twitter.com"].includes(u.hostname) && /^\/[\w]+\/status\/\d+\/?$/.test(u.pathname);
      return u.protocol === "https:" && !u.username && !u.password && !u.port && (post || allowed.includes(u.hostname)) ? u.href : "";
    } catch { return ""; }
  }
  function normalize(e) {
    if (!Object.hasOwn(platforms,e.tool) || !Object.hasOwn(types,e.type) || e.stage !== "completed" || !/^[\w-]{1,160}$/.test(e.id)) return null;
    const at = Date.parse(e.completedAt || e.announcedAt);
    const posts = Array.isArray(e.posts) ? [...e.posts].reverse() : [];
    const src = [...posts, ...(Array.isArray(e.sources) ? e.sources : [])].map(s => sourceURL(s?.url)).find(Boolean);
    if (!Number.isFinite(at) || !src) return null;
    const words = en ? (e.i18n?.en || {}) : e;
    return {id:e.id, platform:platforms[e.tool], at, src, type:types[e.type],
      summary:String(words.summary || "").slice(0,160),
      started:Date.parse(e.announcedAt),
      context:String(words.occasion || "").slice(0,100), scope:String(words.scope || t("详见公告","See announcement")).slice(0,160),
      detail:"https://airesetalert.com/reset/" + e.id + "/"};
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
    feature.querySelector("h2").firstChild.textContent = top.type + " ";
    const date = feature.querySelector(".reset-date");
    feature.querySelector(".reset-age").textContent = age(top.at);
    date.replaceChildren(time(top),document.createTextNode(" · "+top.scope));
    let note = feature.querySelector(".reset-note");
    if (!note) { note = node("p",""); note.className="reset-note"; date.after(note); }
    note.textContent = seedNotes.get(top.src) || top.context;
    note.hidden = !note.textContent;
    const links = feature.querySelectorAll("a");
    links[0].href = top.src;
    links[1].href = top.detail;
    const detail = feature.querySelector(".reset-detail-copy");
    const description = top.summary || seedNotes.get(top.src) || top.context;
    if (description) detail.textContent = description;
    const milestones = feature.querySelector(".reset-milestones");
    milestones.replaceChildren();
    const parts = [[top.at, t("记录时间","Recorded at")]];
    if (Number.isFinite(top.started) && top.started < top.at) parts.unshift([top.started,t("首次公布","First announced")]);
    for (const [at, label] of parts) {
      const li = node("li",label + " · ");
      li.append(time({at}));
      milestones.append(li);
    }
    milestones.hidden = false;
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
      const response = await fetch("https://airesetalert.com/api/events",{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-cache",signal:abort.signal});
      if (!response.ok) throw Error();
      const payload = await response.json();
      const events = payload.events.map(normalize).filter(Boolean).sort((a,b)=>b.at-a.at);
      const groups = Object.values(platforms).map(p => [p,events.filter(e=>e.platform===p)]);
      if (groups.some(([,items])=>!items.length)) throw Error();
      status.textContent = "";
      groups.forEach(([p,items])=>render(p,items));
      document.getElementById("reset-checked").textContent = t("北京时间 · 最近同步 ","UTC · Last synced ") + dateFormat.format(new Date());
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
      status.textContent=t("保持页面打开。发现新的平台动态时，浏览器会提醒你。","Keep this tab open to receive alerts for new platform events.");
    } catch {
      status.textContent=t("当前浏览器未允许通知。你仍可手动刷新动态。","Notifications are unavailable in this browser. Use Refresh to check for updates.");
    }
  });
  refresh.addEventListener("click",sync);
  setInterval(()=>{if(watching || !document.hidden) sync();}, 300000);
  sync();
})();
