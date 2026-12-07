(() => {
  const editor = document.getElementById("seal-editor");
  if (!editor) return;

  const tr = (zh, en) => editor.dataset.lang === "en" ? en : zh;
  const field = key => editor.querySelector("#stamp-" + key);
  const templates = {
    studio: {
      name: tr("八步赶蝉工作室", "NIEGE DESIGN STUDIO"), caption: tr("原创设计", "ORIGINAL DESIGN"),
      foot: tr("作品印", "STUDIO EDITION"), ink: "#b2382a", shape: "round", motif: "star", type: "serif",
    },
    library: {
      name: tr("八步赶蝉藏书", "FROM THE LIBRARY OF NIEGE"), caption: tr("私人书房", "EX LIBRIS"),
      foot: tr("开卷有益", "READ • RETURN"), ink: "#174d55", shape: "oval", motif: "book", type: "serif",
    },
    artist: {
      name: tr("八步赶蝉", "NIEGE"), caption: tr("手作之印", "HANDCRAFTED"),
      foot: tr("个人作品", "ARTIST EDITION"), ink: "#30333b", shape: "square", motif: "leaf", type: "sans",
    },
  };
  const numericSettings = {
    mm:40, weight:5, lettering:100, markScale:100, rotation:0, wear:0, blur:0, opacity:100,
  };
  const defaults = { ...numericSettings, texture:"solid", inner:true, border:"solid" };
  const keys = Object.keys({ ...templates.studio, ...defaults });
  const fonts = {
    serif: 'Georgia, "Songti SC", "STSong", "Noto Serif CJK SC", serif',
    sans: 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
  };
  const ns = "http://www.w3.org/2000/svg";
  const nsLink = "http://www.w3.org/1999/xlink";
  const measurer = document.createElement("canvas").getContext("2d");
  let selected = "studio";
  const pristineText = { name: true, caption: true, foot: true };

  function node(tag, attrs = {}, content) {
    const element = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    if (content !== undefined) element.textContent = content;
    return element;
  }

  function typography(value, font, size, maxWidth, weight) {
    measurer.font = weight + " " + size + "px " + font;
    const width = Math.max(1, measurer.measureText(value).width);
    const scaled = Math.min(size, Math.max(12, size * maxWidth / width));
    return { "font-family": font, "font-size": scaled, "font-weight": weight,
      "text-anchor": "middle", textLength: Math.min(maxWidth, width * scaled / size),
      lengthAdjust: "spacingAndGlyphs" };
  }

  function textLine(group, value, font, y, size, maxWidth, weight) {
    if (!value) return;
    group.append(node("text", { x: 150, y, ...typography(value, font, size, maxWidth, weight) }, value));
  }

  function upperArc(group, defs, state, prefix, height) {
    if (!state.name) return;
    const oval = state.shape === "oval";
    const rx = 110, ry = oval ? 76 : 110;
    const id = prefix + "-arc";
    defs.append(node("path", { id, d: "M40 " + (height / 2) + " A" + rx + " " + ry + " 0 0 1 260 " + (height / 2) }));
    const text = node("text", typography(state.name, fonts[state.type], (oval ? 23 : 27) * state.lettering / 100, oval ? 247 : 293, 700));
    const path = node("textPath", { startOffset: "50%" }, state.name);
    path.setAttributeNS(nsLink, "xlink:href", "#" + id);
    text.append(path);
    group.append(text);
  }

  function motif(group, shape, x, y, size) {
    const paths = {
      star: "M0 -22 5.2 -6.8 21 -6.8 8.3 2.8 13 18 0 8.8 -13 18 -8.3 2.8 -21 -6.8 -5.2 -6.8Z",
      diamond: "M0 -22 21 0 0 22 -21 0Z",
      leaf: "M-15 15Q-24 -10 17 -22Q24 10 -10 15Q6 -2 11 -13Q-1 -1 -15 15Z",
      book: "M-21 -15Q-8 -17 -2 -11V14Q-10 9 -21 11ZM21 -15Q8 -17 2 -11V14Q10 9 21 11ZM-23 15Q-12 13 -2 19H2Q12 13 23 15V18Q12 17 3 22H-3Q-12 17 -23 18Z",
    };
    if (paths[shape]) group.append(node("path", { d: paths[shape], transform: "translate(" + x + " " + y + ") scale(" + size + ")" }));
  }

  function border(group, state, height, inset, width) {
    const attrs = { fill: "none", stroke: state.ink, "stroke-width": width };
    if (state.shape === "square") {
      group.append(node("rect", { ...attrs, x: inset, y: inset, width: 300 - 2 * inset, height: height - 2 * inset, rx: 5 }));
    } else {
      group.append(node("ellipse", { ...attrs, cx: 150, cy: height / 2, rx: 150 - inset, ry: height / 2 - inset }));
    }
  }

  function grainMask(defs, group, height, id, intensity) {
    const mask = node("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 300, height });
    mask.append(node("rect", { width: 300, height, fill: "white" }));
    let seed = 41;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let holes = "";
    for (let i = 0; i < Math.round(24 * intensity); i++) {
      const x = (random() * 300).toFixed(1), y = (random() * height).toFixed(1), w = (random() * (1 + intensity / 45) + .3).toFixed(1);
      holes += "M" + x + " " + y + "l" + w + " -.3v1.2l-" + w + " .3z";
    }
    mask.append(node("path", { d: holes, fill: "black" }));
    defs.append(mask);
    group.setAttribute("mask", "url(#" + id + ")");
  }

  function dimensions(state) {
    const height = state.shape === "oval" ? 225 : 300;
    return { height, mmH: state.mm * height / 300, pxW: Math.round(state.mm * 600 / 25.4),
      pxH: Math.round(state.mm * height / 300 * 600 / 25.4) };
  }

  function drawStamp(state, prefix) {
    const { height, mmH } = dimensions(state);
    const svg = node("svg", { viewBox: "0 0 300 " + height, width: state.mm + "mm", height: mmH + "mm" });
    const defs = node("defs");
    const finish = node("g", { opacity:state.opacity / 100 });
    const angle = Math.abs(state.rotation) * Math.PI / 180;
    const fit = state.shape === "round" ? 1 : 1 / (Math.cos(angle) + 300 / height * Math.sin(angle));
    const ink = node("g", {fill:state.ink,
      transform:"translate(150 " + height / 2 + ") rotate(" + state.rotation + ") scale(" + fit + ") translate(-150 -" + height / 2 + ")"});

    svg.append(defs,finish);
    finish.append(ink);
    if (state.border !== "none") {
      border(ink, state, height, 9, state.weight);
      if (state.border === "dash") ink.lastElementChild.setAttribute("stroke-dasharray","10 5");
    }
    if (state.inner) border(ink, state, height, 18, 1.35);
    const font = fonts[state.type];
    if (state.shape === "square") {
      textLine(ink, state.name, font, 86, 41 * state.lettering / 100, 235, 700);
      motif(ink, state.motif, 150, 143, 1.34 * state.markScale / 100);
      textLine(ink, state.caption, font, 211, 25, 225, 700);
      textLine(ink, state.foot, font, 246, 15, 219, 500);
    } else {
      upperArc(ink, defs, state, prefix, height);
      const center = height / 2;
      motif(ink, state.motif, 150, center - 3, (state.shape === "oval" ? 1.02 : 1.42) * state.markScale / 100);
      textLine(ink, state.caption, font, center + height * .18, 22, 185, 700);
      textLine(ink, state.foot, font, center + height * .31, 14, 132, 500);
    }
    const wear = Math.max(state.wear,state.texture === "grain" ? 48 : 0);
    if (wear) grainMask(defs, ink, height, prefix + "-grain", wear);
    if (state.blur) {
      const id = prefix + "-blur";
      const filter = node("filter", {id,x:"-10%",y:"-10%",width:"120%",height:"120%"});
      filter.append(node("feGaussianBlur",{stdDeviation:state.blur}));
      defs.append(filter);
      finish.setAttribute("filter","url(#" + id + ")");
    }
    return svg;
  }

  function controlsState() {
    const state = {};
    keys.forEach(key => { state[key] = field(key).value; });
    for (const name of Object.keys(numericSettings)) state[name] = Number(state[name]);
    state.inner = field("inner").checked;
    return state;
  }

  function readControls() {
    const state = controlsState();
    if (state.mm < 15 || state.mm > 100 || !Number.isInteger(state.mm)) return null;
    return state;
  }

  function setControls(state) {
    keys.forEach(key => {
      if (key === "inner") field(key).checked = state[key];
      else field(key).value = state[key];
    });
  }

  function render() {
    const state = readControls();
    for (const key of Object.keys(numericSettings)) {
      const value = field(key + "-value");
      if (value) value.textContent = field(key).value;
    }
    for (const key of ["png", "svg", "save"]) field(key).disabled = !state;
    for (const btn of editor.querySelectorAll("[data-stamp-template]"))
      btn.setAttribute("aria-pressed", String(btn.dataset.stampTemplate === selected));
    for (const btn of editor.querySelectorAll("[data-ink]"))
      btn.setAttribute("aria-pressed", String(btn.dataset.ink === field("ink").value));
    if (!state) {
      field("status").textContent = tr("请输入 15 至 100 的整数毫米数。", "Enter a whole width from 15 to 100 mm.");
      return;
    }
    field("status").textContent = "";
    const { mmH, pxW, pxH } = dimensions(state);
    field("dimensions").textContent = state.mm + " × " + mmH + " mm";
    field("png").title = pxW + " × " + pxH + " px";
    field("proof").replaceChildren(drawStamp(state, "stamp-proof-art"));
  }

  function applyTemplate(key) {
    const preset = { ...templates[key], ...defaults };
    for (const name of Object.keys(pristineText)) if (!pristineText[name]) preset[name] = field(name).value;
    setControls(preset);
    selected = key;
    render();
  }

  for (const btn of editor.querySelectorAll("[data-stamp-template]")) {
    const key = btn.dataset.stampTemplate;
    btn.querySelector(".stamp-swatch").append(drawStamp({ ...templates[key], ...defaults }, "swatch-" + key));
    btn.addEventListener("click", () => applyTemplate(key));
  }
  for (const btn of editor.querySelectorAll("[data-ink]")) {
    btn.style.setProperty("--stamp-ink", btn.dataset.ink);
    btn.addEventListener("click", () => { field("ink").value = btn.dataset.ink; render(); });
  }
  keys.forEach(key => field(key).addEventListener("input", () => {
    if (Object.hasOwn(pristineText, key)) pristineText[key] = false;
    if (key === "shape") selected = "";
    render();
  }));

  function download(blob, filename) {
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function exportName(state, ext) {
    const name = state.name.replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 45) || "niege";
    return name + "-stamp." + ext;
  }

  function svgBlob(svg) {
    return new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" });
  }

  field("svg").addEventListener("click", () => {
    const state = readControls();
    if (state) download(svgBlob(drawStamp(state, "art")), exportName(state, "svg"));
  });

  field("png").addEventListener("click", async () => {
    const state = readControls();
    if (!state) return;
    const svg = drawStamp(state, "art"), { pxW, pxH } = dimensions(state);
    svg.setAttribute("width", pxW);
    svg.setAttribute("height", pxH);
    const uri = URL.createObjectURL(svgBlob(svg));
    try {
      const image = new Image();
      image.src = uri;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = pxW;
      canvas.height = pxH;
      canvas.getContext("2d").drawImage(image, 0, 0, pxW, pxH);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error();
      download(blob, exportName(state, "png"));
      field("status").textContent = tr("已生成 PNG", "PNG ready") + " · " + pxW + " × " + pxH + " px";
    } catch {
      field("status").textContent = tr("PNG 生成失败，可重试或下载 SVG。", "PNG export failed. Try again or download the SVG.");
    } finally {
      URL.revokeObjectURL(uri);
    }
  });

  field("save").addEventListener("click", () => {
    const state = readControls();
    if (!state) return;
    const data = JSON.stringify({ format: "niege-stamp-v1", design: state }, null, 2);
    download(new Blob([data], { type: "application/json" }), exportName(state, "json"));
  });

  function validDesign(state) {
    if (!state || typeof state !== "object") return false;
    for (const key of ["name", "caption", "foot"]) {
      if (typeof state[key] !== "string" || state[key].length > field(key).maxLength ||
        /[\u0000-\u001f]/u.test(state[key])) return false;
    }
    for (const key of ["shape", "motif", "type", "texture", "border"]) {
      if (!Array.from(field(key).options).some(opt => opt.value === state[key])) return false;
    }
    return /^#[0-9a-f]{6}$/i.test(state.ink) && typeof state.inner === "boolean" &&
      Object.keys(numericSettings).every(key => {
        const input = field(key);
        const value = state[key];
        const steps = (value - Number(input.min)) / Number(input.step || 1);
        return Number.isFinite(value) && value >= Number(input.min) && value <= Number(input.max)
          && Math.abs(steps - Math.round(steps)) < 1e-7;
      });
  }

  field("load").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 65536) throw new Error();
      const { format, design } = JSON.parse(await file.text());
      if (format !== "niege-stamp-v1" || !design || typeof design !== "object") throw new Error();
      const restored = {...defaults, ...design};
      if (!validDesign(restored)) throw new Error();
      setControls(restored);
      selected = "";
      Object.keys(pristineText).forEach(key => { pristineText[key] = false; });
      render();
      field("status").textContent = tr("模板已载入。", "Template loaded.");
    } catch {
      field("status").textContent = tr("无法读取模板，请选择此工具保存的 JSON 文件。", "Choose a JSON template saved by this editor.");
    } finally {
      e.target.value = "";
    }
  });

  applyTemplate("studio");
})();
