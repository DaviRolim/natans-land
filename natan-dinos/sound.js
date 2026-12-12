// All music and effects are synthesized after the first gesture.
const sound = (() => {
  let ctx,
    master,
    speaker,
    nextBeat = 0,
    beat = 0,
    muted = false;
  const clips = {};
  function unlock() {
    if (muted || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }

  function stopVoice() {
    if (speaker?.buffer) speaker.stop();
    speaker = null;
  }
  async function say(id) {
    if (!ctx || muted) return;
    stopVoice();
    const source = ctx.createBufferSource();
    speaker = source;
    if (!clips[id]) {
      const bytes = Uint8Array.from(atob(voiceClips[id]), (c) => c.charCodeAt(0));
      clips[id] = ctx.decodeAudioData(bytes.buffer).catch(() => null);
    }
    const buffer = await clips[id];
    if (!buffer || speaker !== source) return;
    source.buffer = buffer;
    source.playbackRate.value = 1.05;
    source.connect(master);
    source.start();
    source.onended = () => {
      if (speaker === source) speaker = null;
    };
  }
  function tone(from, to, length, volume, delay = 0, type = "sine") {
    if (!ctx || muted) return;
    const note = ctx.createOscillator(),
      env = ctx.createGain();
    const t = ctx.currentTime + delay;
    note.type = type;
    note.frequency.setValueAtTime(from, t);
    note.frequency.exponentialRampToValueAtTime(to, t + length);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    note.connect(env).connect(master);
    note.start(t);
    note.stop(t + length);
  }
  function chime(notes, speed = 0.1) {
    notes.forEach((n, i) => {
      tone(n, n, 0.48, 0.1, i * speed);
      tone(3 * n, 3 * n, 0.15, 0.016, i * speed);
    });
  }
  function chirp(i) {
    const f = [315, 205, 470][i];
    tone(f * 0.7, f * 1.35, 0.24, 0.13, 0, "triangle");
    tone(f * 1.27, f * 0.74, 0.35, 0.12, 0.105, "triangle");
    tone(f * 2.5, f * 1.65, 0.3, 0.035, 0.12);
    if (i === 2) tone(f * 0.92, f * 1.33, 0.2, 0.09, 0.31);
  }

  // A soft, syncopated marimba with a faster dance variation.
  const tune = [
    76, 79, 0, 81, 79, 0, 76, 0, 74, 76, 79, 0, 72, 0, 0, 0, 69, 72, 0, 76, 74, 72, 0, 69, 67, 0, 71, 74,
    72, 0, 0, 0,
  ];
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function music(party) {
    if (!ctx || muted || ctx.state !== "running") return;
    const time = ctx.currentTime;
    if (nextBeat > time + 0.06) return;
    const wait = Math.max(0, nextBeat - time);
    const n = tune[beat % 32],
      vol = speaker ? 0.022 : 0.048;
    if (n) tone(hz(n), hz(n), 0.38, vol, wait, "triangle");
    if (beat % 4 === 0) {
      const f = hz([48, 48, 43, 48, 41, 41, 43, 48][(beat % 32) / 4]);
      tone(f, f, 0.68, vol, wait);
    }
    if (party && beat % 2 === 0) tone(155, 52, 0.18, 0.095, wait);
    if (party && beat % 4 === 2) tone(1370, 920, 0.055, 0.045, wait, "triangle");
    nextBeat = time + wait + (party ? 0.208 : 0.3125);
    beat++;
  }
  function toggle() {
    muted = !muted;
    if (muted) stopVoice();
    else unlock();
    if (ctx) master.gain.value = muted ? 0 : 1;
    return !muted;
  }
  return {
    unlock,
    toggle,
    music,
    say,
    stopVoice,
    chirp,
    chime,
    suspend: () => ctx?.suspend().catch(() => {}),
    jump: () => tone(270, 830, 0.29, 0.11, 0, "triangle"),
    pop: () => tone(540, 140, 0.16, 0.105),
    step: () => tone(118, 62, 0.08, 0.035),
  };
})();
