const { chromium } = require('playwright'); const fs = require('fs');
const dir = process.argv[2];
const T = {
  en: ['One health checklist for the whole family', 'Water · meals · steps · sleep · medicines', 'Free · English · हिन्दी · বাংলা'],
  hi: ['पूरे परिवार की सेहत की एक चेकलिस्ट', 'पानी · खाना · कदम · नींद · दवाइयाँ', 'मुफ़्त · हिन्दी · বাংলা · English'],
  bn: ['পুরো পরিবারের স্বাস্থ্যের একটাই চেকলিস্ট', 'জল · খাবার · হাঁটা · ঘুম · ওষুধ', 'বিনামূল্যে · বাংলা · हिन्दी · English'],
};
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 500 } });
 for (const [l, [h, sub, tag]] of Object.entries(T)) {
  const shot = fs.readFileSync(`${dir}/shots/${l}-01-today.png`).toString('base64');
  await p.setContent(`<!doctype html><html><body style="margin:0">
  <div style="width:1024px;height:500px;position:relative;overflow:hidden;font-family:'Noto Sans','Noto Sans Devanagari','Noto Sans Bengali',system-ui,sans-serif;background:linear-gradient(135deg,#0f9d6b 0%,#0b7a54 60%,#075c40 100%);color:#fff">
    <div style="position:absolute;right:-80px;top:-120px;width:420px;height:420px;border-radius:50%;background:rgba(255,255,255,.08)"></div>
    <div style="position:absolute;left:64px;top:92px;width:560px">
      <div style="font-size:64px;font-weight:800;letter-spacing:-1px">Fit<span style="color:#b8f5d8">ly</span></div>
      <div style="font-size:38px;font-weight:700;line-height:1.25;margin-top:14px">${h}</div>
      <div style="font-size:24px;opacity:.9;margin-top:18px">${sub}</div>
      <div style="display:inline-block;margin-top:26px;padding:10px 18px;border-radius:999px;background:rgba(255,255,255,.16);font-size:20px;font-weight:600">${tag}</div>
    </div>
    <div style="position:absolute;right:86px;top:40px;width:250px;height:444px;border-radius:34px;background:#111;padding:10px;box-shadow:0 20px 50px rgba(0,0,0,.35);transform:rotate(4deg)">
      <img src="data:image/png;base64,${shot}" style="width:250px;height:444px;border-radius:26px;object-fit:cover;object-position:top">
    </div>
  </div></body></html>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/shots/${l}-feature-graphic.png` });
 }
 await b.close(); })();
