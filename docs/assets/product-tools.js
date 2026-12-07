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

  quotaTracker();
})();
