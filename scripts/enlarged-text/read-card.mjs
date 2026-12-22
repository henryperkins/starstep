/** Runs in the page before the game. `window.__card` reads the open card the way a player sees it. */
export function installReader() {
  const card = () => document.querySelector(".ending-view") ?? document.querySelector(".game-menu-card");
  const all = () => [card(), ...card().querySelectorAll("*")];
  // Only what a finger or wheel can move. Clipped content without a scrollbar is lost.
  const scrolling = () => all().filter((e) =>
    /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
  const area = (b) => Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top);
  const meet = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });

  /** The part of a box left after the screen and everything that clips it, from `within` outwards. */
  function showing(box, within) {
    let rest = meet(box, { left: 0, top: 0, right: innerWidth, bottom: innerHeight });
    for (let e = within; e && e !== document.documentElement; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.display === "contents" || (style.overflowX === "visible" && style.overflowY === "visible")) continue;
      const left = e.getBoundingClientRect().left + e.clientLeft, top = e.getBoundingClientRect().top + e.clientTop;
      rest = meet(rest, { left, top, right: left + e.clientWidth, bottom: top + e.clientHeight });
    }
    return rest;
  }

  /** Every line of text. A font's own box is taller than the letters, so keep the line height around its middle. */
  function lines() {
    const found = [], walk = document.createTreeWalker(card(), NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode());) {
      const text = node.textContent.trim().replace(/\s+/g, " "), parent = node.parentElement;
      if (!text || parent.closest(".sr-only") || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width <= 1 || r.height <= 1) continue;
        const half = Math.min(r.height, parseFloat(getComputedStyle(parent).lineHeight) || r.height) / 2, middle = (r.top + r.bottom) / 2;
        found.push({ id: found.length, text, parent, box: { left: r.left, right: r.right, top: middle - half, bottom: middle + half } });
      }
    }
    return found;
  }

  function onScreen({ parent, box }) {
    // The end of a line is a letter. A sliver above or below it is not.
    const part = showing(box, parent);
    if (part.right - part.left < box.right - box.left - 1.5 || part.bottom - part.top < 0.9 * (box.bottom - box.top)) return false;
    // A button resting on the text hides it without clipping it. A heading's tall font
    // also answers for points above its own box, where there is nothing to see.
    return [0.1, 0.5, 0.9].every((at) => {
      const x = box.left + (box.right - box.left) * at, y = (box.top + box.bottom) / 2;
      const top = document.elementsFromPoint(x, y).find((e) => {
        const r = e.getBoundingClientRect();
        return r.left <= x && x <= r.right && r.top <= y && y <= r.bottom;
      });
      return top && (top.contains(parent) || parent.contains(top));
    });
  }

  function buttons() {
    return [...card().querySelectorAll("[data-pause-action]")].map((e) => {
      const box = e.getBoundingClientRect();
      const middle = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
      return { action: e.dataset.pauseAction, box, sticky: getComputedStyle(e).position === "sticky",
        shown: middle && e.contains(middle) ? Math.round(100 * area(showing(box, e.parentElement)) / area(box)) : 0,
        width: Math.round(box.width * 10) / 10, height: Math.round(box.height * 10) / 10 };
    });
  }

  const unique = (list) => [...new Set(list)];
  window.__card = {
    /** The button a key or the controller would press now, and how much of it can be seen. */
    focused() {
      const { action, shown } = buttons().find((b) => b.action === document.activeElement?.dataset?.pauseAction) ?? {};
      return action ? { action, shown } : null;
    },

    rewind() { for (const e of all()) if (e.scrollTop) e.scrollTop = 0; },

    read() {
      const frame = showing(card().getBoundingClientRect(), card().parentElement);
      const top = document.elementFromPoint((frame.left + frame.right) / 2, (frame.top + frame.bottom) / 2);
      if (!card().contains(top)) throw new Error(`Something covers the card: ${top?.textContent.trim().slice(0, 60)}`);
      const text = lines(), controls = buttons(), focused = window.__card.focused();
      const seen = new Set(text.filter(onScreen).map((line) => line.id));
      const heading = document.getElementById(card().getAttribute("aria-labelledby"));
      const title = text.filter((line) => heading.contains(line.parent)).every((line) => seen.has(line.id));
      const spilled = text.filter(({ parent, box }) => {
        const host = parent.closest("button, [data-pending-crests]");
        if (!host || getComputedStyle(host).display === "contents") return false;
        const r = host.getBoundingClientRect();
        return Math.max(r.left - box.left, box.right - r.right) > 1 || Math.max(r.top - box.top, box.bottom - r.bottom) > 2;
      });
      const overlaps = [], open = text.filter((line) => seen.has(line.id));
      open.forEach((a, i) => open.slice(i + 1).forEach((b) => {
        const both = meet(a.box, b.box), low = Math.min(a.box.bottom - a.box.top, b.box.bottom - b.box.top);
        if (a.parent !== b.parent && both.right - both.left > 3 && both.bottom - both.top > low * 0.35) overlaps.push(`${a.text} x ${b.text}`);
      }));
      controls.forEach((a, i) => controls.slice(i + 1).forEach((b) => {
        const both = meet(a.box, b.box);
        if (a.shown && b.shown && !a.sticky && !b.sticky && both.right - both.left > 2 && both.bottom - both.top > 2) overlaps.push(`${a.action} x ${b.action}`);
      }));
      // Scroll each part from end to end. Whatever never comes into the clear is lost.
      for (const region of scrolling()) {
        const start = region.scrollTop, end = region.scrollHeight - region.clientHeight;
        for (let top = 0; seen.size < text.length; top = Math.min(end, top + 8)) {
          region.scrollTop = top;
          for (const line of lines()) if (!seen.has(line.id) && onScreen(line)) seen.add(line.id);
          if (top >= end) break;
        }
        region.scrollTop = start;
      }
      // Pip stands in the middle and holds the crest up within 18% of the screen's height to either side.
      const side = card().getBoundingClientRect(), beside = Math.max(side.left - innerWidth / 2, innerWidth / 2 - side.right);
      // Horizontal scrolling can lose artwork even if every line and button can be read.
      const horizontal = card().scrollWidth - card().clientWidth;
      return { crowded: card().dataset.crowded ?? null, title, focused, horizontal, overCrest: Math.max(0, Math.round(0.18 * innerHeight - beside)), spilled: unique(spilled.map((line) => line.text)), overlaps: unique(overlaps),
        lost: unique(text.filter((line) => !seen.has(line.id)).map((line) => line.text)),
        buttons: controls.map(({ action, shown, width, height }) => ({ action, shown, width, height })) };
    },

    /** What is on screen right now, how far it is scrolled, and where and how far a finger or wheel would move it next. */
    glance() {
      const text = lines(), [region] = scrolling(), window = region && showing(region.getBoundingClientRect(), region);
      return { text: text.map((line) => line.text), seen: text.filter(onScreen).map((line) => line.id),
        actions: buttons().map((b) => b.action), focus: document.activeElement?.dataset?.pauseAction ?? null,
        place: scrolling().map((e) => Math.round(e.scrollTop)).join(),
        // Leave about three lines in view from one step to the next.
        at: window && { x: (window.left + window.right) / 2, top: window.top + 8, bottom: window.bottom - 8,
          step: Math.max(36, window.bottom - window.top - 120) } };
    },
  };
}
