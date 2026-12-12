# استوديو مصطفي

استوديو تعليق صوتي عربي: تكتب الفكرة → بيطلع سكريبت قابل للتعديل → تحوّله صوت بلهجات وأصوات مختلفة.

- الصفحة: ثابتة على GitHub Pages (بدون أي بناء أو أدوات).
- السيرفر: Cloudflare Worker صغير بيخفي مفتاح Gemini وبيحسب حد يومي لكل زائر.
- مفيش أي حاجة مدفوعة: GitHub Pages مجاني، وCloudflare Workers + KV على الخطة المجانية، وGemini TTS على الطبقة المجانية.

## الملفات

```
index.html            الصفحة
assets/style.css      التنسيق
assets/app.js         كل المنطق (بدون مكتبات)
assets/config.js      اسم الموقع + رابط السيرفر + الحدود  ← المكان الوحيد لتغيير الاسم
assets/mostafa-*.webp الصورة (أحجام صغيرة)
worker/index.js       كود السيرفر الوسيط
worker/wrangler.toml  إعدادات النشر
```

## تغيير اسم الموقع

من `assets/config.js` فقط: `siteName`.

## نشر الصفحة (GitHub Pages)

1. ارفع الملفات على ريبو `albaraka-shop-inv.github.io` في الفرع `main`.
2. Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`.
3. الرابط: https://albaraka-shop-inv.github.io/

## نشر السيرفر (Cloudflare Worker)

```bash
cd worker
npx wrangler kv namespace create RATE          # انسخ الـ id وحطه في wrangler.toml
cat key.txt | npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

المتغيرات في `wrangler.toml`:

| المتغير | المعنى |
| --- | --- |
| `PER_VISITOR_DAILY` | حد الصوت لكل زائر في اليوم (10) |
| `GLOBAL_DAILY` | حد الصوت للموقع كله في اليوم (250) |
| `SCRIPT_PER_VISITOR` | حد كتابة السكريبت لكل زائر (15) |
| `SCRIPT_GLOBAL` | حد السكريبت للموقع كله (400) |
| `ALLOWED_ORIGINS` | أصل الصفحة المسموح له يستدعي السيرفر |
| `IP_SALT` | نص سرّي لتشفير IP |

**مفتاح Gemini عمره ما بيتحط في أي ملف بيوصل للمتصفح.** مكانه الوحيد: Cloudflare secret اسمه `GEMINI_API_KEY`.

## الحدود المجانية اللي بنعتمد عليها

- Gemini 3.8 Flash TTS: الطبقة المجانية ببلاش للمدخلات والمخرجات، وجوجل بتستخدم المحتوى لتحسين منتجاتها.
- Cloudflare Workers: 100,000 طلب في اليوم (الخطة المجانية).
- Cloudflare KV: 100,000 قراءة و1,000 كتابة في اليوم — كل طلب بيكتب مرتين، فالحد العملي حوالي 500 طلب يوميًا. عشان كده `GLOBAL_DAILY` = 250.

## المرحلة الجاية (مش مبنية هنا)

أكواد دعوة تفتح مدة، واشتراك ١٠٠ جنيه في الشهر: محتاجة جدول أكواد (D1 أو KV) وشاشة إدخال كود، وتفعيل يدوي من لوحة صغيرة بعد استلام فودافون كاش. السيرفر الحالي جاهز نضيف عليه `/redeem` من غير ما نلمس الصفحة.
