export function createAudio() { // found-chime pitch climbs with the streak
  let ctx = null;
  let muted = false;
  let masterGain = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.22;
        masterGain.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function unlock() {
    ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function setMuted(m) {
    muted = !!m;
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : 0.22, ctx.currentTime);
    }
  }

  function playTone(freq, type, start, duration, gainVal = 0.1, freqEnd = null) {
    if (muted) return;
    ensureCtx();
    if (!ctx || !masterGain) return;

    try {
      const now = ctx.currentTime + start;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + duration);
    } catch (e) {
      // ignore audio errors
    }
  }

  function found(streak) {
    const baseFreq = 440;
    const step = Math.min(streak, 8) * 45;
    const notes = [baseFreq + step, baseFreq + step + 120, baseFreq + step + 240];
    notes.forEach((f, i) => {
      playTone(f, 'sine', i * 0.06, 0.22, 0.12);
    });
  }

  function wrong() {
    if (muted) return;
    ensureCtx();
    if (!ctx || !masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.setValueAtTime(85, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch(e) {}
  }

  function hint() {
    const freqs = [880, 1108, 1320, 1760];
    freqs.forEach((f, i) => {
      playTone(f, 'triangle', i * 0.05, 0.25, 0.08);
    });
  }

  function complete() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      playTone(f, 'sine', i * 0.12, 0.6, 0.15);
    });
  }

  function failed() {
    const freqs = [350, 310, 270, 220];
    freqs.forEach((f, i) => {
      playTone(f, 'sawtooth', i * 0.15, 0.3, 0.12);
    });
  }

  function tick() {
    playTone(600, 'sine', 0, 0.03, 0.04, 300);
  }

  function click() {
    playTone(400, 'sine', 0, 0.04, 0.05, 200);
  }

  return {unlock,found,wrong,hint,complete,failed,tick,click,setMuted,muted};
}
