/* 1207: 사진 미리보기 — Supabase 이미지 변환(유료, 월 100장 넘으면 1,000장당 $5) 안 씀
   올릴 때 작은 사진(긴 쪽 640px)을 '원본경로.t.jpg'로 같이 올려 두고, 목록에선 그걸 보여줌
   미리보기가 없는 예전 사진은 자동으로 원본을 보여줌 · 누르면 원본 · 크게 보기 화면은 안 건드림 */
(function(){
  const RX = /\/storage\/v1\/object\/public\/(live|chat)\//, NOT = /\.(mov|mp4|m4v|webm|3gp|pdf|heic|heif)(\?|$)/i, T = '.t.jpg';
  function fix(img){
    if (img.dataset.th || img.getAttribute('loading') !== 'lazy') return;
    const s = img.getAttribute('src') || ''; if (!RX.test(s) || NOT.test(s)) return;
    img.dataset.th = '1';
    if (s.split('?')[0].endsWith(T)) return;              // 이미 미리보기 주소(대화 사진) → 그대로
    img.addEventListener('error', () => { if (img.src !== s) img.src = s; }, {once: true});
    const [p, q] = s.split('?'); img.src = p + T + (q ? '?' + q : '');
  }
  const scan = n => { if (n.tagName === 'IMG') fix(n); if (n.querySelectorAll) n.querySelectorAll('img[loading="lazy"]').forEach(fix); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)))).observe(document.documentElement, {childList: true, subtree: true});

  // 작은 미리보기 만들기 (긴 쪽 640px, 화질 72%)
  async function make(f){
    try { if (!f || !/^image\//.test(f.type || '') || /gif/i.test(f.type)) return null;
      let bmp; try { bmp = await createImageBitmap(f, {imageOrientation: 'from-image'}); } catch(_) {
        bmp = await new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.src = u; }); }
      const k = Math.min(1, 640 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      try { bmp.close && bmp.close(); } catch(_){}
      return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.72)); } catch(_) { return null; } }
  // 원본을 올린 뒤 부르기: epThumbUp(sb, 'live', path, file) — 실패해도 원본엔 영향 없음
  window.epThumbUp = async (sb, bucket, path, f) => { try { const b = await make(f); if (b) await sb.storage.from(bucket).upload(path + T, b, {contentType: 'image/jpeg', cacheControl: '31536000', upsert: true}); } catch(_){} };
})();
