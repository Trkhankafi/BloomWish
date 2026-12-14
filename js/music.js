/*
 * BloomWish warm tunes. Everything is original and synthesised in the browser,
 * so there are no audio files and nothing copyrighted. Load before main.js.
 */
(() => {
  'use strict';

  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hz = (name) => {
    const [, pitch, octave] = name.match(/^([A-G]#?)(\d)$/);
    return 440 * Math.pow(2, (NOTE[pitch] + (Number(octave) + 1) * 12 - 69) / 12);
  };
  const words = (text) => text.trim().split(/\s+/);
  // "A4:2 C5:1" -> [{ name, beats }]
  const line = (text) => words(text).map((item) => { const [name, beats] = item.split(':'); return { name, beats: Number(beats) }; });

  const LABELS = {
    occasion: 'Occasion tune',
    hearth: 'Warm Hearth',
    musicbox: 'Music Box',
    guitar: 'Evening Strings',
    lullaby: 'Moonlit Lullaby'
  };

  const SONGS = {
    hearth: {
      bpm: 74, beats: 4, lead: 'piano', backing: 'piano',
      chords: ['F2 A3 C4 F4', 'D2 F3 A3 D4', 'A#1 D4 F4 A#3', 'C2 E3 G3 C4', 'A1 C4 E4 A3', 'D2 F3 A3 D4', 'A#1 D4 F4 A#3', 'C2 E3 G3 C4'],
      pattern: [[0, 0, 4], [1, 1, 2], [2, 2, 2], [3, 3, 2]], // [beat, chord note, length]
      melody: 'A4:2 C5:1 A4:1 F4:3 G4:1 D5:2 C5:1 A#4:1 G4:4 C5:2 E5:1 C5:1 A4:2 D5:2 F5:1.5 D5:0.5 C5:1 A#4:1 A4:1 G4:3'
    },
    musicbox: {
      bpm: 98, beats: 3, lead: 'bell', backing: 'bell',
      chords: ['G4 B4 D5', 'E4 G4 B4', 'C4 E4 G4', 'D4 F#4 A4', 'G4 B4 D5', 'E4 G4 B4', 'A3 C4 E4', 'D4 F#4 A4'],
      pattern: [[0, 0, 2], [1, 1, 1], [2, 2, 1]],
      melody: 'B5:1 D6:1 G6:1 E6:2 B5:1 C6:1 E6:1 D6:1 A5:3 D6:1 B5:1 D6:1 G6:2 E6:1 C6:1 A5:1 B5:0.5 C6:0.5 A5:2 D6:1'
    },
    guitar: {
      bpm: 82, beats: 4, lead: 'piano', backing: 'pluck',
      chords: ['D3 A3 D4 F#4', 'A2 E3 A3 C#4', 'B2 F#3 B3 D4', 'G2 D3 G3 B3', 'D3 A3 D4 F#4', 'G2 D3 G3 B3', 'A2 E3 A3 C#4', 'D3 A3 D4 F#4'],
      pattern: [[0, 0, 1], [.5, 1, 1], [1, 2, 1], [1.5, 3, 1], [2, 1, 1], [2.5, 2, 1], [3, 3, 1], [3.5, 1, 1]],
      melody: 'F#5:2 A5:2 E5:3 C#5:1 D5:2 F#5:2 D5:3 B4:1 A4:1 D5:1 F#5:2 G5:2 F#5:1 E5:1 E5:2 C#5:2 D5:4'
    },
    lullaby: {
      bpm: 68, beats: 3, lead: 'bell', backing: 'pad',
      chords: ['C3 E3 G3', 'A2 C3 E3', 'F2 A2 C3', 'G2 B2 D3', 'C3 E3 G3', 'F2 A2 C3', 'G2 B2 D3', 'C3 E3 G3'],
      pattern: [[0, 0, 3], [0, 1, 3], [0, 2, 3]],
      melody: 'E5:2 G5:1 A5:2 E5:1 F5:1 A5:1 C6:1 B5:2 G5:1 C6:2 G5:1 A5:1 F5:1 A5:1 G5:2 D5:1 C5:3'
    }
  };

  // Turn a song (or one of the existing occasion tunes) into timed notes.
  function compile(key, occasion) {
    const notes = [];
    const song = SONGS[key];
    if (!song) {
      let at = 0;
      occasion.notes.forEach(([freq, seconds], i) => {
        const step = seconds + occasion.gap / 1000;
        notes.push({ at, freq, length: seconds * 1.6, level: .2, voice: 'piano' });
        if (i % 2 === 0) occasion.harmony[(i / 2) % occasion.harmony.length].forEach((f) => notes.push({ at, freq: f, length: seconds * 2.4, level: .05, voice: 'pad' }));
        if (i % 4 === 0) notes.push({ at, freq: occasion.bass[(i / 4) % occasion.bass.length], length: seconds * 3, level: .09, voice: 'piano' });
        at += step;
      });
      return { notes, length: at };
    }
    const beat = 60 / song.bpm;
    song.chords.forEach((chord, bar) => {
      const tones = words(chord);
      song.pattern.forEach(([offset, index, beats]) => {
        notes.push({ at: (bar * song.beats + offset) * beat, freq: hz(tones[index]), length: beats * beat * 1.5, level: song.backing === 'pad' ? .055 : .075, voice: song.backing });
      });
    });
    let position = 0;
    line(song.melody).forEach(({ name, beats }) => {
      notes.push({ at: position * beat, freq: hz(name), length: beats * beat * 1.35, level: song.lead === 'bell' ? .13 : .2, voice: song.lead });
      position += beats;
    });
    notes.sort((a, b) => a.at - b.at);
    return { notes, length: song.chords.length * song.beats * beat };
  }

  const VOICES = {
    piano: { partials: [[1, 1], [2, .28], [3, .08]], attack: .014, detune: 3 },
    bell: { partials: [[1, 1], [3, .12], [4.2, .05]], attack: .006, detune: 2 },
    pluck: { partials: [[1, 1], [2, .4], [3, .18]], attack: .005, detune: 4 },
    pad: { partials: [[1, 1], [2, .1]], attack: .22, detune: 7 }
  };

  function playNote(ctx, out, note, when) {
    const voice = VOICES[note.voice];
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(.0001, when);
    gain.gain.exponentialRampToValueAtTime(note.level, when + voice.attack);
    gain.gain.exponentialRampToValueAtTime(.0001, when + voice.attack + note.length);
    gain.connect(out);
    voice.partials.forEach(([ratio, amount], i) => {
      const osc = ctx.createOscillator();
      const part = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = note.freq * ratio;
      if (i === 0) osc.detune.value = voice.detune;
      part.gain.value = amount;
      osc.connect(part);
      part.connect(gain);
      osc.start(when);
      osc.stop(when + voice.attack + note.length + .05);
    });
  }

  // Music chain: soften the highs, add a little room, keep peaks under control.
  function createBus(ctx) {
    const input = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 3200;
    const room = ctx.createConvolver();
    const size = Math.floor(ctx.sampleRate * 1.8);
    const impulse = ctx.createBuffer(2, size, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 3);
    }
    room.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = .16;
    const out = ctx.createGain();
    out.gain.value = .75;
    const limit = ctx.createDynamicsCompressor();
    input.connect(tone);
    tone.connect(out);
    tone.connect(room);
    room.connect(wet);
    wet.connect(out);
    out.connect(limit);
    limit.connect(ctx.destination);
    return { input, out };
  }

  window.BloomTunes = Object.freeze({
    keys: Object.freeze(Object.keys(LABELS)),
    label: (key) => LABELS[key] || LABELS.occasion,
    compile,
    playNote,
    createBus
  });
})();
