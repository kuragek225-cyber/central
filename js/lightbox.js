/* ライトボックス(画像を暗い背景で大きく表示する画面)
   使い方:
   openLightbox({
     items: [{ file: "画像のパス", thumb: "小さい画像のパス(省略可)", alt: "説明" }, ...],
     index: 最初に表示する番号(0から),
     opener: 開いたボタンなど(閉じたときにここへフォーカスを戻す),
     onClose: function(最後に見ていた番号){ ... }
   });
   操作: 左右の矢印・サムネイル・キーボードの左右キー・スマホの左右スワイプで移動、
         ×・Esc・背景を押すと閉じる、スマホは2本指でピンチ拡大・縮小。 */
function openLightbox(opts){
  const items = opts.items || [];
  if (!items.length) return;
  let index = Math.min(Math.max(opts.index || 0, 0), items.length - 1);
  let scale = 1, tx = 0, ty = 0;
  const opener = opts.opener || document.activeElement;

  function mk(tag, cls, text){
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function pad(n){ return String(n).padStart(2, "0"); }

  /* ---- 画面の部品 ---- */
  const root = mk("div", "lb");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "画像ビューア");

  const top = mk("div", "lb-top");
  const count = mk("span", "lb-count");
  count.setAttribute("aria-live", "polite");
  const closeBtn = mk("button", "lb-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "閉じる");
  top.appendChild(count);
  top.appendChild(closeBtn);

  const main = mk("div", "lb-main");
  const stage = mk("div", "lb-stage");
  const img = mk("img", "lb-img");
  img.draggable = false;
  img.alt = "";
  stage.appendChild(img);
  main.appendChild(stage);
  const prev = mk("button", "lb-arrow lb-prev", "‹");
  prev.type = "button";
  prev.setAttribute("aria-label", "前の画像");
  const next = mk("button", "lb-arrow lb-next", "›");
  next.type = "button";
  next.setAttribute("aria-label", "次の画像");
  main.appendChild(prev);
  main.appendChild(next);

  const strip = mk("div", "lb-strip");
  const thumbs = items.map(function(it, i){
    const b = mk("button", "lb-thumb");
    b.type = "button";
    b.setAttribute("aria-label", "画像 " + (i + 1));
    const im = mk("img");
    im.src = it.thumb || it.file;
    im.alt = "";
    im.draggable = false;
    b.appendChild(im);
    b.addEventListener("click", function(){ show(i); });
    strip.appendChild(b);
    return b;
  });

  root.appendChild(top);
  root.appendChild(main);
  root.appendChild(strip);
  if (items.length === 1) { prev.hidden = true; next.hidden = true; strip.hidden = true; }

  /* ---- 表示の切り替え ---- */
  function applyTransform(){
    img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
  }
  function resetZoom(){ scale = 1; tx = 0; ty = 0; applyTransform(); }
  function clampPan(){
    const maxX = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }
  function show(i){
    index = i;
    resetZoom();
    img.src = items[i].file;
    img.alt = items[i].alt || "";
    count.textContent = pad(i + 1) + " / " + pad(items.length);
    prev.disabled = i === 0;       /* 端では止まる(一周しない) */
    next.disabled = i === items.length - 1;
    thumbs.forEach(function(t, k){ t.classList.toggle("on", k === i); });
    if (thumbs[i].scrollIntoView) thumbs[i].scrollIntoView({ inline: "center", block: "nearest" });
  }
  function go(d){
    const n = index + d;
    if (n < 0 || n >= items.length) return;
    show(n);
  }

  /* ---- 閉じる ---- */
  const prevOverflow = document.body.style.overflow;
  function close(){
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    root.remove();
    document.body.style.overflow = prevOverflow;
    if (opts.onClose) opts.onClose(index);
    if (opener && opener.focus) opener.focus();
  }

  /* ---- キーボード ---- */
  function onKey(e){
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    else if (e.key === "Tab") {   /* 画面の外にフォーカスが出ないようにする */
      const f = Array.prototype.filter.call(root.querySelectorAll("button"), function(b){ return !b.disabled && !b.hidden && !b.closest("[hidden]"); });
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  }

  /* ---- タッチ・マウス操作(スワイプ / ピンチ拡大 / 拡大中の移動 / 背景タップで閉じる) ---- */
  const pointers = new Map();
  let pinch = null, pan = null, swipe = null, moved = 0, downOnImg = false;

  function dist(){
    const p = Array.from(pointers.values());
    return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  }
  function onDown(e){
    if (e.target.closest("button")) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    if (pointers.size === 1) {
      moved = 0;
      downOnImg = e.target === img;
      swipe = { x: e.clientX, y: e.clientY };
      pan = { x: tx, y: ty, px: e.clientX, py: e.clientY };
    } else if (pointers.size === 2) {
      pinch = { d: dist(), s: scale };
      swipe = null;
    }
  }
  function onMove(e){
    if (!pointers.has(e.pointerId)) return;
    const p = pointers.get(e.pointerId);
    moved = Math.max(moved, Math.hypot(e.clientX - p.x, e.clientY - p.y));
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2 && pinch) {
      scale = Math.min(5, Math.max(1, pinch.s * dist() / pinch.d));
      if (scale <= 1.01) { scale = 1; tx = 0; ty = 0; }
      clampPan();
      applyTransform();
    } else if (pointers.size === 1 && scale > 1 && pan) {
      tx = pan.x + (e.clientX - pan.px);
      ty = pan.y + (e.clientY - pan.py);
      clampPan();
      applyTransform();
    }
  }
  function onUp(e){
    if (!pointers.has(e.pointerId)) return;
    const wasSingle = pointers.size === 1;
    const start = swipe;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    }
    if (wasSingle && e.type === "pointerup") {
      const dx = e.clientX - (start ? start.x : e.clientX);
      const dy = e.clientY - (start ? start.y : e.clientY);
      if (start && scale === 1 && e.pointerType !== "mouse" && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        go(dx < 0 ? 1 : -1);   /* 拡大していないときだけ、左右スワイプで前後へ */
      } else if (moved < 6 && !downOnImg) {
        close();               /* 背景を押すと閉じる */
      }
    }
    if (pointers.size === 1) {   /* ピンチのあと指が1本残ったときの飛びを防ぐ */
      const rest = Array.from(pointers.values())[0];
      pan = { x: tx, y: ty, px: rest.x, py: rest.y };
      swipe = null;
    }
    if (pointers.size < 2) pinch = null;
    if (scale < 1.05) resetZoom();
  }

  stage.addEventListener("pointerdown", onDown);
  closeBtn.addEventListener("click", close);
  prev.addEventListener("click", function(){ go(-1); });
  next.addEventListener("click", function(){ go(1); });
  document.addEventListener("keydown", onKey);

  document.body.style.overflow = "hidden";
  document.body.appendChild(root);
  show(index);
  closeBtn.focus();
}
