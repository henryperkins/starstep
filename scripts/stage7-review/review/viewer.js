(() => {
  const get = (id) => document.getElementById(id);
  const data = JSON.parse(get("records").textContent);
  const state = { chapter: "arrival", screen: "desktop", mode: "study", tick: 0 };
  const title = {
    0: "At rest",
    275: "Touchdown",
    305: "Camera settling",
    351: "Patrol at the edge",
    365: "Leaving the portrait view",
    449: "Beyond the portrait view",
    547: "Back in view",
  };
  const text = (id, s) => {
    get(id).textContent = s;
  };
  const fmt = (n) => n.toLocaleString("en-US");
  function mark(id, key) {
    for (const b of get(id).querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.value === String(key)));
  }
  function compare() {
    const split = state.mode === "split",
      amount = split ? get("split").value : state.mode === "study" ? 0 : 100;
    get("split").hidden = get("rule").hidden = !split;
    get("frame").style.setProperty("--cut", amount + "%");
    get("full").href = get(state.mode === "original" ? "original" : "study").src;
    text("full", split ? "Open Pip PNG" : "Open PNG");
  }
  function draw() {
    const miss = state.chapter === "miss",
      tall = state.screen === "portrait";
    const frames = data[state.chapter][state.screen];
    const current = frames.find((f) => f.tick === state.tick);
    const hud = get("hud");
    hud.disabled = miss;
    const files = current.files[!miss && hud.checked ? 1 : 0];
    get("frame").classList.toggle("tall", tall);
    get("frame").style.setProperty(
      "--aspect",
      tall ? "390 / 844" : state.screen === "desktop" ? "16 / 9" : "844 / 390",
    );
    [get("original").src, get("study").src] = files;
    get("screen").querySelector("button[value=desktop]").hidden = miss;
    for (const group of ["chapter", "mode", "screen"]) mark(group, state[group]);
    if (get("frames").dataset.kind !== state.chapter) {
      const group = get("frames");
      group.dataset.kind = state.chapter;
      group.replaceChildren(
        ...frames.map((f) => {
          const b = document.createElement("button");
          b.value = f.tick;
          b.textContent = f.tick || "Rest";
          b.setAttribute("aria-label", f.tick ? "Tick " + f.tick : "Rest fixture");
          b.onclick = () => {
            state.tick = f.tick;
            draw();
          };
          return b;
        }),
      );
    }
    mark("frames", state.tick);
    compare();
    text("distance", current.distance.toFixed(4));
    if (miss) {
      text("scene", "MR–V08   /   Tick " + state.tick);
      text(
        "caption",
        state.tick === 614
          ? "Grass catch"
          : state.tick === 613
            ? "The ring returns"
            : "Ring out of sight",
      );
      text(
        "meaning",
        state.tick === 614
          ? "Pip lands on MP00 with all eight health points and no crest. The Crouch and Jump hint returns. Check the feet and the landing ring."
          : state.tick === 613
            ? "The ring reappears one simulation step before touchdown. Pip covers more of it than the graybox does. Compare the two views at the bottom edge."
            : "During the short jump the marker contributes no visible pixels from tick 596 through 612. Both views keep the signed camera and collision.",
      );
      text("metric1", "Ring pixels · graybox / Pip");
      text("value1", current.pixels.map(fmt).join(" / "));
      text("metric2", "Grass · before / after HUD");
      text("value2", current.clear.join(" / "));
      text(
        "context",
        "Ring pixels exclude HUD rectangles. Grass counts use a 77-point grid with Pip. This is a scripted touch replay in a software browser.",
      );
    } else {
      text(
        "scene",
        (state.screen === "desktop" ? "MR–V01" : "MR–V07") +
          "   /   " +
          (state.tick ? "Tick " + state.tick : "Fixture"),
      );
      text("caption", title[state.tick]);
      text(
        "meaning",
        state.tick
          ? "Follow the first terrace, the coin trail and the patrolling critter after entering from Skykeep. The critter leaves the narrow portrait view at tick 370 and fully returns at 547."
          : "The shorter 0.58 post clears the first coin. The pom still hides part of its face. The accepted Pip, stamped gold and moss critter share the graybox camera, sky and light.",
      );
      text("metric1", "Clear first-coin rays");
      text("value1", current.coin.clearOfBoth + " / " + current.coin.hits);
      text("metric2", "First critter");
      text("value2", current.critter ? "In frame" : "Cropped or offscreen");
      text(
        "context",
        "Eye (" +
          current.eye.map((k) => k.toFixed(3)).join(", ") +
          ") · 52° vertical field of view. " +
          (state.tick ? "Empty-save replay." : "The desktop view without HUD is the D8 file."),
      );
    }
  }
  let savedHud = false;
  for (const key of ["chapter", "mode", "screen"]) {
    get(key).onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || b.value === state[key]) return;
      if (key === "chapter") {
        const miss = b.value === "miss";
        if (miss) savedHud = get("hud").checked;
        get("hud").checked = miss || savedHud;
        state.tick = miss ? 613 : 0;
        if (miss && state.screen === "desktop") state.screen = "portrait";
        else if (!miss) state.screen = "desktop";
      }
      state[key] = b.value;
      if (key === "mode") {
        mark("mode", state.mode);
        compare();
      } else draw();
    };
  }
  get("hud").onchange = draw;
  get("split").oninput = compare;
  text("d8", data.d8.filename);
  get("d8").href = "Reference/" + data.d8.filename;
  text("hash", data.d8.sha256);
  function list() {
    const filter = get("filter"),
      term = get("search").value.trim().toLowerCase();
    const selected = data.decisions.filter(
      (d) =>
        (!filter.value || d.decision === filter.value) &&
        (d.id + " " + d.note).toLowerCase().includes(term),
    );
    get("rows").replaceChildren(
      ...selected.map((d) => {
        const row = document.createElement("tr");
        const label = filter
          .querySelector('option[value="' + d.decision + '"]')
          .textContent.split(" · ")[0];
        for (const value of [d.id, label, d.note]) {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.append(cell);
        }
        return row;
      }),
    );
    text("count", selected.length + " of " + data.decisions.length);
  }
  get("search").oninput = list;
  get("filter").onchange = list;
  list();
  draw();
})();
