// Browser synth backing for chart and idea songs.
// Native Web Audio so Sunday playback does not depend on a CDN.
(function (global) {
  'use strict';

  var NOTE_INDEX = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function keyMidi(key, octave) {
    var n = RSChart.normaliseKey(key).replace(/m$/, '');
    var pc = NOTE_INDEX[n] != null ? NOTE_INDEX[n] : 0;
    return 12 * (octave + 1) + pc;
  }

  function chordMidis(chordRaw, octave) {
    var c = RSChart.parseChord(chordRaw);
    if (!c || c.rest) return [];
    var root = keyMidi(c.root, octave);
    var q = (c.quality || '').toLowerCase();
    var third = /m(?!aj)/.test(q) || q === 'min' ? 3 : 4;
    var fifth = /dim/.test(q) ? 6 : /aug/.test(q) ? 8 : 7;
    var notes = [root, root + third, root + fifth];
    if (/7/.test(q)) notes.push(root + (/maj7/.test(q) ? 11 : 10));
    if (c.bass) notes[0] = keyMidi(c.bass, octave);
    return notes;
  }

  function BackingEngine(sharedCtx) {
    this.ctx = sharedCtx || null;
    this.ownsCtx = !sharedCtx;
    this.master = null;
    this.channels = {};
    this.playing = false;
    this.timer = null;
    this.startedAt = 0;
    this.offset = 0;
    this.mix = {
      keys: { volume: 0.7, muted: false, solo: false },
      pad: { volume: 0.45, muted: false, solo: false },
      bass: { volume: 0.75, muted: false, solo: false },
      drums: { volume: 0.55, muted: false, solo: false },
      click: { volume: 0.0, muted: true, solo: false }
    };
  }

  BackingEngine.prototype.ensure = function (sharedCtx) {
    if (sharedCtx) this.ctx = sharedCtx;
    if (!this.ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.ownsCtx = true;
    }
    if (this.master) return this.ctx;
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    var self = this;
    ['keys', 'pad', 'bass', 'drums', 'click'].forEach(function (name) {
      var g = self.ctx.createGain();
      g.connect(self.master);
      self.channels[name] = g;
    });
    this.applyMix();
    return this.ctx;
  };

  BackingEngine.prototype.applyMix = function () {
    if (!this.ctx) return;
    var solo = Object.keys(this.mix).some(function (k) { return this.mix[k].solo; }, this);
    var self = this;
    Object.keys(this.mix).forEach(function (k) {
      var m = self.mix[k];
      var audible = solo ? m.solo : !m.muted;
      if (self.channels[k]) self.channels[k].gain.value = audible ? m.volume : 0;
    });
  };

  BackingEngine.prototype.setChannel = function (name, patch) {
    if (!this.mix[name]) return;
    Object.assign(this.mix[name], patch);
    this.applyMix();
  };

  BackingEngine.prototype.applyPreset = function (preset) {
    var presets = {
      full: { keys: 0.7, pad: 0.45, bass: 0.75, drums: 0.55, click: 0 },
      keys_live: { keys: 0, pad: 0.4, bass: 0.75, drums: 0.55, click: 0 },
      drums_live: { keys: 0.7, pad: 0.45, bass: 0.75, drums: 0, click: 0 },
      drums_keys_live: { keys: 0, pad: 0.35, bass: 0.75, drums: 0, click: 0 },
      vocals: { keys: 0.45, pad: 0.35, bass: 0.5, drums: 0.3, click: 0 }
    };
    var p = presets[preset] || presets.full;
    var self = this;
    Object.keys(p).forEach(function (k) {
      self.mix[k].volume = p[k];
      self.mix[k].muted = p[k] === 0 && k !== 'click';
      self.mix[k].solo = false;
    });
    this.applyMix();
  };

  BackingEngine.prototype.envGain = function (dest, start, dur, peak, attack, release) {
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + (attack || 0.02));
    g.gain.setValueAtTime(Math.max(peak, 0.0002), Math.max(start + (attack || 0.02), start + dur - (release || 0.08)));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.connect(dest);
    return g;
  };

  BackingEngine.prototype.tone = function (dest, freq, start, dur, type, peak, attack, release) {
    var osc = this.ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    var g = this.envGain(dest, start, dur, peak, attack, release);
    osc.connect(g);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  BackingEngine.prototype.noiseHit = function (dest, start, dur, peak, hp) {
    var buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    var src = this.ctx.createBufferSource();
    src.buffer = buffer;
    var filter = this.ctx.createBiquadFilter();
    filter.type = hp ? 'highpass' : 'bandpass';
    filter.frequency.value = hp ? 6000 : 1800;
    var g = this.envGain(dest, start, dur, peak, 0.001, dur * 0.6);
    src.connect(filter);
    filter.connect(g);
    src.start(start);
    src.stop(start + dur);
  };

  BackingEngine.prototype.kick = function (start) {
    var osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, start);
    osc.frequency.exponentialRampToValueAtTime(46, start + 0.12);
    var g = this.envGain(this.channels.drums, start, 0.18, 0.9, 0.001, 0.12);
    osc.connect(g);
    osc.start(start);
    osc.stop(start + 0.2);
  };

  BackingEngine.prototype.scheduleSlot = function (slot, when, bpm, timeSig, keyShift) {
    var beats = RSChart.beatsPerBar(timeSig);
    var spb = 60 / (bpm || 120);
    var bars = Math.max(1, (slot.bars || 4) * (slot.repeats || 1));
    var chords = String(slot.chords || 'C').split(/\s+/).filter(Boolean);
    if (!chords.length) chords = ['C'];
    var chordBeats = Math.max(1, Math.round((bars * beats) / Math.max(chords.length, 1)));
    var totalBeats = bars * beats;

    for (var b = 0; b < totalBeats; b++) {
      var t = when + b * spb;
      var chord = chords[Math.min(chords.length - 1, Math.floor(b / chordBeats))];
      var shifted = RSChart.transposeChord(chord, keyShift || 0);
      if (b % chordBeats === 0) {
        var keys = chordMidis(shifted, 4);
        var pad = chordMidis(shifted, 3);
        var bass = chordMidis(shifted, 2)[0];
        var hold = chordBeats * spb * 0.96;
        for (var k = 0; k < keys.length; k++) {
          this.tone(this.channels.keys, midiToFreq(keys[k]), t, hold, 'triangle', 0.16, 0.01, 0.12);
        }
        for (var p = 0; p < pad.length; p++) {
          this.tone(this.channels.pad, midiToFreq(pad[p]), t, hold, 'sine', 0.1, 0.18, 0.3);
        }
        if (bass) this.tone(this.channels.bass, midiToFreq(bass), t, hold, 'sawtooth', 0.18, 0.01, 0.08);
      }
      if (b % beats === 0 || b % beats === 2) this.kick(t);
      if (b % beats === 1 || b % beats === 3) this.noiseHit(this.channels.drums, t, 0.12, 0.35, false);
      this.noiseHit(this.channels.drums, t, 0.04, 0.08, true);
      this.noiseHit(this.channels.drums, t + spb / 2, 0.03, 0.05, true);
      this.tone(this.channels.click, b % beats === 0 ? 1200 : 800, t, 0.04, 'square', 0.2, 0.001, 0.02);
    }
  };

  BackingEngine.prototype.playSlots = function (slots, opts) {
    opts = opts || {};
    var ctx = this.ensure();
    if (ctx.state === 'suspended') ctx.resume();
    this.stop();
    var bpm = opts.bpm || 120;
    var timeSig = opts.timeSig || '4/4';
    var keyShift = opts.keyShift || 0;
    var startIdx = opts.startIdx || 0;
    var when = ctx.currentTime + 0.06;
    this.startedAt = when;
    this.offset = 0;
    this.playing = true;
    var t = when;
    for (var i = startIdx; i < slots.length; i++) {
      this.scheduleSlot(slots[i], t, bpm, timeSig, keyShift);
      t += RSChart.sectionSeconds(slots[i].bars, slots[i].repeats, bpm, timeSig);
    }
    var self = this;
    var durMs = (t - when) * 1000;
    this.timer = setTimeout(function () {
      self.playing = false;
      if (opts.onEnd) opts.onEnd();
    }, durMs + 80);
  };

  BackingEngine.prototype.stop = function () {
    this.playing = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.ctx) return;
    // Recreate channel gains to cut already-scheduled voices.
    var self = this;
    Object.keys(this.channels).forEach(function (name) {
      try { self.channels[name].disconnect(); } catch (e) {}
      var g = self.ctx.createGain();
      g.connect(self.master);
      self.channels[name] = g;
    });
    this.applyMix();
  };

  BackingEngine.prototype.renderOffline = async function (slots, opts) {
    opts = opts || {};
    var bpm = opts.bpm || 120;
    var timeSig = opts.timeSig || '4/4';
    var keyShift = opts.keyShift || 0;
    var duration = slots.reduce(function (sum, s) {
      return sum + RSChart.sectionSeconds(s.bars, s.repeats, bpm, timeSig);
    }, 0) + 0.4;
    var sr = 44100;
    var offline = new OfflineAudioContext(2, Math.ceil(duration * sr), sr);
    var live = this.ctx;
    var liveMaster = this.master;
    var liveChannels = this.channels;
    this.ctx = offline;
    this.master = offline.createGain();
    this.master.gain.value = 0.9;
    this.channels = {};
    var merger = offline.createChannelMerger(2);
    var left = offline.createGain();
    var right = offline.createGain();
    left.connect(merger, 0, 0);
    right.connect(merger, 0, 1);
    merger.connect(offline.destination);
    var self = this;
    ['keys', 'pad', 'bass', 'drums', 'click'].forEach(function (name) {
      var g = offline.createGain();
      if (opts.split && name === 'click') g.connect(left);
      else if (opts.split) g.connect(right);
      else g.connect(self.master);
      self.channels[name] = g;
    });
    if (!opts.split) this.master.connect(offline.destination);
    this.applyMix();
    var t = 0.02;
    slots.forEach(function (slot) {
      self.scheduleSlot(slot, t, bpm, timeSig, keyShift);
      t += RSChart.sectionSeconds(slot.bars, slot.repeats, bpm, timeSig);
    });
    var rendered = await offline.startRendering();
    this.ctx = live;
    this.master = liveMaster;
    this.channels = liveChannels;
    return rendered;
  };

  global.RSBacking = BackingEngine;
})(typeof window !== 'undefined' ? window : this);
