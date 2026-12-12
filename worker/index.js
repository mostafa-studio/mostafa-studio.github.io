/**
 * استوديو مصطفي — السيرفر الوسيط (Cloudflare Worker)
 *
 * المسارات:
 *   GET  /health                     حالة الخدمة والأسعار
 *   GET  /plan?device=…              هل الجهاز عليه اشتراك شغال
 *   POST /redeem                     { code, device } تفعيل كود
 *   POST /script                     { idea, dialect, style, length, device }
 *   POST /tts                        { text, voice, style, model, device }
 *   POST /admin/codes                { count, days }   (x-admin-key)
 *   GET  /admin/stats                                  (x-admin-key)
 *   GET  /admin/codes?limit=100                        (x-admin-key)
 *
 * Secrets: GEMINI_API_KEY, ADMIN_KEY, IP_SALT
 * Vars: PER_VISITOR_DAILY, GLOBAL_DAILY, SCRIPT_PER_VISITOR, SCRIPT_GLOBAL,
 *       PRO_AUDIO_DAILY, PRO_SCRIPT_DAILY, ALLOWED_ORIGINS
 * KV: RATE
 */

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash'];
const textUrl = (m) => 'https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent';

const PLAN_DAYS = 30;
const PRICE_EGP = 100;

const VOICES = new Set([
  'Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede',
  'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba',
  'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar',
  'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi',
  'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'
]);

const MODELS = new Set(['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']);

const IMAGE_MODEL = 'gemini-3.1-flash-image';
const IMAGE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/' + IMAGE_MODEL + ':generateContent';

const DIALECTS = {
  eg: 'المصرية القاهرية', sa: 'السعودية', sh: 'الشامية السورية', gl: 'الخليجية',
  mo: 'المغربية', iq: 'العراقية', ms: 'الفصحى'
};

