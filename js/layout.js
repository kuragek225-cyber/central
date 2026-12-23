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

  /* ---- BGM(サイトを開いている間、繰り返し流す。再生・停止は右下のボタン) ----
     ・最初は止まっていて、ボタンを押すと流れ始めます(ブラウザの決まりで、自動再生はできません)
     ・ページを移動しても、同じ位置から続けて流れます(移動の瞬間に、少し音が切れます)
     ・「ON」の状態は、このタブを閉じるまで覚えています
     曲のファイルは BGM_SRC の場所に置きます。ファイルがなければ、ボタンは出ません。 */
  var BGM_SRC = "audio/bgm.mp3";
  var BGM_VOLUME = 1;         /* 音量(0〜1)。1 = 曲のファイルの音量そのまま */
  var BGM_KEY = "centralBgm";

  function bgmLoad(){ try { return JSON.parse(sessionStorage.getItem(BGM_KEY)) || {}; } catch (e) { return {}; } }
  function bgmSave(o){ try { sessionStorage.setItem(BGM_KEY, JSON.stringify(o)); } catch (e) {} }

  (function(){
    var state = bgmLoad();               /* { on: true/false, t: 再生位置(秒) } */
    var audio = new Audio();
    audio.loop = true;
    audio.volume = BGM_VOLUME;
    audio.preload = "none";              /* 押すまでは、曲を読み込まない(通信量を節約) */
    audio.src = BGM_SRC;

    var btn = mk("button", "bgm");
    btn.type = "button";
    btn.appendChild(mk("span", "bgm-note", "\u266a BGM"));
    var stText = mk("span", "bgm-st", "OFF");
    btn.appendChild(stText);
    document.body.appendChild(btn);

    var pendingSeek = null;
    var waiting = false;
    var lastSave = 0;

    var blocked = false;   /* 自動の再開をブラウザにブロックされた状態 */
    var resumedAt = 0;     /* 画面のタップで再開しようとした時刻 */

    function render(){
      var on = !!state.on;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", on ? "BGMを停止する" : "BGMを再生する");
      var waitingTap = on && blocked;
      stText.textContent = on ? "ON" : "OFF";   /* 表示は ON / OFF だけ(再開待ちのときは、枠が点線になる) */
      btn.classList.toggle("pending", waitingTap);
      btn.title = waitingTap ? "画面を一度タップすると、BGMが再開します" : "";
    }

    /* スマホでは、指を「離した」ときに初めて、ブラウザが「ユーザーの操作」と認めます。
       そのため、押した瞬間(pointerdown/touchstart)ではなく、離した瞬間(pointerup/touchend/click)に再生します */
    function waitForGesture(){
      if (waiting) return;
      waiting = true;
      var events = ["pointerup", "touchend", "click", "keydown"];
      function cleanup(){
        events.forEach(function(ev){ document.removeEventListener(ev, go, true); });
        waiting = false;
      }
      function go(){
        if (!(state.on && audio.paused)) { cleanup(); return; }
        resumedAt = Date.now();
        var p = audio.play();
        if (p && p.then) p.then(cleanup, function(){ /* まだ許可されない。次の操作を待つ */ });
        else cleanup();
      }
      events.forEach(function(ev){ document.addEventListener(ev, go, true); });
    }

    function play(){
      var p = audio.play();
      if (p && p.catch) p.catch(function(){ blocked = true; render(); waitForGesture(); });   /* 自動再生がブロックされたとき */
    }

    audio.addEventListener("loadedmetadata", function(){
      if (pendingSeek !== null && audio.duration) {
        audio.currentTime = pendingSeek % audio.duration;
        pendingSeek = null;
      }
    });
    audio.addEventListener("playing", function(){ blocked = false; render(); });
    audio.addEventListener("pause", render);
    audio.addEventListener("timeupdate", function(){
      var now = Date.now();
      if (now - lastSave > 1000) { state.t = audio.currentTime; bgmSave(state); lastSave = now; }
    });
    audio.addEventListener("error", function(){ btn.hidden = true; });   /* 曲のファイルがないときは、ボタンを出さない */
    window.addEventListener("pagehide", function(){
      if (state.on) { state.t = audio.currentTime || state.t || 0; bgmSave(state); }
    });

    btn.addEventListener("click", function(){
      /* 再開待ちのときや、いまのタップで再開したばかりのときに、ボタンを押しても、OFFにはしない */
      if (state.on && (blocked || Date.now() - resumedAt < 800)) {
        if (audio.paused) play();
        render();
        return;
      }
      if (state.on) {
        state.on = false;
        blocked = false;
        audio.pause();
        bgmSave(state);
      } else {
        state.on = true;
        if (audio.readyState < 1) pendingSeek = state.t || 0;
        bgmSave(state);
        play();
      }
      render();
    });

    render();
    if (state.on) {            /* 前のページで ON にしていたら、同じ位置から再開する */
      pendingSeek = state.t || 0;
      play();
    }
  })();
})();
