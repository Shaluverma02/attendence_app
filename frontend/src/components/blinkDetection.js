// Calibrate to the user's open eyes instead of requiring one fixed eye ratio.
export function createBlinkDetector() {
  let samples = [];
  let baseline = null;
  let closedAt = null;
  return {
    update(value, now) {
      if (!Number.isFinite(value) || value <= 0) return false;
      if (baseline === null) {
        if (value < 0.08 || value > 0.6) return false;
        samples.push(value);
        if (samples.length >= 5) baseline = [...samples].sort((a, b) => a - b)[2];
        return false;
      }
      if (closedAt !== null && now - closedAt > 5000) closedAt = null;
      if (value < baseline * 0.7) {
        closedAt ??= now;
      } else if (value >= baseline * 0.9) {
        if (closedAt !== null) return true;
        baseline = baseline * 0.95 + value * 0.05;
      }
      return false;
    },
    get calibrated() { return baseline !== null; },
    reset() { samples = []; baseline = null; closedAt = null; },
  };
}