const LENGTHS = {
  short: 'من ٤٥ لـ ٦٥ كلمة',
  medium: 'من ١٢٠ لـ ١٦٠ كلمة',
  long: 'من ٢٤٠ لـ ٣٢٠ كلمة',
  pro: 'من ٦٥٠ لـ ٨٠٠ كلمة (حوالي ٥ دقايق صوت)'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowed = (env.ALLOWED_ORIGINS || 'https://mostafa-studio.github.io')
      .split(',').map((s) => s.trim()).filter(Boolean);
    const origin = request.headers.get('Origin') || '';
    const allowOrigin = allowed.includes(origin) ? origin : allowed[0];

    const cors = {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type, x-admin-key',
      'Access-Control-Expose-Headers': 'x-mostafa-remaining, x-mostafa-plan',
      'Access-Control-Max-Age': '3600',
      'Vary': 'Origin'
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const cfg = {
      freeAudio: Number(env.PER_VISITOR_DAILY || 10),
      freeScript: Number(env.SCRIPT_PER_VISITOR || 15),
      freeGlobalAudio: Number(env.GLOBAL_DAILY || 250),
      freeGlobalScript: Number(env.SCRIPT_GLOBAL || 400),
      proAudio: Number(env.PRO_AUDIO_DAILY || 50),
      proScript: Number(env.PRO_SCRIPT_DAILY || 100),
      proGlobalAudio: Number(env.PRO_GLOBAL_AUDIO || 800),
      proGlobalScript: Number(env.PRO_GLOBAL_SCRIPT || 1200),
      imageFree: Number(env.IMAGE_FREE_DAILY || 0),
      imagePro: Number(env.IMAGE_PRO_DAILY || 0),
      imageGlobal: Number(env.IMAGE_GLOBAL_DAILY || 0)
    };

    if (url.pathname === '/health') {
      return json({
        ok: true,
        configured: Boolean(env.GEMINI_API_KEY),
        price: PRICE_EGP,
        planDays: PLAN_DAYS,
        free: { audio: cfg.freeAudio, script: cfg.freeScript, chars: 4000 },
        pro: { audio: cfg.proAudio, script: cfg.proScript, chars: 6000 },
        image: { free: cfg.imageFree, pro: cfg.imagePro, global: cfg.imageGlobal }
      }, 200, cors);
    }

    /* ---------- الإدارة ---------- */

    if (url.pathname.startsWith('/admin/')) {
      if (!env.ADMIN_KEY || !sameSecret(request.headers.get('x-admin-key') || '', env.ADMIN_KEY)) {
        return json({ code: 'forbidden', message: 'المفتاح غلط.' }, 401, cors);
      }
      if (url.pathname === '/admin/codes' && request.method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch (e) {}
        const count = Math.min(Math.max(Number(body.count || 1), 1), 50);
        const days = Math.min(Math.max(Number(body.days || PLAN_DAYS), 1), 365);
        const codes = [];
        for (let i = 0; i < count; i++) {
          const code = makeCode();
          await env.RATE.put('code:' + code, JSON.stringify({
            code, days, status: 'unused', createdAt: new Date().toISOString()
          }));
          codes.push(code);
        }
        return json({ ok: true, codes, days }, 200, cors);
      }
      if (url.pathname === '/admin/codes' && request.method === 'GET') {
        const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 100), 1), 500);
        const list = await env.RATE.list({ prefix: 'code:', limit });
        const items = [];
        for (const k of list.keys) {
          const raw = await env.RATE.get(k.name);
          if (raw) items.push(JSON.parse(raw));
        }
        items.sort((a, b) => (b.usedAt || b.createdAt || '').localeCompare(a.usedAt || a.createdAt || ''));
        return json({ ok: true, items, truncated: Boolean(list.list_complete === false) }, 200, cors);
      }
      if (url.pathname === '/admin/stats') {
        const codes = await env.RATE.list({ prefix: 'code:', limit: 1000 });
        let used = 0, unused = 0;
        for (const k of codes.keys) {
          const raw = await env.RATE.get(k.name);
          if (!raw) continue;
          if (JSON.parse(raw).status === 'used') used++; else unused++;
        }
        const plans = await env.RATE.list({ prefix: 'plan:', limit: 1000 });
        const today = new Date().toISOString().slice(0, 10);
        return json({
          ok: true,
          codes: { total: used + unused, used, unused },
          plans: { devices: plans.keys.length },
          price: PRICE_EGP,
          planDays: PLAN_DAYS,
          today
        }, 200, cors);
      }
      return json({ code: 'not_found' }, 404, cors);
    }

    if (!env.GEMINI_API_KEY) {
      return json({ code: 'no_key', message: 'السيرفر لسه مش متظبط: مفتاح جوجل مش موجود.' }, 503, cors);
    }

    /* ---------- الاشتراك ---------- */

    if (url.pathname === '/plan' && request.method === 'GET') {
      const device = (url.searchParams.get('device') || '').slice(0, 80);
      const plan = await readPlan(env, device);
      return json(plan, 200, cors);
    }

    if (url.pathname === '/redeem' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ code: 'bad_json' }, 400, cors); }
      const code = normalizeCode(body.code || '');
      const device = (body.device || '').slice(0, 80);
      if (!code || code.length < 8) return json({ code: 'bad_code', message: 'الكود مش صحيح.' }, 400, cors);
      if (!device) return json({ code: 'no_device', message: 'محتاج المتصفح يبعت معرّف الجهاز.' }, 400, cors);

      const raw = await env.RATE.get('code:' + code);
      if (!raw) return json({ code: 'unknown', message: 'الكود مش موجود. اتأكد من الحروف.' }, 404, cors);
      const rec = JSON.parse(raw);
      if (rec.status === 'used') {
        return json({ code: 'used', message: 'الكود ده مستخدم قبل كده.' }, 409, cors);
      }

      const now = Date.now();
      const current = await readPlan(env, device);
      const base = current.plan === 'pro' ? Date.parse(current.expiresAt) : now;
      const expiresAt = new Date(Math.max(base, now) + rec.days * 86400000).toISOString();

      rec.status = 'used';
      rec.usedAt = new Date().toISOString();
      rec.device = await sha(device + '|' + (env.IP_SALT || 'mostafa'));
      await env.RATE.put('code:' + code, JSON.stringify(rec));
      await env.RATE.put('plan:' + device, expiresAt, {
        expirationTtl: Math.ceil((Date.parse(expiresAt) - now) / 1000) + 86400
      });

      return json({ ok: true, plan: 'pro', expiresAt, days: rec.days }, 200, cors);
    }

    /* ---------- التوليد ---------- */

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const ipHash = await sha(ip + '|' + (env.IP_SALT || 'mostafa'));

    if (url.pathname === '/script' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ code: 'bad_json' }, 400, cors); }

      const idea = typeof body.idea === 'string' ? body.idea.trim() : '';
      if (!idea) return json({ code: 'empty', message: 'الفكرة فاضية.' }, 400, cors);
      if (idea.length > 800) return json({ code: 'too_long', message: 'الفكرة طويلة.' }, 413, cors);

      const plan = await readPlan(env, (body.device || '').slice(0, 80));
      const isPro = plan.plan === 'pro';

      const dialect = DIALECTS[body.dialect] || DIALECTS.eg;
      const style = typeof body.style === 'string' && body.style ? body.style.slice(0, 120) : 'طبيعي';
      const lengthKey = isPro && body.length === 'pro' ? 'pro' : (LENGTHS[body.length] ? body.length : 'medium');
      const length = LENGTHS[lengthKey];

      const quota = isPro
        ? await takeQuota(env, 'ps', await sha('d|' + (body.device || '')), day, cfg.proScript, 'psg', cfg.proGlobalScript)
        : await takeQuota(env, 's', ipHash, day, cfg.freeScript, 'sg', cfg.freeGlobalScript);

      if (!quota.ok) {
        return json({
          code: quota.code,
          message: isPro
            ? 'خلص حدّك اليومي من السكريبتات (' + cfg.proScript + ').'
            : 'خلص حدّك اليومي من كتابة السكريبتات (' + cfg.freeScript + '). اشترك لو عايز أكتر.'
        }, 429, { ...cors, 'x-mostafa-remaining': '0' });
      }

      const sys = 'انت كاتب سكريبتات محترف للفيديوهات بالعربي. ' +
        'تكتب نص جاهز للقراءة الصوتية: من غير عناوين ولا رموز تنسيق (زي # و* و-) ولا إيموجي ولا تعليقات ولا أسماء متحدثين، ' +
        'لكن استخدم علامات الترقيم العادية (نقطة وفاصلة وعلامة استفهام) عشان القراءة تطلع طبيعية. ' +
        'جمل قصيرة، إيقاع سريع، بداية تشد المستمع من أول كلمة، ونهاية فيها لمسة. ' +
        'اكتب باللهجة ' + dialect + ' فقط، وبأسلوب ' + style + '. ' +
        'الطول المطلوب: ' + length + '. رجّع النص بس، من غير أي كلام زيادة.';

      const geminiBody = JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ parts: [{ text: 'الفكرة: ' + idea }] }],
        generationConfig: { temperature: 0.95, maxOutputTokens: lengthKey === 'pro' ? 4000 : 2000 }
      });

      let upstream = null, data = null, servedBy = null;
      for (const m of TEXT_MODELS) {
        try {
          upstream = await fetch(textUrl(m), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
            body: geminiBody
          });
        } catch (e) {
          upstream = null;
          continue;
        }
        try { data = await upstream.json(); } catch (e) { data = null; }
        if (upstream.ok) { servedBy = m; break; }
        if (upstream.status !== 503 && upstream.status !== 429 && upstream.status !== 404) break;
      }

      if (!upstream) return json({ code: 'upstream', message: 'مش قادر أوصل لجوجل دلوقتي.' }, 502, cors);

      if (!upstream.ok) {
        return json({
          code: 'gemini_error',
          message: (data && data.error && data.error.message) || 'جوجل رفضت الطلب.',
          status: upstream.status
        }, upstream.status, cors);
      }

      let script = '';
      const cands = (data && data.candidates) || [];
      if (cands[0] && cands[0].content && cands[0].content.parts) {
        script = cands[0].content.parts.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
      }
      if (!script) return json({ code: 'empty_result', message: 'مفيش سكريبت رجع. جرّب فكرة أوضح.' }, 502, cors);

      return json({ script, remaining: quota.remaining, plan: plan.plan, model: servedBy }, 200,
        { ...cors, 'x-mostafa-remaining': String(quota.remaining), 'x-mostafa-plan': plan.plan });
    }

    if (url.pathname === '/image' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ code: 'bad_json' }, 400, cors); }

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt) return json({ code: 'empty', message: 'الوصف فاضي.' }, 400, cors);
      if (prompt.length > 600) return json({ code: 'too_long', message: 'الوصف طويل.' }, 413, cors);

      const plan = await readPlan(env, (body.device || '').slice(0, 80));
      const isPro = plan.plan === 'pro';
      const limit = isPro ? cfg.imagePro : cfg.imageFree;

      if (!limit) {
        return json({
          code: 'image_off',
          message: 'توليد الصور مش متاح دلوقتي.'
        }, 503, cors);
      }

      const quota = isPro
        ? await takeQuota(env, 'pi', await sha('d|' + (body.device || '')), day, cfg.imagePro, 'pig', cfg.imageGlobal || 9999)
        : await takeQuota(env, 'i', ipHash, day, cfg.imageFree, 'ig', cfg.imageGlobal || 9999);

      if (!quota.ok) {
        return json({
          code: quota.code,
          message: isPro
            ? 'خلص حدّك اليومي من الصور (' + cfg.imagePro + ').'
            : 'خلص حدّك اليومي من الصور (' + cfg.imageFree + '). اشترك لو عايز أكتر.'
        }, 429, cors);
      }

      const aspect = ['1:1', '3:4', '4:3', '9:16', '16:9'].indexOf(body.aspect) >= 0 ? body.aspect : '1:1';
      let upstream;
      try {
        upstream = await fetch(IMAGE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } }
          })
        });
      } catch (e) {
        return json({ code: 'upstream', message: 'مش قادر أوصل لجوجل دلوقتي.' }, 502, cors);
      }

      let data;
      try { data = await upstream.json(); } catch (e) { data = null; }

      if (!upstream.ok) {
        return json({
          code: 'gemini_error',
          message: (data && data.error && data.error.message) || 'جوجل رفضت الطلب.',
          status: upstream.status
        }, upstream.status, cors);
      }

      const parts = (((data || {}).candidates || [])[0] || {}).content
        ? data.candidates[0].content.parts || [] : [];
      const img = parts.filter((p) => p.inlineData && p.inlineData.data)[0];
      if (!img) return json({ code: 'no_image', message: 'جوجل رجّعت رد من غير صورة. جرّب وصف تاني.' }, 502, cors);

      return json({
        ok: true,
        mime: img.inlineData.mimeType || 'image/png',
        data: img.inlineData.data,
        remaining: quota.remaining,
        plan: plan.plan
      }, 200, { ...cors, 'x-mostafa-remaining': String(quota.remaining), 'x-mostafa-plan': plan.plan });
    }

    if (url.pathname === '/tts' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (e) { return json({ code: 'bad_json' }, 400, cors); }

      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const voice = VOICES.has(body.voice) ? body.voice : 'Kore';
      const model = MODELS.has(body.model) ? body.model : 'gemini-3.8-flash-tts';
      const style = typeof body.style === 'string' ? body.style.slice(0, 300) : '';

      if (!text) return json({ code: 'empty', message: 'النص فاضي.' }, 400, cors);

      const plan = await readPlan(env, (body.device || '').slice(0, 80));
      const isPro = plan.plan === 'pro';
      const maxChunk = isPro ? 2600 : 1600;
      if (text.length > maxChunk) {
        return json({ code: 'too_long', message: 'الجزء ده أطول من المسموح.' }, 413, cors);
      }

      const quota = isPro
        ? await takeQuota(env, 'pv', await sha('d|' + (body.device || '')), day, cfg.proAudio, 'pvg', cfg.proGlobalAudio)
        : await takeQuota(env, 'v', ipHash, day, cfg.freeAudio, 'g', cfg.freeGlobalAudio);

      if (!quota.ok) {
        return json({
          code: quota.code,
          message: quota.code === 'global_cap'
            ? 'حصّة الصوت للموقع كله خلصت النهاردة. جرّب بكرة أو استخدم مفتاحك الخاص من تحت الصفحة.'
            : (isPro
              ? 'خلص حدّك اليومي (' + cfg.proAudio + ' أصوات).'
              : 'خلص حدّك المجاني النهاردة (' + cfg.freeAudio + ' أصوات). الاشتراك بيدي ' + cfg.proAudio + ' أصوات في اليوم.')
        }, 429, { ...cors, 'x-mostafa-remaining': '0' });
      }

      const payload = {
        model,
        input: [{
          type: 'user_input',
          content: [{
            type: 'text',
            text,
            annotations: style ? [{ type: 'speech_metadata', style }] : []
          }]
        }],
        response_format: { type: 'audio', mime_type: 'audio/l16', sample_rate: 24000 },
        generation_config: { speech_config: [{ voice }] }
      };

      let upstream;
      try {
        upstream = await fetch(GEMINI_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify(payload)
        });
      } catch (e) {
        return json({ code: 'upstream', message: 'مش قادر أوصل لجوجل دلوقتي.' }, 502, cors);
      }

      if (upstream.status === 429) {
        return json({
          code: 'quota',
          message: 'حصّة الصوت للموقع كله خلصت النهاردة. جرّب بكرة، أو استخدم مفتاحك الخاص من تحت الصفحة.'
        }, 429, { ...cors, 'x-mostafa-remaining': '0' });
      }

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          ...cors,
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'x-mostafa-remaining': String(quota.remaining),
          'x-mostafa-plan': plan.plan
        }
      });
    }

    return json({ code: 'not_found', message: 'مش موجود.' }, 404, cors);
  }
};

