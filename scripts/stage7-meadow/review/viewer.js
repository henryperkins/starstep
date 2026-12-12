(() => {
  const $ = (id) => document.getElementById(id);
  const read = (id) => JSON.parse($(id).textContent);
  const book = read("records"),
    assets = read("images");
  $("images").remove();
  const labels = {
    trees: "Both trees",
    held: "Trees omitted",
    graybox: "Graybox",
    original: "Original",
    short: "Short post",
    rim: "Short + rim",
  };
  const sections = {
    hedge: [
      ["west", "West turn"],
      ["hedge", "Hedge path"],
      ["summit", "Summit edge"],
    ],
    timber: [
      ["timber", "Long jump"],
      ["miss", "Normal jump tap"],
    ],
    coins: [["coins", "Arrival"]],
  };
  const defaults = {
    hedge: ["west", 1298, "trees"],
    timber: ["timber", 585, "held"],
    coins: ["coins", 305, "rim"],
  };
  const pad = (x) => String(x).padStart(2, "0");
  const support = (i) =>
    i === -1 ? "Airborne" : i >= 17 ? "MP" + pad(i - 16) : i === 15 ? "MP00" : "M" + pad(i);
  const coords = (arr) => arr.map((x) => x.toFixed(4)).join("   ");
  const format = (x) => x.toLocaleString("en-US");
  const source = (file) => (book.inline ? assets[book.registry[file]] : file);
  const state = { section: "hedge", route: "west", index: 0, variant: "trees", profile: "desktop" };
  const current = () => book.frames[state.profile][state.route][state.index];
  const optionLabels = () => ({
    ...labels,
    held: state.section === "hedge" && state.route !== "summit" ? "Trees omitted" : "Toon A",
  });
  const lineup = () =>
    Object.keys(current().views).sort(
      (a, b) =>
        ["trees", "graybox", "original", "short", "rim", "held"].indexOf(a) -
        ["trees", "graybox", "original", "short", "rim", "held"].indexOf(b),
    );
  const chapter = () => sections[state.section].flatMap(([r]) => book.frames[state.profile][r]);
  const table = (id, rows) => {
    const list = $(id);
    list.replaceChildren();
    for (const [k, v, mono] of rows) {
      const term = document.createElement("dt"),
        detail = document.createElement("dd");
      term.textContent = k;
      detail.textContent = v;
      if (mono) detail.className = "mono";
      list.append(term, detail);
    }
  };
  function activate(route, tick, variant) {
    const section = Object.keys(sections).find((k) => sections[k].some(([r]) => r === route));
    const index = book.frames[state.profile][route].findIndex((f) => f.tick === tick);
    state.route = route;
    state.index = index;
    state.section = section;
    const available = lineup();
    state.variant = available.includes(variant)
      ? variant
      : available.includes(state.variant)
        ? state.variant
        : available.at(-1);
    render();
  }
  function step(n) {
    const list = chapter(),
      f = list[(list.indexOf(current()) + n + list.length) % list.length];
    activate(f.route, f.tick);
  }
  function choose(id, segment, attribute, fn) {
    for (const button of document.querySelectorAll(id)) {
      button.setAttribute("aria-pressed", String(button.dataset[attribute] === segment));
      if (fn) button.onclick = () => fn(button.dataset[attribute]);
    }
  }
  function options(f) {
    const field = $("moments");
    if (field.dataset.chapter !== state.section) {
      field.dataset.chapter = state.section;
      field.replaceChildren();
      for (const [route, name] of sections[state.section]) {
        const group = document.createElement("optgroup");
        group.label = name;
        for (const frame of book.frames[state.profile][route]) {
          const title = frame.tick + " · " + frame.name;
          const o = new Option(title, frame.route + "-" + frame.tick);
          group.append(o);
        }
        field.append(group);
      }
    }
    field.value = f.route + "-" + f.tick;
    const group = $("variants"),
      variants = lineup(),
      names = optionLabels();
    if (group.dataset.for !== state.route) {
      group.replaceChildren();
      group.dataset.for = state.route;
      for (const v of variants) {
        const btn = document.createElement("button");
        btn.textContent = names[v];
        btn.dataset.variant = v;
        group.append(btn);
      }
    }
    $("canWipe").hidden = variants.length === 1;
    choose("[data-variant]", state.variant, "variant", (v) => {
      state.variant = v;
      render();
    });
    choose("[data-section]", state.section, "section", (s) => activate(...defaults[s]));
    choose("[data-profile]", state.profile, "profile", (p) => {
      state.profile = p;
      render();
    });
  }

  function notes(f, v) {
    const { section, route } = state;
    const t = f.tick,
      hud = $("hud").checked;
    const g = v.grid;
    const grid = [
      support(g.index) + " visible",
      (hud ? g.visible : g.beforeHud) + " / " + g.samples + " points",
    ];
    const distance = ["Eye to target", f.distance.toFixed(2) + " units"];
    let desc,
      advice,
      jump,
      flag = "For owner review";
    let stats = [grid, ["Pip", support(f.support)], distance];
    if (route === "summit") {
      desc =
        t === 651
          ? "The tiered tree sits at the west edge of the summit. Follow its base as the camera turns. In portrait the turn starts with the tree partly out of frame."
          : t === 672
            ? "The center of the trunk sits exactly on the collision edge. The seven-sided base extends past the grass on its west side."
            : "The closer view lines up Pip’s cap and the trunk. Step back to tick 672 to see their shapes apart.";
      stats = [["Past support", "0.112 units"], ["Past visible grass", "0.040 units"], grid];
      advice =
        "Keep this tree separate from the two over open air. Review its footing before changing the artwork.";
      jump = ["See the west shelf", "west", 1298, "trees"];
    } else if (section === "hedge") {
      const roots = f.marks.roots.filter((o) => o.point.inFrame).length;
      stats = [["Bases in frame", roots + " / 2"], grid, ["Pip", support(f.support)]];
      desc =
        route === "west"
          ? "Follow the two tree bases beside the coin trail. Their centers lie 1.50 and 1.30 units west of the shelf. Even the nearest sides of the trunks end in open air."
          : t === 1570
            ? "From the sand, the opposite wall can make both trunks look rooted. Turn on Guides to see where the playable shelf actually ends."
            : t < 1333
              ? "Follow the coin trail through the hedge. The same points on the next shelf stay clear with either tree treatment."
              : t <= 1458
                ? "Follow the sand shelf toward the second crest. The route earns Behind the Hedge at tick 1463."
                : t < 1691
                  ? "Pip has both crests. The return follows the same grass shelf, with the trees on the other side of the view."
                  : "The return crosses M04 and reaches the meadow at tick 1795. Both crests survive a reload with full health.";
      advice =
        "Keep both trees out of the candidate. Removing them leaves the landing samples unchanged in all 45 paired views.";
      jump =
        t === 1570
          ? ["Inspect the summit trunk", "summit", 672, "held"]
          : ["View the return", "hedge", 1570, "trees"];
    } else if (section === "timber") {
      const count = (view) => format(hud ? view.disc.outsideHud : view.disc.pixels);
      stats = [grid, ["Marker pixels", count(v)], distance];
      if (route === "miss") {
        desc =
          t === 586
            ? "The normal jump uses forward and jump for a single tick. The long jump adds Shift and continues forward."
            : t <= 609
              ? "The ordinary jump falls short. The launch deck hides the lower grass between the decks. The disc disappears from both presentations for ticks 596–612."
              : t === 612
                ? "The camera moves under the launch deck. It was 6.65 units from its target three ticks ago. Pip’s feet are cropped and the landing marker is out of sight."
                : t === 613
                  ? "One tick before the catch, only a sliver of the disc returns. Compare the lower edge of the signed frame with the approved model."
                  : t === 614
                    ? "Pip lands on grass with full health and no crest. In portrait, the keyboard hint covers part of Pip and the disc. Toggle the HUD to inspect the catch."
                    : "Pip has stopped safely on MP00. The attempt gives no mastery credit and costs no health.";
        if (t === 613)
          stats = [
            ["Graybox marker", count(f.views.graybox) + " px"],
            ["Toon A marker", count(f.views.held) + " px"],
            distance,
          ];
        flag = "Physical check pending";
        advice =
          "Watch ticks 609–614 on a phone in both orientations. Check whether the grass catch and the returning disc are easy to read.";
        jump =
          t === 613
            ? ["Check the grass catch", "miss", 614, "held"]
            : t >= 614
              ? ["Compare the long jump", "timber", 604, "held"]
              : ["Inspect the last airborne tick", "miss", 613, "held"];
      } else {
        const words = {
          420: "Start on the grass apron beside the meadow. The timber steps climb on the right and leave grass underneath for a miss.",
          466: "Pip lines up on the first deck. Check the next tread against the grass and the touch controls.",
          508: "The second deck catches Pip. Look ahead to the launch stripe on MP03.",
          566: "Pip reaches the launch deck. The far deck is level with it, across a two-unit gap.",
          585: "The last grounded step is shared by both routes. The stripe is centered at Z 9.84. The deck ends at Z 9.90 and the far deck begins at 7.90.",
          586: "Pip takes off with forward, Shift and jump. The normal jump uses forward and jump for one tick from the same position.",
          596: "The landing disc projects onto grass under the gap. It disappears behind the launch deck for ticks 591–600 in both views. The upper target stays visible.",
          604: "Pip lands at Z 7.147. The approved model covers two more deck samples than the graybox at contact. The game awards the crest two ticks later.",
          606: "The crest card marks the reward. Hide the HUD to inspect the scene behind it. The replay uses Continue at tick 609.",
          614: "With no new movement input, Pip brakes on the upper deck. The normal tap has just reached the grass below.",
          629: "Pip stops at Z 5.055. Allowing 0.32 units for the body leaves 1.835 units of clearance to the far edge.",
        };
        desc = words[t];
        advice =
          "Keep the signed stripe and edge in place. Compare the successful landing with the shorter jump before judging how clear the gap feels.";
        jump =
          t < 596
            ? ["See the gap in flight", "timber", 596, "held"]
            : t < 604
              ? ["Check first contact", "timber", 604, "held"]
              : ["Compare the missed jump", "miss", t === 606 ? 609 : Math.min(t, 614), "held"];
      }
    } else {
      const p = v.pickup,
        second = v.nextCoin;
      const words = {
        275: "At touchdown the camera is still settling behind Pip. The original post rises into the first coin. Toggle the shorter version while keeping the flat gold.",
        285: "As the camera settles, the post and the first coin line up. Compare the lower edge with the post at its original and reduced heights.",
        295: "The first sampled overlap with the pom appears here. The shorter post clears its part of the coin.",
        305: "At rest the short post clears 115 of 486 sampled rays. Pip’s pom still covers 19. The reward ring crosses the second coin in all three views.",
        311: "Pip is running toward the first coin. The post still hides part of the flat original. The short post leaves only Pip in front of it.",
        318: "One tick before collection, Pip covers 483 of 485 sampled rays. Lowering the post cannot resolve this overlap.",
        319: "The first coin has gone. The counts now refer to the next coin. The reward ring still crosses its face.",
        324: "Follow the next coin through the reward ring. The painted edge adds contrast without moving any pickups.",
        341: "Pip closes in on the second pickup. Watch how much of the gold is still visible above the cap.",
        347: "The second coin disappears on the same tick in all three views. Look farther up the trail to compare the remaining gold coins.",
      };
      desc = words[t];
      if (p) {
        stats = [
          ["Clear of Pip and post", p.clear + " / " + p.hits],
          ["Post · Pip", p.post + " · " + (p.body + p.pom) + " rays"],
          t === 305
            ? ["Ring over coin 2", second.ring + " / " + second.hits]
            : ["Ring on clear rays", p.ring + " rays"],
        ];
      } else stats = [["Coins collected", f.coins], grid, distance];
      flag = "Two separate choices";
      advice =
        "I recommend the 0.58 post for visibility and the stamped gold for contrast. The second change adds detail to ordinary coins only.";
      jump =
        t === 305
          ? ["Check the first pickup", "coins", 318, "short"]
          : t <= 318
            ? ["See the second coin", "coins", 319, "rim"]
            : ["Compare the rest pose", "coins", 305, "rim"];
    }
    const chapterName = sections[section].find(([r]) => r === route)[1];
    $("sectionName").textContent = chapterName + "   /   Tick " + t;
    $("title").textContent = route === "west" ? "West of the hedge" : f.name;
    $("observation").textContent = desc;
    $("advice").textContent = advice;
    $("flag").textContent = flag;
    $("jump").textContent = jump[0] + "  →";
    $("jump").onclick = () => {
      activate(...jump.slice(1));
      if (matchMedia("(max-width:920px)").matches) $("profiles").scrollIntoView({ block: "start" });
    };
    table("summary", stats);
  }
  function overlay(f, v, w, h) {
    const svg = $("overlay"),
      legend = $("legend");
    svg.replaceChildren();
    legend.hidden = !$("marks").checked;
    if (legend.hidden) return;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    const point = ({ x, y }) => x.toFixed(2) + "," + y.toFixed(2);
    const scale = Math.max(0.62, w / 960);
    function shape(tag, attr, stroke = "#fff6a8", pattern = false) {
      for (const outer of [true, false]) {
        const s = document.createElementNS("http://www.w3.org/2000/svg", tag);
        const attrs = {
          ...attr,
          fill: "none",
          stroke: outer ? "#0c3433" : stroke,
          "stroke-width": outer ? 4 : 2,
          "stroke-linejoin": "round",
          "vector-effect": "non-scaling-stroke",
        };
        if (pattern) attrs["stroke-dasharray"] = "6 4";
        for (const [name, value] of Object.entries(attrs)) s.setAttribute(name, value);
        svg.append(s);
      }
    }
    const circle = (p, r, c, d) => {
      if (p?.inFrame) shape("circle", { cx: p.x, cy: p.y, r: scale * r }, c, d);
    };
    function line(pts, c, d) {
      if (
        pts.some((p) => p.inFrame) &&
        pts.every((p) => Math.abs(p.x) < w * 8 && Math.abs(p.y) < h * 8)
      )
        shape("polyline", { points: pts.map(point).join(" ") }, c, d);
    }
    const a = f.marks,
      light = "#fff7ab",
      blue = "#78ecff";
    if (a.roots) {
      for (const root of a.roots) {
        circle(root.point, 12, light);
        if (root.point.inFrame) shape("polygon", { points: root.ring.map(point).join(" ") }, light);
      }
      line(a.edge, blue, true);
      legend.textContent =
        "Gold circles mark trunk bases, including omitted positions. Blue dashes mark the west support edge where visible.";
    } else if (a.launchEdge) {
      line(a.launchEdge, blue);
      line(a.launchStripe, light, true);
      circle(a.destination, 12, blue);
      circle(a.landing, 7, light, true);
      legend.textContent =
        "Blue marks the launch edge and eventual contact. Gold dashes mark the stripe and disc center. Projections can sit behind solid objects.";
    } else {
      for (const [p, c] of [
        [v.pickup, light],
        [v.nextCoin, blue],
      ]) {
        if (!p) continue;
        const { left, right, top, bottom } = p.bounds;
        shape(
          "rect",
          { x: left - 5, y: top - 5, width: right - left + 10, height: bottom - top + 10, rx: 5 },
          c,
        );
      }
      legend.textContent = v.pickup
        ? "Gold outlines the next pickup. Blue outlines the following one when it is present. Bounds include any covered area."
        : "Both measured coins have been collected.";
    }
    if (!svg.childElementCount && state.section !== "coins")
      legend.textContent =
        "The measured points are outside this frame. Step to an adjacent pose to see them.";
  }
  function divider() {
    const split = $("position").value;
    $("stage").style.setProperty("--cut", split + "%");
    $("position").setAttribute("aria-valuetext", split + " percent left view");
  }
  function render() {
    const f = current(),
      v = f.views[state.variant],
      variants = lineup(),
      names = optionLabels();
    const field = $("hud").checked ? "hud" : "raw",
      file = v[field];
    const [w, h] = book.sizes[state.profile],
      stage = $("stage");
    const [rw, rh] = field === "hud" ? [w, h] : book.buffers[state.profile];
    options(f);
    stage.style.setProperty("--aspect", w / h);
    stage.classList.toggle("gray", $("gray").checked);
    const index = variants.indexOf(state.variant);
    const other = variants[index === 0 ? 1 : index - 1];
    const split = Boolean(other && $("wipe").checked);
    stage.classList.toggle("split", split);
    $("front").src = source(file);
    $("front").alt =
      f.name + ", " + names[state.variant] + ", " + state.profile + ", tick " + f.tick;
    for (const id of ["reveal", "line", "slider"]) $(id).hidden = !split;
    if (split) {
      $("reveal").src = source(f.views[other][field]);
      $("reveal").alt = names[other] + " at the same moment";
      $("leftLabel").textContent = names[other];
      $("rightLabel").textContent = names[state.variant];
      divider();
    }
    $("stamp").textContent = f.group.replace("ART-", "ART/") + " · " + f.route + " · " + f.tick;
    $("resolution").textContent = rw + " × " + rh;
    $("open").href = source(file);
    $("open").download = file
      .split("/")
      .pop()
      .replace(/\.png$/, book.inline ? "-view.webp" : ".png");
    $("open").textContent = (split ? "Save right" : "Save frame") + " ↓";
    $("sourceType").textContent = book.inline
      ? "WebP preview · Records identify original PNGs"
      : "Original PNGs";
    overlay(f, v, w, h);
    notes(f, v);
    const inputs =
      [...(f.input.keys ?? []), f.input.command].filter(Boolean).join(" + ") || "Released";
    const rows = [
      [
        "View",
        names[state.variant] +
          " · " +
          (field === "hud" ? "Signed HUD" : "No HUD") +
          " · " +
          w +
          " × " +
          h +
          " viewport · " +
          rw +
          " × " +
          rh +
          " image",
      ],
      ["Source PNG", file, true],
      ["SHA-256", book.registry[file], true],
    ];
    if (split) {
      const left = f.views[other][field];
      rows.push(["Left PNG", left, true], ["SHA-256", book.registry[left], true]);
    }
    rows.push(
      ["Replay", f.route + " · Tick " + f.tick + " · " + inputs],
      [
        "Pip",
        coords(f.position) +
          " · " +
          support(f.support) +
          " · " +
          f.action +
          " · " +
          f.health +
          "/8 health",
      ],
      ["Game", f.mode + " · " + f.coins + " coins · " + (f.found.join(", ") || "No saved crests")],
      ["Save", f.save ?? "Empty", true],
      ["Camera eye", coords(f.eye)],
      ["Look target", coords(f.look)],
      [
        "Camera",
        f.fov +
          "° vertical field · " +
          f.distance.toFixed(4) +
          " units · Yaw " +
          f.camYaw.toFixed(4) +
          " rad · Pitch " +
          f.pitch.toFixed(4) +
          " rad",
      ],
      ["State digest", f.state, true],
      ["Runtime", book.revision, true],
      ["Art revision", book.art, true],
      [
        "Frame download",
        book.inline
          ? "A full-size WebP viewing copy. The archive contains the original PNGs."
          : "The selected PNG as captured, without any viewer overlays.",
      ],
    );
    table("record", rows);
  }
  $("moments").onchange = (event) => {
    const [r, t] = event.target.value.split("-");
    activate(r, Number(t));
  };
  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  for (const control of ["gray", "hud", "wipe", "marks"]) $(control).onchange = render;
  $("position").oninput = divider;
  function drag(e) {
    if ($("line").hidden) return;
    const stage = $("stage"),
      bounds = stage.getBoundingClientRect();
    if (e.type === "pointerdown") stage.setPointerCapture(e.pointerId);
    if (!stage.hasPointerCapture(e.pointerId)) return;
    $("position").value = ((e.clientX - bounds.left) / bounds.width) * 100;
    divider();
  }
  $("stage").onpointerdown = drag;
  $("stage").onpointermove = drag;
  const modal = document.querySelector("dialog"),
    video = modal.querySelector("video");
  document.addEventListener("keydown", (e) => {
    if (
      modal.open ||
      e.target.matches("input,select") ||
      e.defaultPrevented ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      step(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  $("duration").textContent = "0:" + pad(Math.round(book.movieMeta.duration));
  $("watch").onclick = () => {
    modal.showModal();
    if (!video.hasAttribute("src")) {
      const uri = $("movie").textContent.trim();
      video.src = uri;
      $("saveFilm").href = uri;
    }
    video.play().catch(() => video.focus());
  };
  $("close").onclick = () => modal.close();
  modal.onclose = () => video.pause();
  const { tracked, preproduction, boards } = book.counts;
  $("credit").textContent =
    "The source index covers " +
    tracked +
    " files, including " +
    preproduction +
    " preproduction references and " +
    boards +
    " boards. This study uses the accepted Pip GLB, Moss Orchard critter, archived Meadow paint and gold face, signed geometry, chase camera and lighting. Outfit and Baloo 2 ship under the following licenses.";
  $("license").textContent = book.licenses.join("\n\n");
  render();
})();
