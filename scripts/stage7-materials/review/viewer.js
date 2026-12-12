(() => {
  const q = (id) => document.getElementById(id);
  const data = JSON.parse(q("data").textContent);
  const compact = !!data.embedded;
  const src = (path, key) =>
    compact ? data.embedded[path + "/" + key] : "visual/" + path + "/" + key + ".png";
  document.body.classList.toggle("compact", compact);
  const state = {
    scope: "signed",
    shot: "arrival",
    profile: compact ? "landscape" : "desktop",
    layer: "color",
    layout: matchMedia("(max-width: 694px)").matches ? "wipe" : "pair",
    zoom: false,
    bounds: false,
  };
  const tabs = ["scope", "profile", "layout", "layer"];
  const sequence = () => Object.keys(data.notes[state.scope]);
  const order = () => sequence().indexOf(state.shot);
  const choose = (id, value) =>
    q(id)
      .querySelectorAll("[data-value]")
      .forEach((el) => el.setAttribute("aria-pressed", el.dataset.value === value));
  let generation = 0;
  const point = (arr) => arr.map((v) => Number(v.toFixed(3))).join(", ");
  const fmt = (v) => (v == null ? "—" : v.toFixed(1));
  function metrics(entry) {
    const rows = q("rows");
    rows.replaceChildren();
    for (const [label, a, b] of entry.metrics) {
      const row = rows.insertRow();
      for (const content of [label, fmt(a), fmt(b)]) row.insertCell().textContent = content;
    }
    const pose = q("pose");
    pose.replaceChildren();
    for (const [label, text] of [
      ["Player center · XYZ", point(entry.position) + " · " + entry.action],
      ["Signed camera eye", point(entry.eye)],
      ["Lens · distance", entry.fov + "° vertical · " + entry.distance.toFixed(3) + " units"],
      ["Camera input · yaw / pitch", point(entry.angles) + " rad"],
      ["Lighting · intensity", "Hemisphere 1.15 · directional 2.35"],
      ["Sun position", point(entry.sun)],
      ["Playback", entry.trace],
      ["Quality", entry.shadow + "² PCF · sRGB · no tone map"],
      [
        "A and B · submitted draws",
        entry.calls + " calls · " + entry.triangles.toLocaleString("en-US") + " triangles",
      ],
    ]) {
      const item = document.createElement("div"),
        head = document.createElement("strong");
      head.textContent = label;
      item.append(head, text);
      pose.append(item);
    }
  }
  function showOptions() {
    q("shot").replaceChildren(
      ...sequence().map(
        (k, i) =>
          new Option(String(i + 1).padStart(2, "0") + "   " + data.notes[state.scope][k][0], k),
      ),
    );
    q("shot").value = state.shot;
  }
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
  function frame(entry) {
    const [w, h] = state.layer === "HUD" ? entry.view : entry.buffer;
    const target = q("panes");
    target.classList.toggle("vertical", w < h);
    target.classList.toggle("wipe", state.layout === "wipe");
    target.style.setProperty("--aspect", w + " / " + h);
    target.style.setProperty("--aspect-num", w / h);
    const [x0, y0, x1, y1] = entry.hero;
    const [pw, ph] = entry.buffer;
    const factor = state.zoom ? Math.min((0.8 * ph) / (y1 - y0), (0.84 * pw) / (x1 - x0)) : 1;
    const offset = (center) => clamp(0.5 - center * factor, 1 - factor, 0) * 100 + "%";
    target.style.setProperty("--zoom", factor);
    target.style.setProperty("--left", offset((x0 + x1) / (2 * pw)));
    target.style.setProperty("--top", offset((y0 + y1) / (2 * ph)));
    q("reveal").hidden = q("grip").hidden = state.layout !== "wipe";
    const profile = {
      desktop: "Desktop",
      portrait: "Portrait simulation",
      landscape: "Landscape simulation",
    }[state.profile];
    q("size").textContent =
      profile +
      "  ·  " +
      w +
      " × " +
      h +
      (state.layer === "HUD" ? " CSS px" : " px") +
      "  ·  " +
      (entry.tick ? "Replay tick " + entry.tick : "Fixed pose") +
      (state.zoom ? "  ·  " + factor.toFixed(1) + "× crop" : "");
  }
  function chart() {
    const label = {
      desktop: "Desktop",
      portrait: "Portrait simulation",
      landscape: "Landscape simulation",
    }[state.profile];
    q("graphName").textContent = label;
    const chosen = q("which").value;
    const graph = q("plot");
    graph.replaceChildren();
    let aLead = 0,
      bLead = 0;
    for (const [id, [title]] of Object.entries(data.notes.signed)) {
      const info = data.cases[state.profile + "/signed/" + id];
      const [, a, b] =
        chosen === "soil" ? info.soil : info.metrics[chosen === "brightness" ? 0 : 1];
      const row = graph.insertRow(),
        button = document.createElement("button");
      button.textContent = title;
      button.onclick = () => inspect(id);
      row.insertCell().appendChild(button);
      for (const value of [a, b]) row.insertCell().textContent = fmt(value);
      const cell = row.insertCell();
      if (a == null || b == null) {
        cell.textContent = "—";
        continue;
      }
      if (a > b) aLead++;
      if (b > a) bLead++;
      const diff = a - b,
        track = document.createElement("div"),
        fill = document.createElement("span");
      track.className = "track";
      fill.style.width = Math.min(50, Math.abs(diff)) + "%";
      fill.className = diff > 0 ? "toon" : "matte";
      track.setAttribute(
        "aria-label",
        diff === 0 ? "Equal" : (diff > 0 ? "A" : "B") + " higher by " + fmt(Math.abs(diff)),
      );
      track.title = track.getAttribute("aria-label");
      track.append(fill);
      cell.append(track);
    }
    q("graphFoot").textContent =
      "A is higher in " +
      aLead +
      " views. B is higher in " +
      bLead +
      ". Bars extend up to 50 luma units either side of zero.";
  }
  q("which").onchange = chart;
  let lastKey;
  async function images(path, layer, overlay, title) {
    const sig = path + layer + (overlay ? "+" : "");
    if (lastKey === sig) return;
    lastKey = sig;
    const count = ++generation,
      panes = q("panes");
    const suffix = layer === "color" ? "" : "-" + layer;
    const sources = [
      ["a", "A" + suffix],
      ["b", "B" + suffix],
    ];
    if (overlay) sources.push(["ab", "bounds"], ["bb", "bounds"]);
    panes.setAttribute("aria-busy", "true");
    q("oops").hidden = true;
    try {
      await Promise.all(
        sources.map(async ([id, key]) => {
          const img = q(id);
          if (img.dataset.asset !== path + key) {
            img.dataset.asset = path + key;
            img.src = src(path, key);
          }
          await img.decode();
        }),
      );
      if (count !== generation) return;
      q("a").alt = title + " · Toon A · " + layer;
      q("b").alt = title + " · Matte B · " + layer;
      q("bb").hidden = q("ab").hidden = !overlay;
      panes.setAttribute("aria-busy", "false");
    } catch {
      if (count === generation) {
        q("oops").hidden = false;
        lastKey = null;
      }
    }
  }
  function update(save = true) {
    if (!sequence().includes(state.shot)) state.shot = sequence()[0];
    const path = state.profile + "/" + state.scope + "/" + state.shot;
    const c = data.cases[path];
    const [title, where, header, note] = data.notes[state.scope][state.shot];
    if (!c.hud && state.layer === "HUD") state.layer = "color";
    if (compact) state.layer = "color";
    q("layer").querySelector('[data-value="HUD"]').disabled = !c.hud;
    q("study").hidden = state.scope !== "fit";
    q("title").textContent = title;
    q("breadcrumb").textContent =
      where +
      "   /   " +
      String(order() + 1).padStart(2, "0") +
      " of " +
      String(sequence().length).padStart(2, "0");
    q("observe").textContent = header;
    q("note").textContent = note;
    q("zoom").setAttribute("aria-pressed", state.zoom);
    q("bounds").checked = state.bounds;
    q("key").hidden = !state.bounds;
    tabs.forEach((id) => choose(id, state[id]));
    showOptions();
    frame(c);
    metrics(c);
    chart();
    images(path, state.layer, state.bounds, title);
    if (!compact) {
      for (const key of ["A", "B"])
        q("raw" + key).href = src(path, key + (state.layer === "color" ? "" : "-" + state.layer));
      q("ids").href = src(path, "ids");
      q("grey").hidden = state.shot !== "arrival";
      if (!q("grey").hidden) q("grey").href = src(path, "control");
    }
    if (save) {
      const hash =
        "#v/" +
        path +
        "/" +
        state.layer +
        "/" +
        state.layout +
        (state.zoom ? "/detail" : "") +
        (state.bounds ? "/bounds" : "");
      try {
        history.replaceState(null, "", hash);
      } catch {
        /* Local readers may disallow address changes. */
      }
    }
  }
  function readHash() {
    const [type, profile, scope, shot, layer, layout, ...flags] = location.hash.split("/");
    if (type !== "#v") return false;
    const p = compact ? "landscape" : profile;
    if (!Object.hasOwn(data.cases, [p, scope, shot].join("/"))) return false;
    Object.assign(state, {
      profile: p,
      scope,
      shot,
      layer: ["color", "gray", "HUD"].includes(layer) ? layer : "color",
      layout: layout === "wipe" ? "wipe" : "pair",
      bounds: flags.includes("bounds"),
      zoom: flags.includes("detail"),
    });
    return true;
  }
  const navigate = (d) => {
    const all = sequence();
    state.shot = all[(order() + d + all.length) % all.length];
    update();
  };
  q("prev").onclick = () => navigate(-1);
  q("next").onclick = () => navigate(1);
  q("shot").onchange = (e) => {
    state.shot = e.target.value;
    update();
  };
  for (const id of tabs)
    q(id).onclick = (e) => {
      const el = e.target.closest("button");
      if (!el || el.disabled) return;
      state[id] = el.dataset.value;
      if (id === "scope" && !sequence().includes(state.shot)) {
        state.shot = { slide: "deck", dive: "deck", approach: "gate" }[state.shot] || "crown";
      }
      update();
    };
  q("reveal").oninput = (e) => {
    q("panes").style.setProperty("--wipe", e.target.value + "%");
  };
  q("bounds").onchange = (e) => {
    state.bounds = e.target.checked;
    update();
  };
  q("zoom").onclick = () => {
    state.zoom = !state.zoom;
    update();
  };
  function inspect(target) {
    const path = target.split("/");
    Object.assign(state, {
      scope: path.length > 1 ? "fit" : "signed",
      shot: path.at(-1),
      layer: "color",
      bounds: false,
      zoom: false,
    });
    update();
    q("workbench").scrollIntoView();
  }
  document
    .querySelectorAll("[data-go]")
    .forEach((el) => (el.onclick = () => inspect(el.dataset.go)));
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      ["SELECT", "INPUT"].includes(e.target.tagName)
    )
      return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      navigate(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  window.addEventListener("hashchange", () => {
    if (readHash()) update(false);
  });
  readHash();
  update(false);
})();
