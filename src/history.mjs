function centsBetween(first, second) {
  return Math.abs(1200 * Math.log2(first / second));
}

/** Keep a bounded, newest-first history of meaningful pitch transitions. */
export class PitchHistory {
  constructor({ maxEntries = 8, changeCents = 10 } = {}) {
    this.maxEntries = maxEntries;
    this.changeCents = changeCents;
    this.entries = [];
  }

  add(frequency, { stable = false, timestamp = Date.now() } = {}) {
    if (!Number.isFinite(frequency) || frequency <= 0) {
      return null;
    }

    const newest = this.entries[0];
    if (newest) {
      const isSamePitch = centsBetween(frequency, newest.frequency) <= this.changeCents;
      const statusChanged = newest.stable !== stable;
      if (isSamePitch && !statusChanged) {
        return null;
      }
    }

    const entry = { frequency, stable, timestamp };
    this.entries.unshift(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.pop();
    }
    return entry;
  }

  clear() {
    this.entries = [];
  }
}
