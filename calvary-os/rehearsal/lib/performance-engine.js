// Stage playback engine for Performance Mode.
// Handles stem songs and synth songs, looping, queued jumps, click,
// spoken cues, and stereo or split L/R routing.
(function (global) {
  'use strict';

  var STEM_KEYS = ['vocals', 'drums', 'bass', 'keys', 'guitar', 'strings', 'other'];
  var PRESETS = {
    full: { vocals: 0.7, drums: 1, bass: 0.9, keys: 0.85, guitar: 0.8, strings: 0.7, other: 0.7 },
    drums_live: { vocals: 0.7, drums: 0, bass: 0.9, keys: 0.85, guitar: 0.8, strings: 0.7, other: 0.7 },
    drums_keys_live: { vocals: 0.7, drums: 0, bass: 0.9, keys: 0, guitar: 0.8, strings: 0.7, other: 0.7 },
    vocals: { vocals: 1, drums: 0.35, bass: 0.35, keys: 0.35, guitar: 0.3, strings: 0.3, other: 0.3 }
  };

  function PerformanceEngine() {
    this.ctx = null;
    this.bundle = null;
    this.slots = [];
    this.mode = 'synth';
    this.playing = false;
    this.loop = false;
    this.queued = -1;
    this.current = 0;
    this.arrTime = 0;
    this.startedAt = 0;
    this.startOffset = 0;
    this.raf = null;
    this.buffers = {};
    this.gains = {};
    this.sources = {};
    this.mix = {};
    this.clickVol = 0.7;
    this.cueVol = 0.85;
    this.clickOn = true;
    this.cuesOn = true;
    this.split = false;
    this.keyShift = 0;
    this.targetKey = 'C';
    this.bpm = 120;
    this.timeSig = '4/4';
    this.backing = new RSBacking();
    this._stemSlot = -1;
    this.onUpdate = null;
    this._clickTimer = null;
    this._lastCueSlot = -1;
    this.master = null;
    this.left = null;
    this.right = null;
    this.merger = null;
    this.instrumentBus = null;
    this.clickBus = null;
  }

  PerformanceEngine.prototype.ensure = function () {
    if (this.ctx) return this.ctx;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.instrumentBus = this.ctx.createGain();
    this.clickBus = this.ctx.createGain();
    this.left = this.ctx.createGain();
    this.right = this.ctx.createGain();
    this.merger = this.ctx.createChannelMerger(2);
    this.left.connect(this.merger, 0, 0);
    this.right.connect(this.merger, 0, 1);
    this.route();
    this.backing.ensure(this.ctx);
    try { this.backing.master.disconnect(); } catch (e) {}
    this.backing.master.connect(this.instrumentBus);
    return this.ctx;
  };

  PerformanceEngine.prototype.route = function () {
    if (!this.ctx) return;
    try { this.master.disconnect(); } catch (e) {}
    try { this.instrumentBus.disconnect(); } catch (e) {}
    try { this.clickBus.disconnect(); } catch (e) {}
    try { this.merger.disconnect(); } catch (e) {}
    if (this.split) {
      this.clickBus.connect(this.left);
      this.instrumentBus.connect(this.right);
      this.merger.connect(this.ctx.destination);
    } else {
      this.instrumentBus.connect(this.master);
      this.clickBus.connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    this.clickBus.gain.value = this.clickOn ? this.clickVol : 0;
  };

  PerformanceEngine.prototype.load = async function (arrId) {
    var bundle = await RSStore.loadBundle(arrId);
    if (!bundle) throw new Error('Arrangement not found');
    this.bundle = bundle;
    this.slots = RSStore.slotView(bundle);
    if (!this.slots.length && bundle.sections.length) {
      this.slots = bundle.sections.map(function (s, i) {
        var meta = RSChart.decodeMeta(s.notes);
        return {
          section_id: s.id,
          label: s.label,
          bars: meta.bars || 4,
          repeats: meta.repeats || 1,
          chords: meta.chords || '',
          energy: meta.energy || '',
          start_seconds: Number(s.start_seconds),
          end_seconds: Number(s.end_seconds),
          position: i
        };
      });
    }
    this.mode = bundle.hasStems ? 'stems' : 'synth';
    this.bpm = bundle.arrangement.bpm || (bundle.song && bundle.song.default_bpm) || 120;
    this.timeSig = (bundle.song && bundle.song.default_time_sig) || '4/4';
    this.targetKey = bundle.arrangement.key || (bundle.song && bundle.song.default_key) || 'C';
    var original = (bundle.reference && bundle.reference.detected_key) || (bundle.song && bundle.song.default_key) || this.targetKey;
    this.keyShift = RSChart.signedSemitones(original, this.targetKey);
    this.current = 0;
    this.arrTime = 0;
    this.queued = -1;
    STEM_KEYS.forEach(function (k) {
      this.mix[k] = { volume: PRESETS.full[k], muted: false, solo: false };
    }, this);
    if (this.mode === 'stems') await this.loadStems();
    return bundle;
  };

  PerformanceEngine.prototype.loadStems = async function () {
    this.ensure();
    var stems = this.bundle.stems || [];
    var variants = [];
    if (this.keyShift) {
      variants = await sbFetch(
        'rs_stem_variants?reference_id=eq.' + this.bundle.reference.id + '&semitones=eq.' + this.keyShift
      ) || [];
    }
    for (var i = 0; i < STEM_KEYS.length; i++) {
      var key = STEM_KEYS[i];
      var variant = variants.find(function (v) { return v.stem_type === key; });
      var stem = stems.find(function (s) { return s.stem_type === key; });
      var path = (variant && variant.audio_path) || (stem && stem.audio_path);
      if (!path) continue;
      try {
        var res = await fetch(RSStore.publicUrl(path));
        var buf = await res.arrayBuffer();
        this.buffers[key] = await this.ctx.decodeAudioData(buf.slice(0));
      } catch (e) {
        console.warn('Stem load failed', key, e);
      }
    }
  };

  PerformanceEngine.prototype.slotDuration = function (slot) {
    if (this.mode === 'synth') {
      return RSChart.sectionSeconds(slot.bars, slot.repeats, this.bpm, this.timeSig);
    }
    return Math.max(0.1, (slot.end_seconds - slot.start_seconds));
  };

  PerformanceEngine.prototype.totalDuration = function () {
    var self = this;
    return this.slots.reduce(function (sum, s) { return sum + self.slotDuration(s); }, 0);
  };

  PerformanceEngine.prototype.slotStart = function (idx) {
    var t = 0;
    for (var i = 0; i < idx; i++) t += this.slotDuration(this.slots[i]);
    return t;
  };

  PerformanceEngine.prototype.slotAt = function (arrT) {
    var t = 0;
    for (var i = 0; i < this.slots.length; i++) {
      var d = this.slotDuration(this.slots[i]);
      if (arrT < t + d - 0.001) return i;
      t += d;
    }
    return Math.max(0, this.slots.length - 1);
  };

  PerformanceEngine.prototype.barLength = function () {
    return RSChart.secondsPerBar(this.bpm, this.timeSig);
  };

  PerformanceEngine.prototype.applyPreset = function (name) {
    if (this.mode === 'synth') {
      this.backing.applyPreset(name === 'drums_live' ? 'drums_live' : name === 'drums_keys_live' ? 'drums_keys_live' : name === 'vocals' ? 'vocals' : 'full');
      return;
    }
    var p = PRESETS[name] || PRESETS.full;
    STEM_KEYS.forEach(function (k) {
      this.mix[k].volume = p[k];
      this.mix[k].muted = p[k] === 0;
      this.mix[k].solo = false;
    }, this);
    this.applyStemMix();
  };

  PerformanceEngine.prototype.applyStemMix = function () {
    var solo = STEM_KEYS.some(function (k) { return this.mix[k] && this.mix[k].solo; }, this);
    STEM_KEYS.forEach(function (k) {
      if (!this.gains[k] || !this.mix[k]) return;
      var m = this.mix[k];
      var audible = solo ? m.solo : !m.muted;
      this.gains[k].gain.value = audible ? m.volume : 0;
    }, this);
  };

  PerformanceEngine.prototype.setStem = function (key, patch) {
    if (!this.mix[key]) this.mix[key] = { volume: 0.8, muted: false, solo: false };
    Object.assign(this.mix[key], patch);
    this.applyStemMix();
  };

  PerformanceEngine.prototype.play = async function (fromIdx) {
    this.ensure();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    if (typeof fromIdx === 'number') {
      this.current = fromIdx;
      this.arrTime = this.slotStart(fromIdx);
    }
    this.stopSources();
    this.playing = true;
    this.startOffset = this.arrTime;
    this.startedAt = this.ctx.currentTime + 0.04;
    if (this.mode === 'stems') this.startStems(this.arrTime);
    else this.startSynth(this.current);
    this.startClick();
    this.tick();
    this.emit();
  };

  PerformanceEngine.prototype.pause = function () {
    this.playing = false;
    this.arrTime = this.nowArr();
    this.stopSources();
    this.stopClick();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.emit();
  };

  PerformanceEngine.prototype.nowArr = function () {
    if (!this.playing || !this.ctx) return this.arrTime;
    return this.startOffset + (this.ctx.currentTime - this.startedAt);
  };

  PerformanceEngine.prototype.startStems = function (arrT) {
    var idx = this.slotAt(arrT);
    var slot = this.slots[idx];
    var into = arrT - this.slotStart(idx);
    var refTime = (slot.start_seconds || 0) + into;
    var self = this;
    var remain = Math.max(0.05, this.slotDuration(slot) - into);
    STEM_KEYS.forEach(function (key) {
      if (!self.buffers[key]) return;
      if (!self.gains[key]) {
        self.gains[key] = self.ctx.createGain();
        self.gains[key].connect(self.instrumentBus);
      }
      var src = self.ctx.createBufferSource();
      src.buffer = self.buffers[key];
      src.connect(self.gains[key]);
      var offset = Math.min(Math.max(0, refTime), Math.max(0, src.buffer.duration - 0.02));
      src.start(self.startedAt, offset, remain);
      self.sources[key] = src;
    });
    this._stemSlot = idx;
    this.applyStemMix();
  };

  PerformanceEngine.prototype.startSynth = function (fromIdx) {
    this.ensure();
    this.backing.playSlots(this.slots, {
      bpm: this.bpm,
      timeSig: this.timeSig,
      keyShift: this.keyShift,
      startIdx: fromIdx || 0
    });
  };

  PerformanceEngine.prototype.stopSources = function () {
    var self = this;
    Object.keys(this.sources).forEach(function (k) {
      try { self.sources[k].stop(); } catch (e) {}
    });
    this.sources = {};
    this.backing.stop();
  };

  PerformanceEngine.prototype.startClick = function () {
    this.stopClick();
    if (!this.clickOn && !this.cuesOn) return;
    var self = this;
    this._clickTimer = setInterval(function () { self.scheduleClickWindow(); }, 80);
    this.scheduleClickWindow();
  };

  PerformanceEngine.prototype.stopClick = function () {
    if (this._clickTimer) { clearInterval(this._clickTimer); this._clickTimer = null; }
  };

  PerformanceEngine.prototype.scheduleClickWindow = function () {
    if (!this.playing || !this.ctx) return;
    var arrT = this.nowArr();
    var spb = 60 / this.bpm;
    var beats = RSChart.beatsPerBar(this.timeSig);
    var beat = Math.floor(arrT / spb);
    for (var i = 0; i < 4; i++) {
      var n = beat + i;
      var t = this.startedAt + ((n * spb) - this.startOffset);
      if (t < this.ctx.currentTime - 0.02) continue;
      if (this.clickOn) this.clickAt(t, n % beats === 0);
    }
    this.maybeCue(arrT);
  };

  PerformanceEngine.prototype.clickAt = function (when, downbeat) {
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.frequency.value = downbeat ? 1400 : 900;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.5, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    osc.connect(g);
    g.connect(this.clickBus);
    osc.start(when);
    osc.stop(when + 0.06);
  };

  PerformanceEngine.prototype.maybeCue = function (arrT) {
    if (!this.cuesOn) return;
    var idx = this.slotAt(arrT);
    var nextIdx = this.queued >= 0 ? this.queued : (this.loop ? idx : idx + 1);
    if (nextIdx < 0 || nextIdx >= this.slots.length) return;
    var end = this.slotStart(idx) + this.slotDuration(this.slots[idx]);
    var remain = end - arrT;
    var bar = this.barLength();
    if (remain <= bar + 0.05 && remain > bar - 0.12 && this._lastCueSlot !== idx) {
      this._lastCueSlot = idx;
      this.speakCue(this.slots[nextIdx].label);
    }
  };

  PerformanceEngine.prototype.speakCue = function (label) {
    var beats = RSChart.beatsPerBar(this.timeSig);
    var phrase = label + ', 2, 3, 4';
    if (beats !== 4) phrase = label;
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(phrase);
        u.lang = 'en-GB';
        u.rate = 1.05;
        u.volume = this.cueVol;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
    if (this.ctx) this.clickAt(this.ctx.currentTime + 0.01, true);
  };

  PerformanceEngine.prototype.tick = function () {
    var self = this;
    if (this.raf) cancelAnimationFrame(this.raf);
    function frame() {
      if (!self.playing) return;
      var t = self.nowArr();
      self.arrTime = t;
      var idx = self.slotAt(t);
      var end = self.slotStart(idx) + self.slotDuration(self.slots[idx]);
      var bar = self.barLength();
      var nextBoundary = Math.ceil((t + 0.001) / bar) * bar;

      if (self.queued >= 0 && t >= nextBoundary - 0.03) {
        var q = self.queued;
        self.queued = -1;
        self.jumpNow(q);
        return;
      }

      if (t >= end - 0.03) {
        if (self.loop) {
          self.jumpNow(idx);
          return;
        }
        if (idx < self.slots.length - 1) {
          self.current = idx + 1;
          if (self.mode === 'stems') {
            self.arrTime = self.slotStart(self.current);
            self.play(self.current);
            return;
          }
        } else {
          self.pause();
          self.arrTime = self.totalDuration();
          self.emit();
          return;
        }
      } else {
        self.current = idx;
      }
      self.emit();
      self.raf = requestAnimationFrame(frame);
    }
    this.raf = requestAnimationFrame(frame);
  };

  PerformanceEngine.prototype.jumpNow = function (idx) {
    this.current = Math.max(0, Math.min(this.slots.length - 1, idx));
    this.arrTime = this.slotStart(this.current);
    this._lastCueSlot = -1;
    if (this.playing) this.play(this.current);
    else this.emit();
  };

  PerformanceEngine.prototype.queueJump = function (idx) {
    if (idx === this.current && this.loop) return;
    this.queued = idx;
    this.emit();
  };

  PerformanceEngine.prototype.toggleLoop = function () {
    this.loop = !this.loop;
    this.emit();
    return this.loop;
  };

  PerformanceEngine.prototype.setKey = async function (key) {
    var original = (this.bundle.reference && this.bundle.reference.detected_key) ||
      (this.bundle.song && this.bundle.song.default_key) || this.targetKey;
    this.targetKey = RSChart.normaliseKey(key);
    this.keyShift = RSChart.signedSemitones(original, this.targetKey);
    if (this.mode === 'stems') await this.loadStems();
    if (this.playing) this.play(this.current);
    this.emit();
  };

  PerformanceEngine.prototype.setSplit = function (on) {
    this.split = !!on;
    this.route();
    this.emit();
  };

  PerformanceEngine.prototype.emit = function () {
    if (!this.onUpdate) return;
    var slot = this.slots[this.current] || {};
    var next = this.queued >= 0 ? this.slots[this.queued] : this.slots[this.current + 1];
    var spb = 60 / this.bpm;
    var beats = RSChart.beatsPerBar(this.timeSig);
    var local = Math.max(0, this.arrTime - this.slotStart(this.current));
    this.onUpdate({
      playing: this.playing,
      loop: this.loop,
      current: this.current,
      queued: this.queued,
      label: slot.label || '',
      nextLabel: next ? next.label : '',
      chords: RSChart.transposeChordLine(slot.chords || '', this.keyShift),
      energy: slot.energy || '',
      key: this.targetKey,
      bpm: this.bpm,
      bar: Math.floor(local / this.barLength()) + 1,
      beat: Math.floor((local % this.barLength()) / spb) % beats + 1,
      arrTime: this.arrTime,
      duration: this.totalDuration(),
      split: this.split,
      mode: this.mode,
      vocalRange: vocalRangeFromBundle(this.bundle)
    });
  };

  PerformanceEngine.prototype.exportPack = async function (split) {
    var sr = 44100;
    var duration = this.totalDuration() + 0.3;
    if (this.mode === 'synth') {
      var rendered = await this.backing.renderOffline(this.slots, {
        bpm: this.bpm,
        timeSig: this.timeSig,
        keyShift: this.keyShift,
        split: split
      });
      return rendered;
    }
    var offline = new OfflineAudioContext(2, Math.ceil(duration * sr), sr);
    var merger = offline.createChannelMerger(2);
    var left = offline.createGain();
    var right = offline.createGain();
    left.connect(merger, 0, 0);
    right.connect(merger, 0, 1);
    merger.connect(offline.destination);
    var dest = split ? right : offline.destination;
    var t = 0;
    for (var i = 0; i < this.slots.length; i++) {
      var slot = this.slots[i];
      var dur = this.slotDuration(slot);
      for (var s = 0; s < STEM_KEYS.length; s++) {
        var key = STEM_KEYS[s];
        if (!this.buffers[key]) continue;
        var m = this.mix[key] || { volume: 0.8, muted: false };
        if (m.muted) continue;
        var src = offline.createBufferSource();
        src.buffer = this.buffers[key];
        var g = offline.createGain();
        g.gain.value = m.volume;
        src.connect(g);
        g.connect(dest);
        src.start(t, slot.start_seconds, dur);
      }
      if (split || this.clickOn) {
        var clickDest = split ? left : offline.destination;
        this.renderClickOffline(offline, clickDest, t, dur);
      }
      t += dur;
    }
    return offline.startRendering();
  };

  PerformanceEngine.prototype.renderClickOffline = function (offline, dest, start, dur) {
    var spb = 60 / this.bpm;
    var beats = RSChart.beatsPerBar(this.timeSig);
    var n = Math.floor(dur / spb);
    for (var i = 0; i < n; i++) {
      var when = start + i * spb;
      var osc = offline.createOscillator();
      var g = offline.createGain();
      osc.frequency.value = (i % beats === 0) ? 1400 : 900;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(0.4 * this.clickVol, when + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
      osc.connect(g);
      g.connect(dest);
      osc.start(when);
      osc.stop(when + 0.05);
    }
  };

  function vocalRangeFromBundle(bundle) {
    if (!bundle) return '';
    if (bundle.arrangement && bundle.arrangement.vocal_range) return bundle.arrangement.vocal_range;
    if (bundle.song && bundle.song.vocal_range) return bundle.song.vocal_range;
    if (bundle.local && bundle.local.vocalRange) return bundle.local.vocalRange;
    var tags = (bundle.song && bundle.song.tags) || [];
    for (var i = 0; i < tags.length; i++) {
      if (String(tags[i]).indexOf('range:') === 0) return String(tags[i]).slice(6);
    }
    return '';
  }

  global.RSPerformance = PerformanceEngine;
  global.RSPerformance.STEM_KEYS = STEM_KEYS;
  global.RSPerformance.PRESETS = PRESETS;
})(typeof window !== 'undefined' ? window : this);
