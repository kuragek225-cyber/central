/* 全ページ共通のヘッダー(ナビゲーション)とフッターを作ります。
   ナビの項目を変えたいときは、下の NAV だけを書き換えます。
   (en = 英語、ja = 日本語、href = 移動先)  */
(function(){
  /* トップページにいるときは、UNIVERSE は同じページ内の移動にする */
  var onTop = /\/(index\.html)?$/.test(location.pathname);
  var NAV = [
    { en: "UNIVERSE", ja: "収録世界",   href: onTop ? "#universe" : "./#universe" },
    { en: "LOG",      ja: "更新記録",   href: "log.html" },
    { en: "ABOUT",    ja: "サイト案内", href: "about.html" }
  ];

  function mk(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  var header = document.getElementById("site-header");
  if (header) {
    var wrap = mk("div", "wrap");
    var logo = mk("a", "logo", "CENTRAL");
    logo.href = "./";
    wrap.appendChild(logo);
    var nav = mk("nav");
    nav.setAttribute("aria-label", "メインメニュー");
    var ul = mk("ul", "nav");
    NAV.forEach(function(n){
      var li = mk("li");
      var a = mk("a");
      a.href = n.href;
      a.appendChild(mk("span", "en", n.en));
      a.appendChild(mk("span", "ja", n.ja));
      li.appendChild(a);
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    wrap.appendChild(nav);
    header.appendChild(wrap);
  }

  var footer = document.getElementById("site-footer");
  if (footer) {
    var fw = mk("div", "wrap");
    var flogo = mk("a", "logo", "CENTRAL");
    flogo.href = "./";
    fw.appendChild(flogo);
    fw.appendChild(mk("p", "", "\u00a9 2026 Apple\u03c0"));
    footer.appendChild(fw);
  }
})();
