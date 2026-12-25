function centsBetween(first, second) {
  return Math.abs(1200 * Math.log2(first / second));
}

/** Hold a pitch until several consecutive readings agree on it. */
export class PitchStabilityTracker {
  constructor({ stableFrames = 3, toleranceCents = 20, changeCents = 1 } = {}) {
    this.stableFrames = stableFrames;
    this.toleranceCents = toleranceCents;
    this.changeCents = changeCents;
    this.candidate = null;
    this.lastStable = null;
  }

  update(frequency) {
    if (!Number.isFinite(frequency) || frequency <= 0) {
      this.candidate = null;
      return {
        status: this.lastStable === null ? 'waiting' : 'held',
        frequency: this.lastStable,
        isNewStable: false,
      };
    }

    if (
      this.candidate &&
      centsBetween(frequency, this.candidate.frequency) <= this.toleranceCents
    ) {
      this.candidate.count += 1;
      this.candidate.frequency = frequency;
    } else {
      this.candidate = { frequency, count: 1 };
    }

    if (this.candidate.count < this.stableFrames) {
      return { status: 'stabilizing', frequency, isNewStable: false };
    }

    // Ignore sub-cent jitter, but refresh the held card for real pitch changes.
    const isNewStable =
      this.lastStable === null ||
      centsBetween(this.candidate.frequency, this.lastStable) >= this.changeCents;
    if (isNewStable) {
      this.lastStable = this.candidate.frequency;
    }

    return {
      status: 'stable',
      frequency: this.lastStable,
      isNewStable,
    };
  }
}
