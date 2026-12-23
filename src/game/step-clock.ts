/** Seconds in one simulation step. */
export const STEP = 1 / 60;
/** The most play one drawn frame may catch up on. The rest of a longer stall is dropped. */
const CATCH_UP = 0.05;
/**
 * How far an on-time frame may measure from a whole number of steps. Browsers round the time of
 * each frame, Chrome to 0.1 ms and Safari to whole milliseconds, and report some a little early
 * or late.
 */
const JITTER = 0.004;
/**
 * The share of the time owed that an on-time frame lets go. A screen within half a percent of
 * 60 Hz, as most are, then never builds up a whole step to repeat or skip. The game stays that
 * close to real time.
 */
const SPEED_ERROR = 0.005;

/** Turns the time between drawn frames into whole simulation steps and carries what is left over. */
export function createStepClock() {
  // Below zero when the steps run so far are ahead of real time.
  let owed = 0;
  return {
    /** Account for a frame that took `raw` seconds. */
    frame(raw: number) {
      const elapsed = Math.min(CATCH_UP, raw);
      const usual = Math.round(elapsed / STEP);
      let steps: number;
      if (usual > 0 && Math.abs(elapsed - usual * STEP) <= JITTER) {
        // Frames that take turns at no step and two look like judder. Run the usual number until
        // a whole step too many or too few has built up, then correct it in one frame.
        owed += elapsed - owed * SPEED_ERROR;
        steps = usual + Math.trunc(owed / STEP - usual);
      } else {
        owed += elapsed;
        steps = Math.max(0, Math.floor(owed / STEP));
      }
      owed -= steps * STEP;
      return { elapsed, steps, discarded: raw - elapsed };
    },
    /** Forget the time still owed, after the game was hidden, held or showing a view. */
    reset() { owed = 0; },
  };
}
