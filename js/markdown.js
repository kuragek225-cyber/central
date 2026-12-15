/* 簡易Markdown変換(段落・改行・## 見出し・- 箇条書き・**太字**・画像・表)
   画像: ![説明](images/…)  ← 空行で区切って1行で書く。説明は画像の下に小さく表示
   表:   | 見出し | 見出し |
         |---|---|
         | 内容 | 内容 |
   使い方: renderMarkdown("文章") → 表示用の要素を返します */
function renderMarkdown(text){
  function mk(tag, cls, t){
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (t !== undefined) e.textContent = t;
    return e;
  }
  function bold(parent, str){
    str.split(/\*\*(.+?)\*\*/).forEach(function(t, i){
      if (!t) return;
      if (i % 2) parent.appendChild(mk("strong", "", t));
      else parent.appendChild(document.createTextNode(t));
    });
  }
  /* 文章の中の太字・リンク。リンクは [表示する文字](アドレス)。
     使えるアドレスは https:// http:// mailto: と、このサイト内のページだけ */
  function inline(parent, str){
    const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
    let last = 0, m;
    while ((m = re.exec(str))) {
      bold(parent, str.slice(last, m.index));
      const url = m[2];
      if (/^(https?:\/\/|mailto:|\.\/|\.\.\/|\/|[A-Za-z0-9_-]+\.html)/.test(url)) {
        const a = mk("a", "", m[1]);
        a.href = url;
        if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        parent.appendChild(a);
      } else {
        parent.appendChild(document.createTextNode(m[0]));
      }
      last = re.lastIndex;
    }
    bold(parent, str.slice(last));
  }
  const box = mk("div", "prose");
  text.replace(/\r\n/g, "\n").split(/\n{2,}/).forEach(function(block){
    block = block.trim();
    if (!block) return;
    const lines = block.split("\n");
    const isImg = function(l){ return /^!\[.*?\]\(.+?\)$/.test(l.trim()); };
    if (lines.every(isImg)) {
      lines.forEach(function(l){
        const m = l.trim().match(/^!\[(.*?)\]\((.+?)\)$/);
        const fig = mk("figure");
        const im = mk("img");
        im.src = m[2]; im.alt = m[1]; im.loading = "lazy";
        fig.appendChild(im);
        if (m[1]) fig.appendChild(mk("figcaption", "", m[1]));
        box.appendChild(fig);
      });
      return;
    }
    if (lines.length >= 2 && lines.every(function(l){ return l.trim().charAt(0) === "|"; }) && /^\|?[\s:\-|]+\|?$/.test(lines[1].trim()) && lines[1].indexOf("-") !== -1) {
      const cells = function(l){ return l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function(c){ return c.trim(); }); };
      const wrap = mk("div", "tbl-wrap");
      const table = mk("table");
      const thead = mk("thead"), trh = mk("tr");
      cells(lines[0]).forEach(function(c){ const th = mk("th"); inline(th, c); trh.appendChild(th); });
      thead.appendChild(trh);
      table.appendChild(thead);
      const tbody = mk("tbody");
      lines.slice(2).forEach(function(l){
        const tr = mk("tr");
        cells(l).forEach(function(c){ const td = mk("td"); inline(td, c); tr.appendChild(td); });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      box.appendChild(wrap);
      return;
    }
    function cells(l){ return l.trim().replace(/^\||\|$/g, "").split("|").map(function(c){ return c.trim(); }); }
    const imgM = lines.length === 1 && block.match(/^!\[(.*?)\]\((.+?)\)(?:\{(?:width|幅)=(\d+)(?:px)?\})?$/);
    if (/^##\s/.test(block)) {
      box.appendChild(mk("h3", "", block.replace(/^##\s+/, "")));
    } else if (imgM) {
      /* 画像: ![説明](画像のパス) を1行で書く。説明は画像の下に小さく表示 */
      const fig = mk("figure");
      const im = mk("img");
      im.src = imgM[2].trim();
      im.alt = imgM[1];
      if (imgM[3]) { im.style.width = imgM[3] + "px"; im.style.maxWidth = "100%"; }   /* 末尾の {width=200} で、表示する幅(px)を指定 */
      im.loading = "lazy";
      fig.appendChild(im);
      if (imgM[1]) fig.appendChild(mk("figcaption", "", imgM[1]));
      box.appendChild(fig);
    } else if (lines.length >= 2 && lines.every(function(l){ return /^\|.*\|\s*$/.test(l.trim()); }) && /^\|[\s:|-]+\|$/.test(lines[1].trim())) {
      /* 表: | 見出し | 見出し | の次の行に | --- | --- | を書き、続けて行を書く */
      const wrap = mk("div", "table-wrap");
      const table = mk("table");
      const thead = mk("thead"), tr0 = mk("tr");
      cells(lines[0]).forEach(function(t){ const th = mk("th"); inline(th, t); tr0.appendChild(th); });
      thead.appendChild(tr0);
      table.appendChild(thead);
      const tbody = mk("tbody");
      lines.slice(2).forEach(function(l){
        const tr = mk("tr");
        cells(l).forEach(function(t){ const td = mk("td"); inline(td, t); tr.appendChild(td); });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      box.appendChild(wrap);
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
