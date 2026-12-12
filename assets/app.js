/* ============================================================
   استوديو مصطفي — الواجهة
   فكرة ← سكريبت (قابل للتعديل) ← صوت
   ============================================================ */

(function () {
  'use strict';

  var CFG = window.SITE_CONFIG;

  /* ---------- بيانات ---------- */

  var VOICES = [
    { id: 'Kore',          ar: 'كوري',        tag: 'رصين' },
    { id: 'Zephyr',        ar: 'زفير',        tag: 'مشرق' },
    { id: 'Puck',          ar: 'باك',         tag: 'مرح' },
    { id: 'Charon',        ar: 'كارون',       tag: 'معلوماتي' },
    { id: 'Fenrir',        ar: 'فنرير',       tag: 'متحمس' },
    { id: 'Leda',          ar: 'ليدا',        tag: 'شبابي' },
    { id: 'Orus',          ar: 'أوروس',       tag: 'واثق' },
    { id: 'Aoede',         ar: 'إيدي',        tag: 'منعش' },
    { id: 'Callirrhoe',    ar: 'كاليوري',     tag: 'هادي' },
    { id: 'Autonoe',       ar: 'أوتونوي',     tag: 'مشرق' },
    { id: 'Enceladus',     ar: 'إنسيلادوس',   tag: 'مهموس' },
    { id: 'Iapetus',       ar: 'يابيتوس',     tag: 'واضح' },
    { id: 'Umbriel',       ar: 'أومبريل',     tag: 'هادي' },
    { id: 'Algieba',       ar: 'ألجيبا',      tag: 'ناعم' },
    { id: 'Despina',       ar: 'ديسبينا',     tag: 'ناعم' },
    { id: 'Erinome',       ar: 'إرينومي',     tag: 'واضح' },
    { id: 'Algenib',       ar: 'ألجنيب',      tag: 'أجش' },
    { id: 'Rasalgethi',    ar: 'راس الجاثي',  tag: 'معلوماتي' },
    { id: 'Laomedeia',     ar: 'لاوميديا',    tag: 'مرح' },
    { id: 'Achernar',      ar: 'أكرنار',      tag: 'ناعم' },
    { id: 'Alnilam',       ar: 'النظام',      tag: 'رصين' },
    { id: 'Schedar',       ar: 'شيدار',       tag: 'متوازن' },
    { id: 'Gacrux',        ar: 'جاكروكس',     tag: 'ناضج' },
    { id: 'Pulcherrima',   ar: 'بولشريما',    tag: 'جسور' },
    { id: 'Achird',        ar: 'أشيرد',       tag: 'ودود' },
    { id: 'Zubenelgenubi', ar: 'زوبين',       tag: 'عفوي' },
    { id: 'Vindemiatrix',  ar: 'فينديمياتريكس', tag: 'رقيق' },
    { id: 'Sadachbia',     ar: 'ساداكبيا',    tag: 'حيوي' },
    { id: 'Sadaltager',    ar: 'سادالتاجر',   tag: 'موسوعي' },
    { id: 'Sulafat',       ar: 'سولافات',     tag: 'دافي' }
  ];

  var DIALECTS = [
    { id: 'eg', label: 'مصري',  style: 'باللهجة المصرية القاهرية', name: 'المصرية' },
    { id: 'sa', label: 'سعودي', style: 'باللهجة السعودية', name: 'السعودية' },
    { id: 'sh', label: 'شامي',  style: 'باللهجة الشامية السورية', name: 'الشامية' },
    { id: 'gl', label: 'خليجي', style: 'باللهجة الخليجية', name: 'الخليجية' },
    { id: 'mo', label: 'مغربي', style: 'باللهجة المغربية', name: 'المغربية' },
    { id: 'iq', label: 'عراقي', style: 'باللهجة العراقية', name: 'العراقية' },
    { id: 'ms', label: 'فصحى',  style: 'بالعربية الفصحى', name: 'الفصحى' }
  ];

  var STYLES = [
    { id: 'natural',  label: 'طبيعي',  style: '' },
    { id: 'energy',   label: 'حماسي',  style: 'حماسي وطاقة عالية' },
    { id: 'calm',     label: 'هادي',   style: 'هادئ وواثق' },
    { id: 'sad',      label: 'حزين',   style: 'حزين ومتأثر' },
    { id: 'news',     label: 'خبري',   style: 'نبرة مذيع أخبار رسمية' },
    { id: 'friendly', label: 'ودود',   style: 'ودود وقريب من المستمع' },
    { id: 'fast',     label: 'سريع',   style: 'سريع في الكلام' },
    { id: 'slow',     label: 'بطيء',   style: 'بطيء وواضح في الكلام' }
  ];

  var LENGTHS = [
    { id: 'short',  label: '٣٠ ثانية', words: 'من ٤٥ لـ ٦٥ كلمة' },
    { id: 'medium', label: 'دقيقة',     words: 'من ١٢٠ لـ ١٦٠ كلمة' },
    { id: 'long',   label: 'دقيقتين',   words: 'من ٢٤٠ لـ ٣٢٠ كلمة' }
  ];

  var SAMPLE_TEXT = 'في قلب الصحرا، كان فيه سر مستخبي من آلاف السنين. واحد بس عرف يوصله، ومن يومها مفيش حاجة زي ما كانت.';

  /* ---------- حالة ---------- */

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('ms_' + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ms_' + k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('ms_' + k); } catch (e) {} }
  };

  var state = {
    voice: store.get('voice', 'Kore'),
    dialect: store.get('dialect', 'eg'),
    style: store.get('style', 'natural'),
    extra: store.get('extra', ''),
    length: store.get('length', 'medium'),
    model: store.get('model', CFG.defaultModel),
    ownKey: store.get('key', ''),
    device: (function () {
      var d = store.get('device');
      if (!d) {
        d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
          : 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        store.set('device', d);
      }
      return d;
    })(),
    plan: 'free',
    planExpires: null,
    limits: { free: { audio: 2, script: 15 }, pro: { audio: 4, script: 100 } },
    lastWav: null,
    busy: false,
    abort: null,
    timer: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var elIdea = $('idea'), elText = $('text'), elCount = $('count'), elGo = $('go');
  var elStatus = $('status'), elQuota = $('quota'), elResult = $('result');
  var elPlayer = $('player'), elDownload = $('download'), elMeta = $('meta');
  var elVoices = $('voices'), elDialects = $('dialects'), elStyles = $('styles');
  var elLengths = $('lengths'), elExtra = $('styleExtra'), elModel = $('model');
  var elKey = $('ownKey'), elKeyState = $('keyState'), elNote = $('scriptNote');
  var elMakeScript = $('makeScript');

  /* ---------- بناء ---------- */

  function applyBrand() {
    var name = CFG.siteName || 'استوديو مصطفي';
    document.title = name;
    var h1 = $('siteName');
    if (h1) h1.textContent = name;
    var tag = $('tagline');
    if (tag && CFG.tagline) tag.textContent = CFG.tagline;
  }

  function buildVoices() {
    elVoices.innerHTML = '';
    VOICES.forEach(function (v) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'voice';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v.id === state.voice));
      b.dataset.id = v.id;
      b.innerHTML = '<span class="vname">' + v.ar + ' <span class="vtag">· ' + v.tag + '</span></span>' +
                    '<span class="vid">' + v.id + '</span>';
      b.addEventListener('click', function () {
        state.voice = v.id;
        store.set('voice', v.id);
        Array.prototype.forEach.call(elVoices.children, function (c) {
          c.setAttribute('aria-checked', String(c.dataset.id === state.voice));
        });
      });
      elVoices.appendChild(b);
    });
  }

  function buildChips(container, items, getSel, onPick) {
    container.innerHTML = '';
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = it.label;
      b.dataset.id = it.id;
      b.setAttribute('aria-pressed', String(it.id === getSel()));
      b.addEventListener('click', function () {
        onPick(it.id);
        Array.prototype.forEach.call(container.children, function (c) {
          c.setAttribute('aria-pressed', String(c.dataset.id === getSel()));
        });
      });
      container.appendChild(b);
    });
  }

  /* ---------- مساعدات ---------- */

  function dialectObj() {
    return DIALECTS.filter(function (x) { return x.id === state.dialect; })[0] || DIALECTS[0];
  }
  function styleObj() {
    return STYLES.filter(function (x) { return x.id === state.style; })[0] || STYLES[0];
  }
  function lengthObj() {
    return LENGTHS.filter(function (x) { return x.id === state.length; })[0] || LENGTHS[1];
  }
  function styleString() {
    var s = styleObj(), parts = [];
    if (s.style) parts.push(s.style);
    if (state.extra.trim()) parts.push(state.extra.trim());
    parts.push(dialectObj().style);
    return parts.join('، ');
  }

  function splitText(text, max) {
    var clean = text.replace(/\r/g, '').trim();
    if (clean.length <= max) return [clean];
    var sentences = clean.split(/(?<=[.!?؟…؛\n])\s+/);
    var out = [], buf = '';
    sentences.forEach(function (s) {
      if (!s) return;
      if ((buf + ' ' + s).trim().length > max && buf) { out.push(buf.trim()); buf = s; }
      else { buf = (buf ? buf + ' ' : '') + s; }
    });
    if (buf.trim()) out.push(buf.trim());
    var final = [];
    out.forEach(function (chunk) {
      if (chunk.length <= max) { final.push(chunk); return; }
      var words = chunk.split(/\s+/), cur = '';
      words.forEach(function (w) {
        if ((cur + ' ' + w).trim().length > max && cur) { final.push(cur.trim()); cur = w; }
        else { cur = (cur ? cur + ' ' : '') + w; }
      });
      if (cur.trim()) final.push(cur.trim());
    });
    return final;
  }

  function b64ToBytes(b64) {
    var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function wavFromPcm(chunks, sampleRate) {
    var total = 0, i;
    for (i = 0; i < chunks.length; i++) total += chunks[i].length;
    var buf = new ArrayBuffer(44 + total), view = new DataView(buf);
    var str = function (off, s) { for (var j = 0; j < s.length; j++) view.setUint8(off + j, s.charCodeAt(j)); };
    str(0, 'RIFF'); view.setUint32(4, 36 + total, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, total, true);
    var u8 = new Uint8Array(buf), offset = 44;
    for (i = 0; i < chunks.length; i++) { u8.set(chunks[i], offset); offset += chunks[i].length; }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function extractAudio(json) {
    if (json && json.output_audio && json.output_audio.data) return json.output_audio.data;
    var steps = (json && json.steps) || [];
    for (var i = steps.length - 1; i >= 0; i--) {
      var content = steps[i].content || [];
      for (var j = content.length - 1; j >= 0; j--) {
        var c = content[j];
        if (c && typeof c.data === 'string' && c.data.length > 100) return c.data;
      }
    }
    return null;
  }

  function extractText(json) {
    if (!json) return '';
    if (json.script) return json.script;
    var cands = json.candidates || [];
    if (cands.length && cands[0].content && cands[0].content.parts) {
      return cands[0].content.parts.map(function (p) { return p.thought ? '' : (p.text || ''); }).join('').trim();
    }
    if (json.steps) {
      var out = '';
      json.steps.forEach(function (s) {
        (s.content || []).forEach(function (c) {
          if (c && c.type === 'text' && typeof c.text === 'string') out += c.text;
        });
      });
      return out.trim();
    }
    return '';
  }

  function errText(payload, status) {
    if (payload) {
      if (payload.error && payload.error.message) return payload.error.message;
      if (payload.message) return payload.message;
    }
    return 'خطأ من السيرفر (كود ' + status + ')';
  }

  function friendly(msg, status) {
    if (status === 429) return 'خلص حدّك المجاني النهاردة. تقدر تكمل حالًا بمفتاحك الخاص من تحت.';
    if (status === 401 || status === 403) return 'المفتاح مش مقبول عند جوجل. اتأكد من المفتاح أو اعمله جديد من AI Studio.';
    if (status === 404) return 'الموديل مش متاح على المفتاح ده. جرّب موديل تاني من الإعدادات المتقدمة.';
    if (status >= 500) return 'السيرفر واقع دلوقتي. جرّب تاني بعد شوية.';
    return msg;
  }

  function setStatus(text, kind) {
    elStatus.textContent = text || '';
    elStatus.className = 'status' + (kind ? ' ' + kind : '');
  }

  function tick(start) {
    var s = Math.floor((Date.now() - start) / 1000);
    return s < 60 ? s + ' ثانية' : Math.floor(s / 60) + ' دقيقة ' + (s % 60) + ' ث';
  }

  /* ---------- السكريبت ---------- */

  function scriptPrompt() {
    var d = dialectObj(), s = styleObj(), l = lengthObj();
    var sys = 'انت كاتب سكريبتات محترف للفيديوهات القصيرة بالعربي. ' +
      'تكتب نص جاهز للقراءة الصوتية: من غير عناوين ولا رموز تنسيق (زي # و* و-) ولا إيموجي ولا تعليقات ولا أسماء متحدثين، ' + 'لكن استخدم علامات الترقيم العادية (نقطة وفاصلة وعلامة استفهام) عشان القراءة تطلع طبيعية. ' +
      'جمل قصيرة، إيقاع سريع، بداية تشد المستمع من أول كلمة، ونهاية فيها لمسة. ' +
      'اكتب باللهجة ' + d.name + ' فقط، وبأسلوب ' + (s.style || 'طبيعي') + '. ' +
      'الطول المطلوب: ' + l.words + '. رجّع النص بس، من غير أي كلام زيادة.';
    var user = 'الفكرة: ' + elIdea.value.trim();
    return { sys: sys, user: user };
  }

  function insertScript(script, mode) {
    var current = elText.value.trim();
    if (!current || mode === 'replace') {
      elText.value = script;
    } else {
      elText.value = current + '\n\n' + script;
    }
    updateCount();
  }

  function offerScript(script) {
    elNote.classList.remove('hidden');
    elNote.innerHTML = '';
    var span = document.createElement('span');
    span.textContent = 'فيه نص مكتوب في خانة السكريبت. أعمل إيه في السكريبت الجديد؟';
    elNote.appendChild(span);
    var mk = function (label, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.addEventListener('click', function () { fn(); elNote.classList.add('hidden'); });
      elNote.appendChild(b);
    };
    mk('استبدله', function () { insertScript(script, 'replace'); });
    mk('ضيفه تحت', function () { insertScript(script, 'append'); });
    mk('سيبه', function () {});
    window.__pendingScript = script;
  }

  function makeScript() {
    var idea = elIdea.value.trim();
    if (!idea) { elIdea.focus(); setStatus('اكتب الفكرة الأول في خانة ١.', 'error'); return; }
    if (state.busy) return;

    var p = scriptPrompt();
    state.busy = true;
    elMakeScript.disabled = true;
    elMakeScript.textContent = 'بيكتب…';
    var started = Date.now();
    setStatus('بيكتب السكريبت… 0 ثانية', 'working');
    state.timer = setInterval(function () {
      setStatus('بيكتب السكريبت… ' + tick(started), 'working');
    }, 1000);

    var req;
    if (state.ownKey) {
      req = fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': state.ownKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: p.sys }] },
          contents: [{ parts: [{ text: p.user }] }],
          generationConfig: { temperature: 0.95, maxOutputTokens: 1200 }
        })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); });
    } else {
      req = fetch(CFG.proxyUrl.replace(/\/$/, '') + '/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: idea, dialect: state.dialect, style: styleObj().style, length: state.length, device: state.device })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); });
    }

    req.then(function (r) {
      if (!r.ok) throw new Error(friendly(errText(r.json, r.status), r.status));
      var script = extractText(r.json);
      if (!script) throw new Error('مفيش سكريبت رجع. جرّب فكرة أوضح.');
      if (elText.value.trim()) offerScript(script);
      else { insertScript(script, 'replace'); setStatus('السكريبت جاهز — عدّل فيه براحتك وبعدين حوّله صوت.', 'done'); }
      if (!elText.value.trim()) setStatus('السكريبت جاهز.', 'done');
    }).catch(function (err) {
      setStatus((err && err.message) || 'حصلت مشكلة في كتابة السكريبت.', 'error');
    }).then(function () {
      state.busy = false;
      clearInterval(state.timer);
      elMakeScript.disabled = false;
      elMakeScript.textContent = 'اكتب السكريبت';
    });
  }

  /* ---------- الصوت ---------- */

  function requestBody(text) {
    return {
      model: state.model,
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text: text,
          annotations: styleString() ? [{ type: 'speech_metadata', style: styleString() }] : []
        }]
      }],
      response_format: { type: 'audio', mime_type: 'audio/l16', sample_rate: 24000 },
      generation_config: { speech_config: [{ voice: state.voice }] }
    };
  }

  function callDirect(text, signal) {
    return fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      signal: signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': state.ownKey },
      body: JSON.stringify(requestBody(text))
    }).then(function (res) {
      return res.json().then(function (j) { return { ok: res.ok, status: res.status, json: j, remaining: null }; });
    });
  }

  function callProxy(text, signal) {
    return fetch(CFG.proxyUrl.replace(/\/$/, '') + '/tts', {
      method: 'POST',
      signal: signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, voice: state.voice, style: styleString(), model: state.model, device: state.device })
    }).then(function (res) {
      var remaining = res.headers.get('x-mostafa-remaining');
      return res.json().then(function (j) { return { ok: res.ok, status: res.status, json: j, remaining: remaining }; });
    });
  }

  function generate() {
    if (state.busy) return;
    var text = elText.value.trim();
    var limit = maxChars();
    if (!text) { setStatus('مفيش نص. اكتب سكريبت أو استخدم خانة الفكرة.', 'error'); elText.focus(); return; }
    if (text.length > limit) { setStatus('النص طويل شوية (' + text.length + ' حرف). أقصى حاجة ' + limit + ' حرف.', 'error'); return; }
    if (!state.ownKey && !CFG.proxyUrl) { setStatus('الموقع لسه مش متظبط على السيرفر.', 'error'); return; }

    var chunks = splitText(text, state.ownKey ? 2000 : (state.plan === 'pro' ? 2500 : 1400));
    state.busy = true;
    state.abort = new AbortController();
    elGo.disabled = true;
    elGo.textContent = 'بيتولّد…';
    elResult.classList.add('hidden');
    var started = Date.now();
    setStatus('بيبدأ… 0 ثانية', 'working');
    state.timer = setInterval(function () {
      setStatus('بيتولّد… ' + tick(started), 'working');
    }, 1000);

    var pcm = [], chain = Promise.resolve();
    chunks.forEach(function (chunk, i) {
      chain = chain.then(function () {
        if (chunks.length > 1) {
          setStatus('بيتولّد الجزء ' + (i + 1) + ' من ' + chunks.length + '… ' + tick(started), 'working');
        }
        var call = state.ownKey ? callDirect(chunk, state.abort.signal) : callProxy(chunk, state.abort.signal);
        return call.then(function (r) {
          if (!r.ok) {
            var j = r.json || {};
            var code = j.code || '';
            var srv = j.message || (j.error && j.error.message) || '';
            var msg = (code === 'quota' || code === 'visitor_cap' || code === 'global_cap')
              ? (srv || 'خلص حد الصوت النهاردة. جرّب بكرة.')
              : friendly(srv || errText(j, r.status), r.status);
            var e = new Error(msg);
            e.status = r.status;
            throw e;
          }
          var b64 = extractAudio(r.json);
          if (!b64) throw new Error('جوجل رجّعت رد من غير صوت. جرّب نص أقصر أو صوت تاني.');
          pcm.push(b64ToBytes(b64));
          if (r.remaining !== null && r.remaining !== undefined) {
            elQuota.textContent = 'فاضلك النهاردة: ' + r.remaining + ' توليد صوت.';
          }
        });
      });
    });

    chain.then(function () {
      var blob = wavFromPcm(pcm, 24000);
      var url = URL.createObjectURL(blob);
      elPlayer.src = url;
      elDownload.href = url;
      elDownload.setAttribute('download', 'mostafa-studio-' + Date.now() + '.wav');
      var secs = (blob.size - 44) / 2 / 24000;
      elMeta.textContent = secs.toFixed(1) + ' ثانية · ' + Math.round(blob.size / 1024) + ' كيلو · اتولد في ' + tick(started);
      elResult.classList.remove('hidden');
      state.lastWav = blob;
      setStatus('تم. الصوت جاهز تحت.', 'done');
      if (state.plan === 'pro' && window.ProStudio) {
        window.ProStudio.save({
          blob: blob,
          text: elText.value.slice(0, 400),
          voice: state.voice,
          style: styleString(),
          seconds: secs
        }).then(function () { if (window.ProStudio.render) window.ProStudio.render(); });
      }
      elResult.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function (err) {
      if (err && err.name === 'AbortError') setStatus('اتلغى.', '');
      else setStatus((err && err.message) || 'حصلت مشكلة.', 'error');
    }).then(function () {
      state.busy = false;
      clearInterval(state.timer);
      elGo.disabled = false;
      elGo.textContent = 'حوّله صوت';
    });
  }

  /* ---------- ربط ---------- */

  function maxChars() {
    if (state.ownKey) return CFG.ownKeyMaxChars;
    return state.plan === 'pro' ? 6000 : CFG.maxChars;
  }

  function updateCount() {
    var max = maxChars();
    elText.maxLength = max;
    elCount.textContent = elText.value.length + ' / ' + max;
  }

  function keyState() {
    if (state.ownKey) {
      elKeyState.textContent = 'مفتاحك محفوظ على الجهاز ده. الاستخدام بقى من غير الحد اليومي.';
      elKey.value = state.ownKey;
    } else {
      elKeyState.textContent = 'مفيش مفتاح محفوظ — بتستخدم الخدمة المجانية.';
      elKey.value = '';
    }
    updateCount();
  }


  /* ---------- الاشتراك والمكتبة ---------- */

  function money(n) { return n + ' ' + ((CFG.subscription && CFG.subscription.currency) || 'ج.م'); }

  function renderPlan() {
    var sub = CFG.subscription || {};
    var priceEl = document.getElementById('priceLine');
    if (priceEl) priceEl.textContent = money(sub.price || 100) + ' / ' + (sub.days || 30) + ' يوم';

    var payText = document.getElementById('payText');
    if (payText) {
      if (sub.vodafoneCash) {
        payText.innerHTML = 'حوّل ' + money(sub.price || 100) + ' على فودافون كاش: <code>' + sub.vodafoneCash + '</code>' +
          (sub.payTo ? ' باسم ' + sub.payTo : '') +
          (sub.contact ? '<br>وبعد التحويل ابعت صورة التحويل على ' + sub.contact + '، وهيوصلك كود تفعيل.' : '');
      } else {
        payText.textContent = 'تفاصيل الدفع هتتضاف قريب. الكود اللي معاك تقدر تفعّله من هنا.';
      }
    }

    var perks = document.getElementById('perks');
    if (perks) {
      var f = state.limits.free, pr = state.limits.pro;
      perks.innerHTML =
        '<li><b>' + pr.audio + ' أصوات</b> في اليوم بدل ' + f.audio + '</li>' +
        '<li><b>' + pr.script + ' سكريبت</b> في اليوم بدل ' + f.script + '</li>' +
        '<li>سكريبت لحد <b>٥ دقايق</b> صوت</li>' +
        '<li><b>مكتبتك</b> محفوظة على جهازك</li>' +
        '<li>تنزيل <b>MP3</b> و WAV</li>';
    }

    var stateEl = document.getElementById('subState');
    var lib = document.getElementById('library');
    var mp3 = document.getElementById('mp3');
    var badge = document.querySelector('.pro-badge');

    if (state.plan === 'pro') {
      var until = state.planExpires ? new Date(state.planExpires) : null;
      var dstr = until ? until.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      if (stateEl) {
        stateEl.textContent = 'اشتراكك شغال لحد ' + dstr + '. عندك ' + state.limits.pro.audio + ' أصوات و' + state.limits.pro.script + ' سكريبت في اليوم.';
        stateEl.className = 'status done';
      }
      if (lib) lib.classList.remove('hidden');
      if (mp3) mp3.classList.remove('hidden');
      if (!badge) {
        var h1 = document.getElementById('siteName');
        if (h1) {
          var b = document.createElement('span');
          b.className = 'pro-badge';
          b.textContent = 'مشترك';
          h1.appendChild(b);
        }
      }
      lazyPro();
    } else {
      if (stateEl) {
        stateEl.textContent = 'انت على الخطة المجانية: ' + state.limits.free.audio + ' أصوات و' + state.limits.free.script + ' سكريبت في اليوم.';
        stateEl.className = 'status';
      }
      if (lib) lib.classList.add('hidden');
      if (mp3) mp3.classList.add('hidden');
      if (badge) badge.remove();
    }
    updateCount();
  }

  function loadPlan() {
    if (!CFG.proxyUrl) return Promise.resolve();
    return fetch(CFG.proxyUrl.replace(/\/$/, '') + '/plan?device=' + encodeURIComponent(state.device))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        state.plan = j && j.plan === 'pro' ? 'pro' : 'free';
        state.planExpires = j && j.expiresAt ? j.expiresAt : null;
        renderPlan();
      })
      .catch(function () { renderPlan(); });
  }

  function redeem() {
    var input = document.getElementById('codeInput');
    var btn = document.getElementById('redeemBtn');
    var stateEl = document.getElementById('subState');
    var code = (input.value || '').trim();
    if (!code) { input.focus(); return; }
    btn.disabled = true;
    btn.textContent = 'بيتفعّل…';
    fetch(CFG.proxyUrl.replace(/\/$/, '') + '/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, device: state.device })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); })
      .then(function (r) {
        if (!r.ok) throw new Error((r.json && r.json.message) || 'الكود مش مقبول.');
        input.value = '';
        state.plan = 'pro';
        state.planExpires = r.json.expiresAt;
        renderPlan();
        if (stateEl) { stateEl.textContent = 'تم التفعيل! استمتع بالمميزات.'; stateEl.className = 'status done'; }
      })
      .catch(function (err) {
        if (stateEl) { stateEl.textContent = err.message || 'حصلت مشكلة.'; stateEl.className = 'status error'; }
      })
      .then(function () { btn.disabled = false; btn.textContent = 'فعّل الكود'; });
  }

  function lazyPro() {
    if (window.ProStudio || lazyPro.loading) return;
    lazyPro.loading = true;
    var s = document.createElement('script');
    s.src = 'assets/pro.js';
    s.async = true;
    s.onload = function () {
      if (window.ProStudio && window.ProStudio.render) window.ProStudio.render();
    };
    document.head.appendChild(s);
  }

  function exportMp3() {
    var btn = document.getElementById('mp3');
    if (!state.lastWav) { setStatus('اعمل صوت الأول.', 'error'); return; }
    lazyPro();
    var start = function () {
      if (!window.ProStudio || !window.ProStudio.toMp3) { setStatus('جرّب تاني بعد لحظة.', 'error'); return; }
      btn.disabled = true; btn.textContent = 'بيتحوّل…';
      window.ProStudio.toMp3(state.lastWav, function (err, blob) {
        btn.disabled = false; btn.textContent = 'نزّل MP3';
        if (err) { setStatus(err.message || 'MP3 مش متاح على المتصفح ده — استخدم WAV.', 'error'); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'mostafa-studio-' + Date.now() + '.mp3';
        document.body.appendChild(a); a.click(); a.remove();
        setStatus('تم تنزيل MP3.', 'done');
      });
    };
    if (window.ProStudio) start();
    else {
      var t = setInterval(function () {
        if (window.ProStudio) { clearInterval(t); start(); }
      }, 150);
      setTimeout(function () { clearInterval(t); }, 8000);
    }
  }

  function initPlan() {
    renderPlan();
    loadPlan();
    var btn = document.getElementById('redeemBtn');
    if (btn) btn.addEventListener('click', redeem);
    var code = document.getElementById('codeInput');
    if (code) code.addEventListener('keydown', function (e) { if (e.key === 'Enter') redeem(); });
    var mp3 = document.getElementById('mp3');
    if (mp3) mp3.addEventListener('click', exportMp3);
  }


  /* ---------- الصور ---------- */

  var ASPECTS = [
    { id: '1:1', label: 'مربع' },
    { id: '9:16', label: 'طولي' },
    { id: '16:9', label: 'عريض' }
  ];
  var aspect = '1:1';

  function initImages(limits) {
    var section = document.getElementById('imageGen');
    if (!section) return;
    var freeOn = limits && Number(limits.free) > 0;
    var proOn = limits && Number(limits.pro) > 0;
    if (!freeOn && !proOn) return; // مقفول لحد ما الحدود تتظبط
    section.classList.remove('hidden');

    var box = document.getElementById('aspects');
    ASPECTS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = a.label;
      b.setAttribute('aria-pressed', String(a.id === aspect));
      b.addEventListener('click', function () {
        aspect = a.id;
        Array.prototype.forEach.call(box.children, function (c) {
          c.setAttribute('aria-pressed', String(c.dataset.id === aspect));
        });
      });
      b.dataset.id = a.id;
      box.appendChild(b);
    });

    var btn = document.getElementById('imgGo');
    btn.addEventListener('click', function () {
      var prompt = document.getElementById('imgPrompt').value.trim();
      var st = document.getElementById('imgStatus');
      if (!prompt) { st.textContent = 'اكتب وصف الصورة.'; st.className = 'status error'; return; }
      btn.disabled = true; btn.textContent = 'بيتولد…';
      st.textContent = 'بيتولد…'; st.className = 'status working';
      fetch(CFG.proxyUrl.replace(/\/$/, '') + '/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt, aspect: aspect, device: state.device })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); })
        .then(function (r) {
          if (!r.ok || !r.json.data) {
            throw new Error(r.status === 429
              ? 'حد الصور خلص دلوقتي.'
              : (r.json.message || 'مش قادر أعمل الصورة دلوقتي.'));
          }
          var bin = atob(r.json.data), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          var blob = new Blob([arr], { type: r.json.mime || 'image/png' });
          var url = URL.createObjectURL(blob);
          document.getElementById('imgPreview').src = url;
          document.getElementById('imgDownload').href = url;
          document.getElementById('imgOut').classList.remove('hidden');
          st.textContent = 'الصورة جاهزة.';
          st.className = 'status done';
        })
        .catch(function (err) {
          st.textContent = err.message || 'حصلت مشكلة.';
          st.className = 'status error';
        })
        .then(function () { btn.disabled = false; btn.textContent = 'اعمل الصورة'; });
    });
  }

  function init() {
    applyBrand();
    buildVoices();
    buildChips(elDialects, DIALECTS, function () { return state.dialect; }, function (id) {
      state.dialect = id; store.set('dialect', id);
    });
    buildChips(elStyles, STYLES, function () { return state.style; }, function (id) {
      state.style = id; store.set('style', id);
    });
    buildChips(elLengths, LENGTHS, function () { return state.length; }, function (id) {
      state.length = id; store.set('length', id);
    });

    elExtra.value = state.extra;
    elModel.value = state.model;
    keyState();

    elText.addEventListener('input', updateCount);
    $('sample').addEventListener('click', function () {
      elText.value = SAMPLE_TEXT; updateCount(); elText.focus();
    });
    $('clear').addEventListener('click', function () {
      elText.value = ''; updateCount(); elText.focus();
    });
    elExtra.addEventListener('input', function () {
      state.extra = elExtra.value; store.set('extra', elExtra.value);
    });
    elModel.addEventListener('change', function () {
      state.model = elModel.value; store.set('model', elModel.value);
    });
    elMakeScript.addEventListener('click', makeScript);
    elGo.addEventListener('click', generate);
    $('again').addEventListener('click', function () {
      elText.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('saveKey').addEventListener('click', function () {
      var v = elKey.value.trim();
      if (!v) { elKeyState.textContent = 'الصق المفتاح الأول.'; return; }
      state.ownKey = v; store.set('key', v); keyState();
      setStatus('تمام، مفتاحك محفوظ على جهازك.', 'done');
    });
    $('forgetKey').addEventListener('click', function () {
      state.ownKey = ''; store.del('key'); keyState();
      setStatus('تمسح المفتاح.', '');
    });

    if (CFG.proxyUrl) {
      fetch(CFG.proxyUrl.replace(/\/$/, '') + '/health')
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.configured) elQuota.textContent = 'الخدمة المجانية لسه مش متظبطة على السيرفر.';
          else elQuota.textContent = 'مجانًا: ' + ((j.free && j.free.audio) || CFG.freePerDay) + ' أصوات في اليوم لكل زائر.';
          if (j.image) initImages(j.image);
          if (j.free && j.pro) {
            state.limits = {
              free: { audio: Number(j.free.audio) || 2, script: Number(j.free.script) || 15 },
              pro: { audio: Number(j.pro.audio) || 4, script: Number(j.pro.script) || 100 }
            };
            renderPlan();
          }
        })
        .catch(function () {});
    } else {
      elQuota.textContent = 'الخدمة المجانية لسه مش متظبطة.';
    }

    initPlan();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
