// Schema-aware helpers for song ideas, chart blueprints, and arrangements.
// Tries new columns first, then falls back to the original rehearsal schema.
(function (global) {
  'use strict';

  var schema = {
    checked: false,
    songExtras: false,
    arrExtras: false,
    slotExtras: false
  };

  async function probe() {
    if (schema.checked) return schema;
    schema.checked = true;
    // Do not SELECT optional columns until the migration is known to be
    // present. A missing-column request returns HTTP 400 and shows up as a
    // console error. Chart, range, and idea data already persist on the
    // original columns, so the studio stays usable either way.
    schema.songExtras = false;
    schema.arrExtras = false;
    schema.slotExtras = false;
    return schema;
  }

  async function fetchProbe(path) {
    try {
      var res = await fetch(SUPA_URL + '/rest/v1/' + path, { headers: sbHeaders });
      return res.ok;
    } catch (e) { return false; }
  }

  async function postFlexible(table, row, extras) {
    var payload = Object.assign({}, row, extras || {});
    var res = await sbPost(table, payload);
    if (res) return res;
    if (extras) return sbPost(table, row);
    return null;
  }

  async function patchFlexible(table, match, row, extras) {
    var payload = Object.assign({}, row, extras || {});
    var res = await sbPatch(table, match, payload);
    if (res) return res;
    if (extras) return sbPatch(table, match, row);
    return null;
  }

  function publicUrl(path) {
    return SUPA_URL + '/storage/v1/object/public/rehearsal-studio/' + path;
  }

  async function uploadAudio(path, file) {
    var res = await fetch(SUPA_URL + '/storage/v1/object/rehearsal-studio/' + path, {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: 'Bearer ' + SUPA_KEY,
        'Content-Type': file.type || 'audio/mpeg',
        'x-upsert': 'true'
      },
      body: file
    });
    if (!res.ok) throw new Error('Audio upload failed');
    return path;
  }

  function chartFromSong(song) {
    if (song && song.chart_json && Array.isArray(song.chart_json) && song.chart_json.length) {
      return song.chart_json;
    }
    var local = song && song.id ? RSChart.loadLocal('chart', song.id) : null;
    if (local && local.sections) return local.sections;
    if (song && song.lyrics) {
      var parsed = RSChart.parseChart(song.lyrics);
      if (parsed && parsed.length) return parsed;
    }
    return RSChart.defaultChart();
  }

  async function ingestSong(opts) {
    await probe();
    var title = (opts.title || '').trim();
    if (!title) throw new Error('Title is required');

    var key = RSChart.normaliseKey(opts.key || 'C');
    var bpm = parseInt(opts.bpm, 10) || 120;
    var timeSig = opts.timeSig || '4/4';
    var sections = (opts.sections && opts.sections.length) ? opts.sections : RSChart.parseChart(opts.chartText || '');
    var timeline = RSChart.buildTimeline(sections, bpm, timeSig);
    var duration = timeline.length ? timeline[timeline.length - 1].end_seconds : 0;
    var kind = opts.kind === 'idea' ? 'idea' : 'song';
    var intake = opts.intakeMode || (opts.audioFile ? 'audio' : 'chart');

    var songRow = {
      title: title,
      original_artist: opts.artist || (kind === 'idea' ? 'Calvary Hephzibah' : null),
      default_key: key,
      default_bpm: bpm,
      default_time_sig: timeSig,
      lyrics: opts.chartText || RSChart.chartToText(sections),
      tags: (opts.tags || (kind === 'idea' ? ['idea'] : [])).concat(
        opts.vocalRange ? ['range:' + opts.vocalRange] : []
      ),
      created_by: opts.createdBy || null,
      status: 'active'
    };
    var songExtras = {
      kind: kind,
      intake_mode: intake,
      vocal_range: opts.vocalRange || null,
      chart_json: sections
    };
    var songs = await postFlexible('rs_songs', songRow, schema.songExtras ? songExtras : null);
    if (!songs || !songs[0]) throw new Error('Could not save the song');
    var song = songs[0];
    RSChart.saveLocal('chart', song.id, {
      sections: sections,
      vocalRange: opts.vocalRange || '',
      kind: kind,
      intakeMode: intake
    });

    var audioPath = null;
    var refRow = {
      song_id: song.id,
      source_type: intake === 'audio' || opts.audioFile ? (kind === 'idea' ? 'idea' : 'audio') : (kind === 'idea' ? 'idea' : 'chart'),
      source_url: opts.audioFile ? opts.audioFile.name : (kind === 'idea' ? 'Song idea' : 'Chord chart'),
      duration_seconds: duration,
      detected_key: key,
      detected_bpm: bpm,
      status: 'ready',
      created_by: opts.createdBy || null
    };
    var refs = await sbPost('rs_references', refRow);
    if (!refs || !refs[0]) throw new Error('Could not save the song blueprint');
    var reference = refs[0];

    if (opts.audioFile) {
      audioPath = 'references/' + reference.id + '/reference.mp3';
      try {
        await uploadAudio(audioPath, opts.audioFile);
        await sbPatch('rs_references', 'id=eq.' + reference.id, { audio_path: audioPath });
        reference.audio_path = audioPath;
      } catch (e) {
        console.warn('Audio upload skipped', e);
      }
    }

    var sectionRows = timeline.map(function (s) {
      return {
        reference_id: reference.id,
        label: s.label,
        start_seconds: s.start_seconds,
        end_seconds: s.end_seconds,
        position: s.position,
        notes: RSChart.encodeMeta({
          bars: s.bars,
          repeats: s.repeats,
          chords: s.chords,
          energy: s.energy
        })
      };
    });
    var savedSections = await sbPost('rs_sections', sectionRows);
    if (!savedSections) throw new Error('Could not save sections');

    var arrRow = {
      song_id: song.id,
      reference_id: reference.id,
      name: opts.arrangementName || (title + ' v1'),
      version: 1,
      key: key,
      bpm: bpm,
      status: 'draft',
      created_by: opts.createdBy || null
    };
    var arrExtras = {
      playback_mode: opts.audioFile && intake === 'stems' ? 'stems' : 'synth',
      vocal_range: opts.vocalRange || null
    };
    var arrs = await postFlexible('rs_arrangements', arrRow, schema.arrExtras ? arrExtras : null);
    if (!arrs || !arrs[0]) throw new Error('Could not create the arrangement');
    var arrangement = arrs[0];

    var slotRows = savedSections.map(function (sec, i) {
      var meta = timeline[i] || {};
      var row = {
        arrangement_id: arrangement.id,
        section_id: sec.id,
        position: i,
        notes: meta.energy || null
      };
      if (schema.slotExtras) {
        row.label = meta.label;
        row.bars = meta.bars;
        row.repeats = meta.repeats;
        row.chords = meta.chords;
        row.energy_note = meta.energy || null;
      }
      return row;
    });
    await sbPost('rs_arrangement_sections', slotRows);

    return { song: song, reference: reference, arrangement: arrangement, sections: savedSections };
  }

  async function loadBundle(arrId) {
    await probe();
    var arrs = await sbFetch('rs_arrangements?id=eq.' + arrId);
    if (!arrs || !arrs[0]) return null;
    var arrangement = arrs[0];
    var songs = await sbFetch('rs_songs?id=eq.' + arrangement.song_id);
    var song = (songs && songs[0]) || null;
    var reference = null;
    var sections = [];
    var stems = [];
    if (arrangement.reference_id) {
      var refs = await sbFetch('rs_references?id=eq.' + arrangement.reference_id);
      reference = (refs && refs[0]) || null;
      if (reference) {
        sections = await sbFetch('rs_sections?reference_id=eq.' + reference.id + '&order=position.asc') || [];
        stems = await sbFetch('rs_stems?reference_id=eq.' + reference.id) || [];
      }
    }
    var slots = await sbFetch('rs_arrangement_sections?arrangement_id=eq.' + arrId + '&order=position.asc') || [];
    var local = song ? RSChart.loadLocal('chart', song.id) : null;
    var chart = chartFromSong(song);
    return {
      arrangement: arrangement,
      song: song,
      reference: reference,
      sections: sections,
      stems: stems,
      slots: slots,
      chart: chart,
      local: local,
      schema: schema,
      hasStems: (stems || []).length > 0
    };
  }

  function slotView(bundle) {
    var byId = {};
    (bundle.sections || []).forEach(function (s) { byId[s.id] = s; });
    var chart = bundle.chart || [];
    return (bundle.slots || []).map(function (slot, i) {
      var chop = byId[slot.section_id] || {};
      var meta = RSChart.decodeMeta(chop.notes);
      var chartSec = chart[i] || {};
      return {
        id: slot.id,
        section_id: slot.section_id,
        position: slot.position,
        label: slot.label || chop.label || chartSec.label || ('Section ' + (i + 1)),
        notes: slot.notes || '',
        bars: slot.bars || meta.bars || chartSec.bars || 4,
        repeats: slot.repeats || meta.repeats || chartSec.repeats || 1,
        chords: slot.chords || meta.chords || chartSec.chords || '',
        energy: slot.energy_note || meta.energy || slot.notes || chartSec.energy || '',
        start_seconds: chop.start_seconds != null ? Number(chop.start_seconds) : 0,
        end_seconds: chop.end_seconds != null ? Number(chop.end_seconds) : 0
      };
    }).filter(function (s) { return s.end_seconds > s.start_seconds || s.bars; });
  }

  global.RSStore = {
    probe: probe,
    schema: schema,
    ingestSong: ingestSong,
    loadBundle: loadBundle,
    slotView: slotView,
    publicUrl: publicUrl,
    chartFromSong: chartFromSong,
    postFlexible: postFlexible,
    patchFlexible: patchFlexible
  };
})(typeof window !== 'undefined' ? window : this);
