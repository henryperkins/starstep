// A decoded model and its paintings have one owner. Loading can begin
// while a different scene is showing. Hand over on this frame if both
// are ready, or when the slower one finishes. Neither path waits on a
// timer. Dropping the owner also covers a parse which finishes too late.
export function prepareScene<Scene extends object, Paint>(
  scene: Promise<Scene>,
  paint: Promise<Paint>,
  release: (value: Scene) => void,
) {
  let held: Scene | undefined;
  let pair: [Scene, Paint] | undefined;
  let closed = false;
  let taken = false;
  function discard() {
    closed = true;
    pair = undefined;
    if (!held) return;
    const obsolete = held;
    held = undefined;
    release(obsolete);
  }
  const ready = Promise.all([
    scene.then(value => {
      if (closed) release(value);
      else held = value;
      return value;
    }),
    paint,
  ]).then(value => { if (!closed) pair = value; });
  // Either request can fail before an owner has mounted. Keep that error
  // for the visitor while immediately releasing any detached geometry.
  void ready.catch(discard);
  return {
    discard,
    take(install: (scene: Scene, art: Paint) => void, fail: (reason: unknown) => void) {
      if (taken) throw new Error("A prepared scene can only be taken once");
      taken = true;
      function send() {
        if (!pair) return;
        const result = pair;
        pair = undefined;
        held = undefined;
        // The recipient now owns the model, including on installation errors.
        try { install(...result); } catch (error) { fail(error); }
      }
      if (pair) send();
      else void ready.then(send, fail);
    },
  };
}
