(() => {
  const dashboard = document.getElementById("usage-dashboard");
  if (!dashboard) return;
  const field = (name) => document.getElementById("usage-" + name);
  const messages = dashboard.dataset;
  const key = "niege-usage-totals-v1";
  const lang = document.documentElement.lang;
  const number = new Intl.NumberFormat(lang);
  const clock = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
  const fileLimit = 32 * 1024 * 1024;
  const importLimit = 192 * 1024 * 1024;
  let state = { sources: {}, quotas: [] };
  try {
    const prior = JSON.parse(localStorage.getItem(key) || "null");
    if (prior && prior.sources && Array.isArray(prior.quotas)) state = prior;
  } catch {}

  function day(time) {
    const date = new Date(time);
    if (!Number.isFinite(date.valueOf())) return "";
    return String(date.getFullYear()).padStart(4, "0") + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function validDay(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && day(value + "T12:00:00") === value;
  }

  function count(value) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 1e13) return 0;
    return value;
  }

  function add(output, source, date, input, completion) {
    if (!validDay(date)) return false;
    const days = output.get(source) || new Map();
    const record = days.get(date) || [0, 0];
    record[0] += count(input);
    record[1] += count(completion);
    days.set(date, record);
    output.set(source, days);
    return true;
  }

  function epoch(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value;
    return Date.parse(value);
  }

  function codexQuota(event, time, quotas) {
    const limits = event.rate_limits;
    if (!limits || !Number.isFinite(time)) return;
    for (const window of ["primary", "secondary"]) {
      const row = limits[window];
      const reset = epoch(row?.resets_at);
      const pct = Number(row?.used_percent);
      if (!Number.isFinite(reset) || reset > 1e13 || !Number.isFinite(pct) || pct < 0 || pct > 100) continue;
      const windowLabel = Number.isFinite(row.window_minutes) ? ` · ${row.window_minutes} min` : ` · ${window}`;
      const name = "Codex" + (limits.limit_id ? " · " + String(limits.limit_id).slice(0, 60) : "") + windowLabel;
      const old = quotas.get(name);
      if (!old || old.time <= time) quotas.set(name, {name, pct, reset, time});
    }
  }

  function importLog(text, output, quotas, seen, claude) {
    let previous = null;
    let session = "";
    let found = false;
    for (const line of text.split("\n")) {
      let event;
      try { event = JSON.parse(line); } catch { continue; }
      const payload = event?.payload;
      if (event?.type === "session_meta") session = String(payload?.id || "");
      const date = day(event?.timestamp);
      if (!date) continue;
      const time = epoch(event.timestamp);
      if (payload?.type === "token_count") {
        codexQuota(payload, time, quotas);
        const totals = payload.info?.total_token_usage;
        if (!totals) continue;
        const input = count(totals.input_tokens);
        const completion = count(totals.output_tokens);
        const increment = payload.info?.last_token_usage;
        const deltaInput = previous && input >= previous[0] ? input - previous[0] : count(increment?.input_tokens ?? input);
        const deltaOutput = previous && completion >= previous[1] ? completion - previous[1] : count(increment?.output_tokens ?? completion);
        previous = [input, completion];
        const id = session + "|" + event.timestamp + "|" + input + "|" + completion;
        if (seen.has(id)) continue;
        seen.add(id);
        found = add(output, "Codex", date, deltaInput, deltaOutput) || found;
      }
      const usage = event?.type === "assistant" && event.message?.usage;
      if (usage) {
        const input = count(usage.input_tokens) + count(usage.cache_creation_input_tokens) + count(usage.cache_read_input_tokens);
        const completion = count(usage.output_tokens);
        const id = event.message.id || event.uuid;
        if (id) {
          const old = claude.get(id);
          claude.set(id, [old?.[0] || date, Math.max(input, old?.[1] || 0), Math.max(completion, old?.[2] || 0)]);
          found = true;
        } else found = add(output, "Claude Code", date, input, completion) || found;
      }
    }
    return found;
  }

  function csvRows(text) {
    const rows = [];
    let row = [], value = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"' && quoted && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') quoted = !quoted;
      else if (!quoted && (char === "," || char === "\n")) {
        row.push(value.trim());
        value = "";
        if (char === "\n") { rows.push(row); row = []; }
      } else value += char;
    }
    if (row.length || value) rows.push([...row, value.trim()]);
    return rows;
  }

  function importCsv(text, output) {
    const [header = [], ...rows] = csvRows(text.replace(/^\uFEFF/, ""));
    const cols = ["date", "platform", "input_tokens", "output_tokens"].map((name) =>
      header.findIndex((col) => col.toLowerCase() === name));
    if (cols.includes(-1)) return false;
    let found = false;
    for (const row of rows) {
      const [date, source, input, completion] = cols.map((index) => row[index]);
      if (!source || !/^\d+$/.test(input || "") || !/^\d+$/.test(completion || "")) continue;
      found = add(output, source.slice(0, 70) + " (CSV)", date, Number(input), Number(completion)) || found;
    }
    return found;
  }

  function importReport(text, output) {
    const report = JSON.parse(text);
    if (!Array.isArray(report?.data)) return false;
    let found = false;
    for (const bucket of report.data) {
      if (!Array.isArray(bucket?.results)) continue;
      const date = day(epoch(bucket.start_time ?? bucket.starting_at));
      if (!date) continue;
      for (const item of bucket.results) {
        if (Number.isSafeInteger(item?.input_tokens) && Number.isSafeInteger(item?.output_tokens)) {
          found = add(output, "OpenAI API", date, item.input_tokens, item.output_tokens) || found;
        } else if (Number.isSafeInteger(item?.uncached_input_tokens) && Number.isSafeInteger(item?.output_tokens)) {
          const creation = item.cache_creation_input_tokens ?? Object.values(item.cache_creation || {}).reduce((sum, n) => sum + count(n), 0);
          const input = item.uncached_input_tokens + count(item.cache_read_input_tokens) + count(creation);
          found = add(output, "Claude API", date, input, item.output_tokens) || found;
        }
      }
    }
    return found;
  }

  function render() {
    const date = field("date").value || day(Date.now());
    const monday = new Date(date + "T12:00:00");
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    const week = day(monday);
    const month = date.slice(0, 7);
    const totals = [0, 0, 0];
    const hasData = Object.keys(state.sources).length > 0;
    const tbody = field("sources");
    tbody.replaceChildren();
    for (const [name, days] of Object.entries(state.sources).sort(([a], [b]) => a.localeCompare(b, lang))) {
      const subtotals = [0, 0];
      for (const [current, values] of Object.entries(days)) {
        if (!Array.isArray(values) || current > date) continue;
        const input = count(values[0]), completion = count(values[1]);
        const sum = input + completion;
        if (current === date) totals[0] += sum;
        if (current >= week) totals[1] += sum;
        if (current.startsWith(month)) {
          totals[2] += sum;
          subtotals[0] += input;
          subtotals[1] += completion;
        }
      }
      const row = document.createElement("tr");
      for (const [index, value] of [name, ...subtotals.map(n => number.format(n)), number.format(subtotals[0] + subtotals[1])].entries()) {
        const cell = document.createElement(index ? "td" : "th");
        if (!index) cell.scope = "row";
        cell.textContent = value;
        row.append(cell);
      }
      tbody.append(row);
    }
    ["day", "week", "month"].forEach((id, i) => { field(id).textContent = hasData ? number.format(totals[i]) : "—"; });
    field("empty").hidden = hasData;
    field("detail").hidden = !hasData;
    const quotas = field("quota-list");
    quotas.replaceChildren();
    const upcoming = state.quotas.filter((row) => row.reset > Date.now() && row.reset < 1e13);
    for (const row of upcoming) {
      const entry = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = row.name;
      const label = document.createElement("span");
      label.textContent = messages.resetLabel.replace("{percent}", number.format(row.pct)).replace("{time}", clock.format(row.reset));
      entry.append(title, label);
      quotas.append(entry);
    }
    field("quotas").hidden = !upcoming.length;
  }

  async function importFiles(event) {
    const chosen = Array.from(event.target.files);
    event.target.value = "";
    if (!chosen.length) return;
    for (const input of [field("files"), field("folder")]) input.disabled = true;
    field("status").textContent = messages.reading;
    const output = new Map(), quotas = new Map(), seen = new Set(), claude = new Map();
    let bytes = 0, skipped = 0;
    try {
      const files = chosen.filter((file) => /\.(?:jsonl|json|csv)$/i.test(file.name)).sort((a, b) => b.lastModified - a.lastModified);
      skipped += chosen.length - files.length;
      for (const file of files) {
        if (file.size > fileLimit || bytes + file.size > importLimit) { skipped++; continue; }
        bytes += file.size;
        try {
          const data = await file.text();
          const found = /\.jsonl$/i.test(file.name) ? importLog(data, output, quotas, seen, claude)
            : /\.csv$/i.test(file.name) ? importCsv(data, output) : importReport(data, output);
          if (!found) skipped++;
        } catch { skipped++; }
      }
      for (const [date, input, completion] of claude.values()) add(output, "Claude Code", date, input, completion);
      for (const [name, days] of output) {
        state.sources = { ...state.sources, [name]: Object.fromEntries(days) };
      }
      if (quotas.size || output.has("Codex")) state.quotas = [...quotas.values()];
      const size = [...output.values()].reduce((total, days) => total + days.size, 0);
      const summary = size ? messages.loaded.replace("{n}", number.format(size)) : messages.noData;
      let error = "";
      try { localStorage.setItem(key, JSON.stringify(state)); } catch { error = " " + messages.storage; }
      field("status").textContent = summary + (skipped ? " " + messages.skipped.replace("{n}", number.format(skipped)) : "") + error;
      render();
    } finally {
      for (const input of [field("files"), field("folder")]) input.disabled = false;
    }
  }

  field("date").value = day(Date.now());
  field("date").addEventListener("change", render);
  field("files").addEventListener("change", importFiles);
  field("folder").addEventListener("change", importFiles);
  render();
})();
