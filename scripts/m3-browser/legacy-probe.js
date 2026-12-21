// Loaded only into the disposable D12 browser. Observe the real APIs in
// both built clients. Hold the real lock at a chosen boundary, never supply
// a campaign callback, a fake read result, or a simulated award.
(() => {
  const v1 = "starstep-save-v1", v2 = "starstep-save-v2";
  const query = new URLSearchParams(location.search);
  const initial = query.get("pause");
  const records = [];
  const record = (kind, fields = {}) => records.push({
    kind, ...fields, wall: performance.timeOrigin + performance.now(), visibility: document.visibilityState,
  });
  const raw = Storage.prototype.getItem;
  const write = Storage.prototype.setItem;
  const read = k => raw.call(localStorage, k);
  const channel = new BroadcastChannel("d18-storage-probe");
  let unblock;
  const gate = window.d12 = {
    records, read, deny: false, shorten: null, pause: initial,
    release() { unblock?.(); },
    announce(message) { channel.postMessage(message); },
    held: null,
  };
  channel.onmessage = ({ data }) => { if (data === "release") gate.release(); };
  const hold = where => new Promise(resolve => {
    gate.held = where;
    gate.pause = null;
    record("held", { where, source: read(v1), current: read(v2) });
    unblock = () => {
      record("released", { where, source: read(v1), current: read(v2) });
      gate.held = unblock = null;
      resolve();
    };
  });
  Storage.prototype.getItem = function (k) {
    const value = raw.call(this, k);
    if (this === localStorage && k?.startsWith("starstep-")) record("read", { k, value });
    return value;
  };
  Storage.prototype.setItem = function (k, value) {
    if (this !== localStorage || !k?.startsWith("starstep-")) return write.call(this, k, value);
    if (k === v2 && gate.deny) {
      record("denied", { k, value, prior: read(k) });
      throw new DOMException("Reconciliation denied", "QuotaExceededError");
    }
    const prior = read(k);
    write.call(this, k, value);
    record("write", { k, prior, value });
    if (k === v1 && gate.shorten !== null) {
      // A competing uncoordinated V1 writer replaces the new value
      // before SaveRepository can confirm its own write.
      write.call(this, k, gate.shorten);
      record("replacement", { k, value: gate.shorten });
      gate.shorten = null;
    }
  };
  window.addEventListener("storage", e => record("storage", { k: e.key, value: e.newValue, real: e.isTrusted }));
  window.addEventListener("visibilitychange", () => record("visibility"));
  const request = navigator.locks.request.bind(navigator.locks);
  navigator.locks.request = (...args) => {
    const [name, options, callback] = args;
    if (name !== v2 || typeof callback !== "function") return request(...args);
    return request(name, options, async lock => {
      record("lock", { mode: lock.mode });
      if (gate.pause === "before") await hold("before");
      const result = callback(lock);
      if (gate.pause === "after" && result?.verified) await hold("after");
      record("unlock");
      return result;
    });
  };
})();
