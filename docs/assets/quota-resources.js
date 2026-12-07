(() => {
  const en = document.documentElement.lang === "en";
  const t = (zh, english) => en ? english : zh;
  const score = (value) => Number.isFinite(value) ? value.toFixed(1) : "—";
  const upstream = "https://airesetalert.com";
  const providers = {codex:"codex", claude:"claude-code", gemini:"antigravity"};
  const dateFormat = new Intl.DateTimeFormat(en ? "en-GB" : "zh-CN", {
    dateStyle:"medium", timeStyle:"short", timeZone:en ? "UTC" : "Asia/Shanghai",
  });
  const element = (tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };

  async function request(path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(upstream + path, {
        signal:controller.signal, credentials:"omit", referrerPolicy:"no-referrer",
      });
      if (!response.ok) throw new Error();
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function bind(id, path, render) {
    const area = document.getElementById("quota-" + id);
    const status = area.querySelector("[role=status]");
    let data;
    let loading = false;
    const populate = () => {
      status.textContent = render(area,data) || "";
    };
    async function load() {
      if (loading || data) return;
      loading = true;
      status.textContent = t("正在读取公开数据…","Loading public data…");
      try {
        data = await request(path);
        populate();
      } catch {
        data = null;
        status.textContent = t("暂时无法读取。可以从下方打开来源。","Data unavailable. Use the source link below.");
      } finally {
        loading = false;
      }
    }

    area.querySelector("select").addEventListener("change", () => data ? populate() : load());
    if (!("IntersectionObserver" in window)) {
      load();
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    });
    observer.observe(area);
  }

  bind("speed","/api/speed?tool=all",(area,data) => {
    const sort = area.querySelector("select").value;
    const metrics = {
      latest:model => -(model.lastStatus === "ok" ? model.latest?.tps ?? -1 : -1),
      median:model => -(model.tps ?? -1),
      latency:model => model.lastStatus === "ok" ? model.latest?.firstWait ?? Infinity : Infinity,
    };
    const models = data.models.filter(model => typeof model.model === "string")
      .sort((a,b) => metrics[sort](a) - metrics[sort](b));
    area.querySelector("tbody").replaceChildren(...models.map(model => {
      const row = document.createElement("tr");
      const name = element("th",model.model);
      name.scope = "row";
      const current = model.lastStatus === "ok" ? model.latest : null;
      row.append(name, element("td",score(current?.tps)), element("td",score(current?.firstWait)), element("td",score(model.tps)));
      return row;
    }));
    const time = Date.parse(data.generatedAt);
    return Number.isFinite(time) ? t("数据更新 ","Data updated ") + dateFormat.format(time) + (en ? " UTC" : " 北京时间") : "";
  });

  function official(value) {
    try {
      const link = new URL(value);
      if (link.protocol !== "https:" || link.port || link.username || link.password) return null;
      if (link.hostname === "github.com" && /^\/(openai\/codex|anthropics\/claude-code)\/releases\//.test(link.pathname)) return link;
      if (["openai.com","developers.openai.com","help.openai.com","anthropic.com","www.anthropic.com","support.claude.com",
        "antigravity.google","ai.google.dev","blog.google"].includes(link.hostname)) return link;
    } catch {}
    return null;
  }

  bind("changes","/api/changelog-events?lang=" + (en ? "en" : "zh"),(area,data) => {
    const provider = providers[area.querySelector("select").value];
    const rows = data.filter(item => item.tool === provider && item.credibility === "official_confirmed")
      .map(item => ({item,link:official(item.sourceUrl)})).filter(record => record.link).slice(0,10);
    area.querySelector("ul").replaceChildren(...rows.map(({item,link}) => {
      const row = document.createElement("li");
      const date = element("time",String(item.displayDate || "").slice(0,10));
      if (/^\d{4}-\d{2}-\d{2}$/.test(date.textContent)) date.dateTime = date.textContent;
      const source = element("a",String(item.originalTitle || item.title || t("查看发布说明","View release")).slice(0,150));
      source.href = link.href;
      source.rel = "noreferrer";
      row.append(date,source);
      return row;
    }));
    return rows.length ? "" : t("暂未收录此平台的官方更新。","No official releases indexed for this provider yet.");
  });
})();
