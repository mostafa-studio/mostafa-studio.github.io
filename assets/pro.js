/* استوديو مصطفي — مميزات المشترك (بتتحمّل بس لما يبقى فيه اشتراك) */
(function () {
  'use strict';

  var DB_NAME = 'ms-studio';
  var STORE = 'clips';
  var dbp = null;

  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          d.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbp;
  }

  function tx(mode) {
    return db().then(function (d) {
      return d.transaction(STORE, mode).objectStore(STORE);
    });
  }

  function save(item) {
    return tx('readwrite').then(function (store) {
      return new Promise(function (resolve) {
        var rec = {
          id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          ts: Date.now(),
          text: item.text || '',
          voice: item.voice || '',
          style: item.style || '',
          seconds: item.seconds || 0,
          blob: item.blob
        };
        var r = store.put(rec);
        r.onsuccess = function () { resolve(rec); };
        r.onerror = function () { resolve(null); };
      });
    }).catch(function () { return null; });
  }

  function all() {
    return tx('readonly').then(function (store) {
      return new Promise(function (resolve) {
        var out = [];
        var req = store.openCursor();
        req.onsuccess = function (e) {
          var c = e.target.result;
          if (c) { out.push(c.value); c.continue(); } else { resolve(out); }
        };
        req.onerror = function () { resolve([]); };
      });
    }).catch(function () { return []; });
  }

  function remove(id) {
    return tx('readwrite').then(function (store) {
      return new Promise(function (resolve) {
        var r = store.delete(id);
        r.onsuccess = function () { resolve(true); };
        r.onerror = function () { resolve(false); };
      });
    }).catch(function () { return false; });
  }

  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }

  function render() {
    var box = document.getElementById('libraryList');
    if (!box) return;
    all().then(function (items) {
      items.sort(function (a, b) { return b.ts - a.ts; });
      box.innerHTML = '';
      if (!items.length) {
        var p = document.createElement('p');
        p.className = 'lib-empty';
        p.textContent = 'لسه مفيش حاجة. أول صوت تعمله هيظهر هنا.';
        box.appendChild(p);
        return;
      }
      items.slice(0, 50).forEach(function (it) {
        var el = document.createElement('div');
        el.className = 'lib-item';
        var url = URL.createObjectURL(it.blob);
        el.innerHTML =
          '<div class="lib-top"><span class="lib-title">' + (it.text || 'صوت').slice(0, 60) + '…</span>' +
          '<span class="lib-meta">' + fmtDate(it.ts) + ' · ' + (it.seconds ? it.seconds.toFixed(0) + 'ث' : '') + '</span></div>' +
          '<div class="lib-text">' + (it.voice || '') + '</div>' +
          '<div class="lib-actions">' +
          '<button data-act="play">شغّل</button>' +
          '<button data-act="dl">نزّل</button>' +
          '<button data-act="rm">امسح</button>' +
          '</div>';
        el.querySelector('[data-act="play"]').addEventListener('click', function () {
          var a = new Audio(url);
          a.play();
        });
        el.querySelector('[data-act="dl"]').addEventListener('click', function () {
          var link = document.createElement('a');
          link.href = url;
          link.download = 'mostafa-' + it.id + '.wav';
          link.click();
        });
        el.querySelector('[data-act="rm"]').addEventListener('click', function () {
          remove(it.id).then(function () { render(); });
        });
        box.appendChild(el);
      });
    });
  }

  /* ---------- MP3 ---------- */

  function wavToFloat(blob, cb) {
    blob.arrayBuffer().then(function (buf) {
      var view = new DataView(buf);
      if (view.getUint32(0, false) !== 0x52494646) { cb(new Error('الملف مش WAV صالح.')); return; }
      var offset = 12, sampleRate = 24000, bits = 16, channels = 1, dataStart = 44, dataLen = buf.byteLength - 44;
      while (offset + 8 <= buf.byteLength) {
        var id = String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
        var size = view.getUint32(offset + 4, true);
        if (id === 'fmt ') {
          channels = view.getUint16(offset + 10, true);
          sampleRate = view.getUint32(offset + 12, true);
          bits = view.getUint16(offset + 22, true);
        } else if (id === 'data') {
          dataStart = offset + 8;
          dataLen = size;
          break;
        }
        offset += 8 + size + (size % 2);
      }
      if (bits !== 16) { cb(new Error('الصيغة مش مدعومة للتحويل.')); return; }
      var frames = Math.floor(dataLen / (2 * channels));
      var out = new Float32Array(frames);
      for (var i = 0; i < frames; i++) {
        out[i] = view.getInt16(dataStart + i * 2 * channels, true) / 32768;
      }
      cb(null, { samples: out, sampleRate: sampleRate });
    }).catch(function (e) { cb(e); });
  }

  function toMp3(blob, done) {
    if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
      done(new Error('المتصفح ده مش بيدعم تحويل MP3 — نزّل WAV وهو شغال في أي حتة.'));
      return;
    }
    wavToFloat(blob, function (err, pcm) {
      if (err) { done(err); return; }
      var chunks = [];
      var enc;
      try {
        enc = new AudioEncoder({
          output: function (chunk) {
            var buf = new Uint8Array(chunk.byteLength);
            chunk.copyTo(buf);
            chunks.push(buf);
          },
          error: function (e) { done(e); }
        });
        enc.configure({ codec: 'mp3', sampleRate: pcm.sampleRate, numberOfChannels: 1, bitrate: 128000 });
      } catch (e) {
        done(new Error('المتصفح ده مش بيدعم تحويل MP3 — نزّل WAV.'));
        return;
      }

      var step = 4800, i = 0;
      function feed() {
        if (i >= pcm.samples.length) {
          enc.flush().then(function () {
            enc.close();
            done(null, new Blob(chunks, { type: 'audio/mpeg' }));
          }).catch(function (e) { done(e); });
          return;
        }
        var slice = pcm.samples.subarray(i, Math.min(i + step, pcm.samples.length));
        i += step;
        try {
          var ad = new AudioData({
            format: 'f32-planar',
            sampleRate: pcm.sampleRate,
            numberOfFrames: slice.length,
            numberOfChannels: 1,
            timestamp: 0,
            data: slice.slice()
          });
          enc.encode(ad);
          ad.close();
        } catch (e) {
          done(new Error('التحويل لـ MP3 فشل على المتصفح ده.'));
          return;
        }
        setTimeout(feed, 0);
      }
      feed();
    });
  }

  window.ProStudio = { save: save, render: render, toMp3: toMp3, list: all, remove: remove };

  if (document.readyState !== 'loading') render();
  else document.addEventListener('DOMContentLoaded', render);
})();
