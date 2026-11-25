/* Music Tuner – DJ effects chain: 3-band EQ, bass boost, DJ filter sweep,
 * flanger, echo (tempo-synced) and reverb (generated impulse response). */
(() => {
  'use strict';
  const MT = window.MusicTuner;
  if (!MT || MT.modules.effects) return;
  MT.modules.effects = true;

  MT.createEffects = (ctx) => {
    const sr = ctx.sampleRate;
    const nyq = Math.min(22000, sr / 2 - 100);
    const gain = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const biquad = (type, f, q = 0.707) => {
      const n = ctx.createBiquadFilter();
      n.type = type; n.frequency.value = f; n.Q.value = q;
      return n;
    };

    const input = gain();
    const output = gain();

    // EQ + bass boost + DJ filter (series)
    const eqLow = biquad('lowshelf', 220);
    const eqMid = biquad('peaking', 1000, 0.7);
    const eqHigh = biquad('highshelf', 4500);
    const bass = biquad('lowshelf', 90);
    const hp = biquad('highpass', 10);
    const lp = biquad('lowpass', nyq);
    input.connect(eqLow); eqLow.connect(eqMid); eqMid.connect(eqHigh);
    eqHigh.connect(bass); bass.connect(hp); hp.connect(lp);

    // Flanger: short modulated delay mixed back in
    const post = gain();
    const flDelay = ctx.createDelay(0.05);
    flDelay.delayTime.value = 0.004;
    const flWet = gain(0), flFb = gain(0);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoDepth = gain(0.0028);
    lfo.connect(lfoDepth); lfoDepth.connect(flDelay.delayTime); lfo.start();
    lp.connect(post);
    lp.connect(flDelay); flDelay.connect(flWet); flWet.connect(post);
    flDelay.connect(flFb); flFb.connect(flDelay);

    const dry = gain(1);
    post.connect(dry); dry.connect(output);

    // Echo: feedback delay with a darkening filter in the loop
    const echoSend = gain(0);
    const echoDelay = ctx.createDelay(2.0);
    echoDelay.delayTime.value = 0.375;
    const echoTone = biquad('lowpass', 3200, 0.5);
    const echoFb = gain(0.45);
    post.connect(echoSend); echoSend.connect(echoDelay); echoDelay.connect(echoTone);
    echoTone.connect(echoFb); echoFb.connect(echoDelay); echoTone.connect(output);

    // Reverb
    const revSend = gain(0);
    const conv = ctx.createConvolver();
    post.connect(revSend); revSend.connect(conv); conv.connect(output);

    function makeIR(seconds) {
      const len = Math.max(1, Math.floor(seconds * sr));
      const pre = Math.floor(0.015 * sr);
      const buf = ctx.createBuffer(2, len + pre, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lpState = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.exp((-6.9 * t) / seconds); // -60 dB at `seconds`
          const damp = Math.min(0.92, 0.15 + 0.8 * (t / seconds)); // darker tail
          lpState += (Math.random() * 2 - 1 - lpState) * (1 - damp);
          d[pre + i] = lpState * env;
        }
      }
      return buf;
    }
    let irSize = 0;
    let irTimer = null;
    function setReverbSize(size) {
      if (Math.abs(size - irSize) < 0.05) return;
      clearTimeout(irTimer);
      const build = () => { irSize = size; conv.buffer = makeIR(size); };
      if (!irSize) build();
      else irTimer = setTimeout(build, 200);
    }
    setReverbSize(2.5);

    function apply(fx, bpm) {
      const now = ctx.currentTime;
      const set = (param, v, tc = 0.03) => param.setTargetAtTime(v, now, tc);
      set(eqLow.gain, fx.low);
      set(eqMid.gain, fx.mid);
      set(eqHigh.gain, fx.high);
      set(bass.gain, fx.bass);

      // DJ filter: left = low-pass sweep down, right = high-pass sweep up
      const f = MT.clamp(fx.filter, -1, 1);
      const q = 0.707 + Math.abs(f) * 3;
      set(lp.frequency, f < 0 ? 20000 * Math.pow(150 / 20000, -f) : nyq, 0.05);
      set(hp.frequency, f > 0 ? 20 * Math.pow(9000 / 20, f) : 10, 0.05);
      set(lp.Q, f < 0 ? q : 0.707);
      set(hp.Q, f > 0 ? q : 0.707);

      set(flWet.gain, fx.flanger * 0.8);
      set(flFb.gain, fx.flanger * 0.55);

      const beat = 60 / (bpm || 120);
      set(echoSend.gain, fx.echo);
      set(echoDelay.delayTime, MT.clamp(fx.echoBeats * beat, 0.03, 1.95), 0.08);
      set(echoFb.gain, MT.clamp(fx.echoFeedback, 0, 0.9));

      set(revSend.gain, fx.reverb * 1.2);
      set(dry.gain, 1 - fx.reverb * 0.35);
      setReverbSize(MT.clamp(fx.reverbSize, 0.3, 6));
    }

    return { input, output, apply };
  };
})();
