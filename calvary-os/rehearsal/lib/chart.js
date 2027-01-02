// Chart, key, and timing helpers for Rehearsal Studio.
// Used by ingest, arrangement, practice, and Performance Mode.
(function (global) {
  'use strict';

  var KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var KEY_ALIASES = {
    DB: 'C#', 'C#': 'C#', D: 'D', EB: 'Eb', 'D#': 'Eb', E: 'E', F: 'F',
    GB: 'F#', 'F#': 'F#', G: 'G', AB: 'Ab', 'G#': 'Ab', A: 'A',
    BB: 'Bb', 'A#': 'Bb', B: 'B', CB: 'B', 'E#': 'F', FB: 'E'
  };

  var SECTION_WORDS = /^(intro|verse|chorus|bridge|instrumental|interlude|tag|outro|vamp|ending|pre[- ]?chorus|channel|refrain|hook|idea)(\s*\d+)?$/i;

  function normaliseKey(raw) {
    if (!raw) return 'C';
    var s = String(raw).trim();
    var minor = /m$/i.test(s) && !/maj/i.test(s);
    var core = s.replace(/maj|min|minor|major/ig, '').replace(/m$/i, '').trim();
    var token = core.charAt(0).toUpperCase() + core.slice(1).replace('♯', '#').replace('♭', 'b');
    var mapped = KEY_ALIASES[token.toUpperCase()] || KEY_ALIASES[token] || 'C';
    return minor ? mapped + 'm' : mapped;
  }

  function keyIndex(key) {
    var n = normaliseKey(key).replace(/m$/, '');
    var i = KEYS.indexOf(n);
    return i < 0 ? 0 : i;
  }

  function transposeKey(key, semitones) {
    var minor = /m$/i.test(normaliseKey(key));
    var idx = (keyIndex(key) + (semitones || 0) + 120) % 12;
    return KEYS[idx] + (minor ? 'm' : '');
  }

  function semitonesBetween(fromKey, toKey) {
    return (keyIndex(toKey) - keyIndex(fromKey) + 12) % 12;
  }

  function signedSemitones(fromKey, toKey) {
    var d = keyIndex(toKey) - keyIndex(fromKey);
    if (d > 6) d -= 12;
    if (d < -6) d += 12;
    return d;
  }

  function parseChord(raw) {
    if (!raw) return null;
    var s = String(raw).trim().replace('♯', '#').replace('♭', 'b');
    if (!s || s === '%' || s === '-' || s === 'N.C.' || s === 'NC') return { rest: true, raw: s };
    var m = s.match(/^([A-Ga-g])([#b]?)(.*)$/);
    if (!m) return { raw: s, root: 'C', quality: '', bass: null };
    var root = normaliseKey(m[1].toUpperCase() + (m[2] || ''));
    var rest = m[3] || '';
    var bass = null;
    var slash = rest.split('/');
    if (slash.length === 2) {
      rest = slash[0];
      var bm = slash[1].match(/^([A-Ga-g])([#b]?)/);
      if (bm) bass = normaliseKey(bm[1].toUpperCase() + (bm[2] || ''));
    }
    return { raw: s, root: root, quality: rest, bass: bass };
  }

  function transposeChord(raw, semitones) {
    var c = parseChord(raw);
    if (!c || c.rest) return raw;
    var next = transposeKey(c.root, semitones) + (c.quality || '');
    if (c.bass) next += '/' + transposeKey(c.bass, semitones);
    return next;
  }

  function transposeChordLine(line, semitones) {
    if (!line) return '';
    return String(line).split(/(\s+|\|)/).map(function (tok) {
      if (!tok || /^\s+$/.test(tok) || tok === '|') return tok;
      if (!/^[A-Ga-g]/.test(tok)) return tok;
      return transposeChord(tok, semitones);
    }).join('');
  }

  function beatsPerBar(timeSig) {
    var n = parseInt(String(timeSig || '4/4').split('/')[0], 10);
    return n > 0 ? n : 4;
  }

  function secondsPerBar(bpm, timeSig) {
    var tempo = bpm > 0 ? bpm : 120;
    return beatsPerBar(timeSig) * (60 / tempo);
  }

  function sectionSeconds(bars, repeats, bpm, timeSig) {
    var b = Math.max(1, parseInt(bars, 10) || 4);
    var r = Math.max(1, parseInt(repeats, 10) || 1);
    return b * r * secondsPerBar(bpm, timeSig);
  }

  function encodeMeta(meta) {
    try { return JSON.stringify(meta || {}); } catch (e) { return ''; }
  }

  function decodeMeta(notes) {
    if (!notes) return {};
    var s = String(notes).trim();
    if (s.charAt(0) !== '{') return { energy: s };
    try { return JSON.parse(s) || {}; } catch (e) { return { energy: s }; }
  }

  function looksLikeChordToken(tok) {
    return /^[A-Ga-g][#b♯♭]?(m|maj|min|dim|aug|sus|add|maj7|m7|7|9|11|13|6)?[0-9]*(\/[A-Ga-g][#b]?)?$/.test(tok);
  }

  function chordsFromLine(line) {
    return String(line || '')
      .replace(/\|/g, ' ')
      .split(/\s+/)
      .map(function (t) { return t.trim(); })
      .filter(looksLikeChordToken);
  }

  function defaultChart() {
    return [
      { label: 'Intro', bars: 4, repeats: 1, chords: 'C G Am F', energy: 'soft' },
      { label: 'Verse 1', bars: 8, repeats: 1, chords: 'C G Am F', energy: 'steady' },
      { label: 'Chorus', bars: 8, repeats: 1, chords: 'F C G Am', energy: 'lift' },
      { label: 'Verse 2', bars: 8, repeats: 1, chords: 'C G Am F', energy: 'steady' },
      { label: 'Chorus', bars: 8, repeats: 1, chords: 'F C G Am', energy: 'lift' },
      { label: 'Bridge', bars: 8, repeats: 1, chords: 'Am F C G', energy: 'build' },
      { label: 'Chorus', bars: 8, repeats: 2, chords: 'F C G Am', energy: 'peak' },
      { label: 'Outro', bars: 4, repeats: 1, chords: 'C G Am F', energy: 'settle' }
    ];
  }

  function parseChart(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var sections = [];
    var current = null;

    function pushCurrent() {
      if (!current) return;
      if (!current.chords) current.chords = '';
      if (!current.bars) current.bars = Math.max(4, (current._chordCount || 4));
      if (!current.repeats) current.repeats = 1;
      delete current._chordCount;
      sections.push(current);
      current = null;
    }

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;

      var header = line.match(/^\[([^\]]+)\]$/);
      if (header) {
        pushCurrent();
        current = { label: header[1].trim(), bars: 0, repeats: 1, chords: '', energy: '' };
        return;
      }

      var piped = line.split('|').map(function (p) { return p.trim(); }).filter(Boolean);
      if (piped.length >= 2 && SECTION_WORDS.test(piped[0])) {
        pushCurrent();
        var bars = parseInt(piped[1], 10);
        current = {
          label: piped[0],
          bars: bars > 0 ? bars : 4,
          repeats: 1,
          chords: piped[2] || '',
          energy: piped[3] || ''
        };
        pushCurrent();
        return;
      }

      var named = line.match(/^([A-Za-z][A-Za-z0-9 \-]+?)\s+(\d+)\s+(.+)$/);
      if (named && SECTION_WORDS.test(named[1].trim())) {
        pushCurrent();
        current = {
          label: named[1].trim(),
          bars: parseInt(named[2], 10) || 4,
          repeats: 1,
          chords: chordsFromLine(named[3]).join(' '),
          energy: ''
        };
        pushCurrent();
        return;
      }

      if (SECTION_WORDS.test(line.replace(/:$/, ''))) {
        pushCurrent();
        current = { label: line.replace(/:$/, ''), bars: 0, repeats: 1, chords: '', energy: '' };
        return;
      }

      var chords = chordsFromLine(line);
      if (!chords.length) return;
      if (!current) current = { label: 'Section ' + (sections.length + 1), bars: 0, repeats: 1, chords: '', energy: '' };
      current.chords = (current.chords ? current.chords + ' ' : '') + chords.join(' ');
      current._chordCount = (current._chordCount || 0) + Math.max(chords.length, 1);
      if (!current.bars) current.bars = current._chordCount;
    });

    pushCurrent();
    return sections.length ? sections : defaultChart();
  }

  function chartToText(sections) {
    return (sections || []).map(function (s) {
      return [s.label || 'Section', s.bars || 4, s.chords || '', s.energy || ''].join(' | ').replace(/\s+\|\s+$/, '');
    }).join('\n');
  }

  function buildTimeline(sections, bpm, timeSig) {
    var t = 0;
    return (sections || []).map(function (s, i) {
      var dur = sectionSeconds(s.bars, s.repeats, bpm, timeSig);
      var row = {
        label: s.label || ('Section ' + (i + 1)),
        bars: s.bars || 4,
        repeats: s.repeats || 1,
        chords: s.chords || '',
        energy: s.energy || '',
        start_seconds: t,
        end_seconds: t + dur,
        position: i
      };
      t += dur;
      return row;
    });
  }

  function localKey(kind, id) {
    return 'rs_' + kind + '_' + id;
  }

  function saveLocal(kind, id, data) {
    try { localStorage.setItem(localKey(kind, id), JSON.stringify(data)); } catch (e) {}
  }

  function loadLocal(kind, id) {
    try {
      var raw = localStorage.getItem(localKey(kind, id));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  global.RSChart = {
    KEYS: KEYS,
    normaliseKey: normaliseKey,
    transposeKey: transposeKey,
    semitonesBetween: semitonesBetween,
    signedSemitones: signedSemitones,
    parseChord: parseChord,
    transposeChord: transposeChord,
    transposeChordLine: transposeChordLine,
    beatsPerBar: beatsPerBar,
    secondsPerBar: secondsPerBar,
    sectionSeconds: sectionSeconds,
    encodeMeta: encodeMeta,
    decodeMeta: decodeMeta,
    parseChart: parseChart,
    chartToText: chartToText,
    defaultChart: defaultChart,
    buildTimeline: buildTimeline,
    saveLocal: saveLocal,
    loadLocal: loadLocal
  };
})(typeof window !== 'undefined' ? window : this);