/* ---------- أدوات ---------- */

async function readPlan(env, device) {
  if (!device) return { plan: 'free', expiresAt: null };
  try {
    const raw = await env.RATE.get('plan:' + device);
    if (raw && Date.parse(raw) > Date.now()) return { plan: 'pro', expiresAt: raw };
  } catch (e) {}
  return { plan: 'free', expiresAt: null };
}

async function takeQuota(env, prefix, id, day, limit, globalPrefix, globalLimit) {
  const vKey = prefix + ':' + day + ':' + id;
  const gKey = globalPrefix + ':' + day;
  let used = 0, total = 0;
  try {
    const [v, g] = await Promise.all([env.RATE.get(vKey), env.RATE.get(gKey)]);
    used = Number(v || 0);
    total = Number(g || 0);
  } catch (e) {
    return { ok: true, remaining: limit };
  }
  if (used >= limit) return { ok: false, code: 'visitor_cap' };
  if (total >= globalLimit) return { ok: false, code: 'global_cap' };
  try {
    await Promise.all([
      env.RATE.put(vKey, String(used + 1), { expirationTtl: 90000 }),
      env.RATE.put(gKey, String(total + 1), { expirationTtl: 90000 })
    ]);
  } catch (e) {}
  return { ok: true, remaining: Math.max(0, limit - used - 1) };
}

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let s = '';
  for (let i = 0; i < 8; i++) s += alphabet[bytes[i] % alphabet.length];
  return 'MS-' + s.slice(0, 4) + '-' + s.slice(4);
}

function normalizeCode(input) {
  let s = String(input).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.startsWith('MS')) s = s.slice(2);
  if (s.length !== 8) return '';
  return 'MS-' + s.slice(0, 4) + '-' + s.slice(4);
}

function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

async function sha(str) {
  const data = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}
