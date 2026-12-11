/* 簡易Markdown変換(段落・改行・## 見出し・- 箇条書き・**太字**)
   使い方: renderMarkdown("文章") → 表示用の要素を返します */
function renderMarkdown(text){
  function mk(tag, cls, t){
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (t !== undefined) e.textContent = t;
    return e;
  }
  function inline(parent, str){
    str.split(/\*\*(.+?)\*\*/).forEach(function(t, i){
      if (!t) return;
      if (i % 2) parent.appendChild(mk("strong", "", t));
      else parent.appendChild(document.createTextNode(t));
    });
  }
  const box = mk("div", "prose");
  text.replace(/\r\n/g, "\n").split(/\n{2,}/).forEach(function(block){
    block = block.trim();
    if (!block) return;
    const lines = block.split("\n");
    if (/^##\s/.test(block)) {
      box.appendChild(mk("h3", "", block.replace(/^##\s+/, "")));
    } else if (lines.every(function(l){ return /^-\s/.test(l); })) {
      const ul = mk("ul");
      lines.forEach(function(l){ const li = mk("li"); inline(li, l.replace(/^-\s+/, "")); ul.appendChild(li); });
      box.appendChild(ul);
    } else {
      const p = mk("p");
      lines.forEach(function(l, i){ if (i) p.appendChild(mk("br")); inline(p, l); });
      box.appendChild(p);
    }
  });
  return box;
}
