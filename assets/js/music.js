/* ─────────────────────────────────────────────────────────────────────
   Нежная музыкальная шкатулка — звучит прямо в браузере, без mp3.
   Оригинальная колыбельная-вальс, синтезированная через Web Audio API.
   ───────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const BPM = 76;
  const BEAT = 60 / BPM;
  const BARS = 12;
  const LOOP_BEATS = BARS * 3;

  // Аккорды для арпеджио (MIDI-ноты)
  const CHORDS = {
    C:  [60, 64, 67, 72],
    Am: [57, 60, 64, 69],
    F:  [53, 57, 60, 65],
    G:  [55, 59, 62, 67],
    Em: [52, 55, 59, 64]
  };

  const PROGRESSION = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'F', 'G', 'C'];

  // Мелодия: [номер такта (с 0), доля в такте (0–2), MIDI-нота, длительность (сек), громкость]
  const MELODY = [
    [0, 0, 76, 2.8, .072], [0, 1, 79, 2.8, .072], [0, 2, 84, 3.0, .078],
    [1, 0, 83, 2.8, .072], [1, 1, 81, 2.8, .072], [1, 2, 76, 3.0, .070],
    [2, 0, 81, 2.8, .072], [2, 1, 79, 2.8, .072], [2, 2, 77, 3.0, .074],
    [3, 0, 79, 2.8, .074], [3, 1, 83, 2.8, .074], [3, 2, 86, 3.0, .076],
    [4, 0, 84, 3.0, .080], [4, 1, 79, 2.8, .072], [4, 2, 76, 3.0, .072],
    [5, 0, 79, 2.8, .072], [5, 1, 83, 2.8, .074], [5, 2, 88, 3.0, .070],
    [6, 0, 84, 3.0, .078], [6, 1, 81, 2.8, .072], [6, 2, 77, 3.0, .074],
    [7, 0, 79, 2.8, .072], [7, 1, 81, 2.8, .072], [7, 2, 83, 3.0, .076],
    [8, 0, 84, 3.0, .078], [8, 1, 88, 3.0, .070], [8, 2, 81, 3.0, .074],
    [9, 0, 77, 2.8, .074], [9, 1, 81, 2.8, .074], [9, 2, 84, 3.0, .078],
    [10, 0, 83, 2.8, .074], [10, 1, 81, 2.4, .070], [10, 1.5, 79, 2.4, .068], [10, 2, 74, 2.8, .070],
    [11, 0, 84, 3.2, .082], [11, 1, 79, 2.8, .070], [11, 2, 76, 3.2, .070]
  ];

  // Собираем последовательность событий: бас + арпеджио + мелодия
  const sequence = [];
  PROGRESSION.forEach(function (name, bar) {
    const chord = CHORDS[name];
    const base = bar * 3;

    // мягкий бас
    sequence.push({ beat: base, midi: chord[0], dur: 3.6, gain: .05, kind: 'bass' });

    // арпеджио-перебор: шесть восьмых в такте
    const pattern = [0, 1, 2, 3, 2, 1];
    for (let i = 0; i < 6; i++) {
      sequence.push({
        beat: base + i * 0.5,
        midi: chord[pattern[i]] + (i === 3 ? 12 : 0),
        dur: 1.5,
        gain: i === 0 ? .034 : .026,
        kind: 'arp'
      });
    }
  });
  MELODY.forEach(function (m) {
    sequence.push({
      beat: m[0] * 3 + m[1],
      midi: m[2],
      dur: m[3],
      gain: m[4],
      kind: 'melody'
    });
  });
  sequence.sort(function (a, b) { return a.beat - b.beat; });

  let ctx = null;
  let master = null;
  let fx = null;
  let delay = null;
  let timer = null;
  let playing = false;
  let noteIndex = 0;
  let nextNoteTime = 0;
  const listeners = [];

  function emit() {
    listeners.forEach(function (fn) {
      try { fn(playing); } catch (e) { /* noop */ }
    });
  }

  function midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    master = ctx.createGain();
    master.gain.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.3;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    // эхо-«зал» для музыкальной шкатулки
    delay = ctx.createDelay(1);
    delay.delayTime.value = 0.34;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2300;
    const wet = ctx.createGain();
    wet.gain.value = 0.24;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(wet);
    wet.connect(master);

    // отдельная шина для коротких «колокольчиков» интерфейса
    fx = ctx.createGain();
    fx.gain.value = 0.55;
    fx.connect(ctx.destination);

    return ctx;
  }

  function playVoice(o) {
    // o: {midi, time, dur, gain, kind, destination, withDelay}
    const freq = midiToFreq(o.midi);
    const time = o.time;
    const level = o.gain;
    const attack = o.kind === 'melody' ? 0.008 : 0.014;

    const vca = ctx.createGain();
    vca.gain.setValueAtTime(0.0001, time);
    vca.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), time + attack);
    vca.gain.exponentialRampToValueAtTime(0.0001, time + o.dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = o.kind === 'bass' ? 1400 : 5200;
    filter.Q.value = 0.5;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = freq;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = freq * 2.003;
    const g2 = ctx.createGain();
    g2.gain.value = o.kind === 'bass' ? 0.1 : 0.17;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.value = freq * 3.01;
    const g3 = ctx.createGain();
    g3.gain.value = o.kind === 'melody' ? 0.06 : 0.025;

    osc1.connect(filter);
    osc2.connect(g2); g2.connect(filter);
    osc3.connect(g3); g3.connect(filter);
    filter.connect(vca);
    vca.connect(o.destination);
    if (o.withDelay && delay) vca.connect(delay);

    const end = time + o.dur + 0.08;
    osc1.start(time); osc2.start(time); osc3.start(time);
    osc1.stop(end); osc2.stop(end); osc3.stop(end);
    osc1.onended = function () {
      try { vca.disconnect(); } catch (e) { /* noop */ }
    };
  }

  function scheduleAhead() {
    if (!playing || !ctx) return;
    const horizon = ctx.currentTime + 0.32;
    let guard = 0;
    while (nextNoteTime < horizon && guard < 48) {
      guard++;
      const note = sequence[noteIndex];
      if (!note) return;
      playVoice({
        midi: note.midi,
        time: nextNoteTime,
        dur: note.dur,
        gain: note.gain,
        kind: note.kind,
        destination: master,
        withDelay: true
      });
      const next = sequence[(noteIndex + 1) % sequence.length];
      let deltaBeats;
      if (noteIndex + 1 < sequence.length) {
        deltaBeats = next.beat - note.beat;
      } else {
        deltaBeats = LOOP_BEATS - note.beat + sequence[0].beat;
      }
      nextNoteTime += Math.max(deltaBeats, 0) * BEAT;
      noteIndex = (noteIndex + 1) % sequence.length;
    }
  }

  function startScheduler() {
    noteIndex = 0;
    nextNoteTime = ctx.currentTime + 0.18;
    scheduleAhead();
    timer = window.setInterval(scheduleAhead, 70);
  }

  function stopScheduler() {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  async function enable() {
    if (!ensureContext()) throw new Error('Web Audio не поддерживается');
    if (ctx.state === 'suspended') await ctx.resume();
    if (playing) return;
    playing = true;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(1, now + 0.7);
    startScheduler();
    emit();
  }

  function disable() {
    if (!playing) return;
    playing = false;
    stopScheduler();
    if (ctx) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    emit();
  }

  async function toggle() {
    if (playing) {
      disable();
      return false;
    }
    await enable();
    return true;
  }

  // Короткие колокольчики для кликов (не зависят от того, включена ли музыка)
  async function chime(kind) {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (e) { return; }
    }
    const now = ctx.currentTime + 0.02;
    let notes;
    if (kind === 'yes') {
      notes = [[84, 0, .14, .9], [88, .1, .14, 1.2], [91, .2, .13, 1.4], [96, .32, .15, 1.9], [91, .48, .1, 1.2], [96, .6, .12, 2.2]];
    } else if (kind === 'open') {
      notes = [[79, 0, .11, 1.0], [84, .09, .12, 1.3], [88, .19, .12, 1.6]];
    } else if (kind === 'reason') {
      notes = [[84, 0, .08, .9], [88, .07, .08, 1.1]];
    } else {
      notes = [[88, 0, .06, .7], [91, .06, .06, .9], [96, .12, .06, 1.1]];
    }
    notes.forEach(function (n) {
      playVoice({
        midi: n[0],
        time: now + n[1],
        dur: n[3],
        gain: n[2],
        kind: 'melody',
        destination: fx,
        withDelay: false
      });
    });
  }

  window.GiftMusic = {
    enable: enable,
    disable: disable,
    toggle: toggle,
    chime: chime,
    isPlaying: function () { return playing; },
    isSupported: function () { return !!(window.AudioContext || window.webkitAudioContext); },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); }
  };
})();
