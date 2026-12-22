/* サイト全体の点検(総点検)。data/ の中身を読んで、問題を一覧にします。
   ・ERROR   : 表示が壊れる/ファイルが見つからないなど、直さないと困るもの
   ・WARNING : 「(仮)」の残り、画像が重い、内容が空など、公開前に見直したいもの
   ・INFO    : 参考(使われていないファイルの可能性など)
   画面の見た目(スマホ表示、余白など)は、目で確認します。 */
async function runCheck(opts){
  opts = opts || {};
  var issues = [];
  var stats = { files: 0, images: 0, imageBytes: 0 };
  function add(level, where, msg){ issues.push({ level: level, where: where, msg: msg }); }

  var textCache = {};
  async function getRaw(path){
    if (!(path in textCache)) {
      textCache[path] = fetch(path, { cache: "no-store" }).then(function(res){
        if (!res.ok) return { ok: false, status: res.status };
        return res.text().then(function(t){ return { ok: true, text: t }; });
      }).catch(function(){ return { ok: false, status: 0 }; });
    }
    return textCache[path];
  }
  async function getText(path, where, level){
    var r = await getRaw(path);
    if (!r.ok) { if (level) add(level, where, path + " が見つかりません"); return null; }
    stats.files++;
    return r.text;
  }
  async function getJSON(path, where, level){
    var t = await getText(path, where, level);
    if (t === null) return null;
    try { return JSON.parse(t); }
    catch (e) { add("ERROR", where, path + " に書き方の間違いがあります: " + e.message); return null; }
  }

  var PLACEHOLDER = /[（(]仮[）)]|example\.com/;
  function snippet(s, i){ return s.slice(Math.max(0, i - 8), i + 28).replace(/\s+/g, " "); }
  function scanString(s){ var m = PLACEHOLDER.exec(s); return m ? snippet(s, m.index) : null; }
  function walk(o, cb, key){
    if (typeof o === "string") cb(o, key);
    else if (Array.isArray(o)) o.forEach(function(x){ walk(x, cb, key); });
    else if (o && typeof o === "object") Object.keys(o).forEach(function(k){ walk(o[k], cb, k); });
  }
  function scanJSON(obj, path, where){
    var n = 0, first = null;
    walk(obj, function(s, k){ var h = scanString(s); if (h) { n++; if (!first) first = h; } });
    if (n) add("WARNING", where, "「(仮)」などの仮の文言が " + n + " か所あります(" + path + ")。例: 「" + first + "」");
  }
  function scanMd(text, path, where){
    var h = scanString(text);
    if (h) add("WARNING", where, "「(仮)」などの仮の文言が残っています(" + path + ")。例: 「" + h + "」");
  }

  var imagePaths = {};   /* パス -> どこで使っているか */
  function useImage(path, where){
    if (!path) return;
    if (!imagePaths[path]) imagePaths[path] = where;
  }
  function imagesInMd(text, where){
    var re = /!\[[^\]]*\]\(([^)\s]+)\)/g, m;
    while ((m = re.exec(text))) useImage(m[1], where);
  }

  /* 本文(file か text)を読む。見つからなければ ERROR */
  async function readBody(it, base, where){
    if (it.file) {
      var t = await getText(base + it.file, where, "ERROR");
      if (t !== null) { scanMd(t, base + it.file, where); imagesInMd(t, where); if (t.trim() === "") add("WARNING", where, base + it.file + " が空です"); }
      return t;
    }
    if (typeof it.text === "string") { imagesInMd(it.text, where); return it.text; }
    return "";
  }

  /* ---- サイト全体 ---- */
  var site = await getJSON("data/site.json", "サイト紹介文", null);
  if (site) { scanJSON(site, "data/site.json", "サイト紹介文"); if (!site.intro) add("WARNING", "サイト紹介文", "data/site.json の intro が空です"); }
  else add("WARNING", "サイト紹介文", "data/site.json がありません(トップの紹介文が出ません)");

  var about = await getJSON("data/about.json", "ABOUT", "ERROR");
  if (about && Array.isArray(about.items)) {
    scanJSON(about, "data/about.json", "ABOUT");
    for (var i = 0; i < about.items.length; i++) await readBody(about.items[i], "data/about/", "ABOUT");
  }
  var log = await getJSON("data/log.json", "LOG", "ERROR");
  if (log) {
    scanJSON(log, "data/log.json", "LOG");
    if (Array.isArray(log.entries) && log.entries.length === 0) add("INFO", "LOG", "更新記録が0件です");
  }

  /* ---- 作品 ---- */
  var works = await getJSON("data/works.json", "作品一覧", "ERROR");
  if (works && Array.isArray(works.works)) {
    scanJSON(works, "data/works.json", "作品一覧");
    var ids = {};
    for (var wi = 0; wi < works.works.length; wi++) {
      var w = works.works[wi];
      var W = "作品「" + (w.title || w.id) + "」";
      if (ids[w.id]) add("ERROR", W, "作品ID「" + w.id + "」が重複しています");
      ids[w.id] = true;
      if (!w.lead) add("WARNING", W, "紹介文(lead)が空です(カードと作品ページに、仮の灰色の文言が出ます)");
      if (!w.image) add("WARNING", W, "カードの画像(image)が空です(代替パネルが出ます)");
      useImage(w.image, W + " のカード画像");
      var avail = w.available || [];
      var need = { "overview": "overview.json", "world-setting": "world-setting.json", "character-files": "characters.json", "terminology": "terminology.json" };
      for (var a = 0; a < avail.length; a++) {
        if (!need[avail[a]]) add("ERROR", W, "available に、未知の名前「" + avail[a] + "」があります");
        else {
          var r = await getRaw("data/" + w.id + "/" + need[avail[a]]);
          if (!r.ok) add("ERROR", W, "available に「" + avail[a] + "」がありますが、data/" + w.id + "/" + need[avail[a]] + " がありません");
        }
      }
      for (var k in need) {
        if (avail.indexOf(k) === -1) {
          var r2 = await getRaw("data/" + w.id + "/" + need[k]);
          if (r2.ok) add("INFO", W, "data/" + w.id + "/" + need[k] + " はありますが、available に「" + k + "」が入っていないため、作品ページでは PREPARING のままです");
        }
      }

      /* OVERVIEW */
      if (avail.indexOf("overview") !== -1) {
        var ov = await getJSON("data/" + w.id + "/overview.json", W + " の OVERVIEW", null);
        if (ov) {
          scanJSON(ov, "overview.json", W + " の OVERVIEW");
          if (ov.image) useImage(ov.image, W + " のキービジュアル"); else add("WARNING", W + " の OVERVIEW", "キービジュアル(image)が空です");
        }
        var syn = await getText("data/" + w.id + "/synopsis.md", W + " の OVERVIEW", "ERROR");
        if (syn !== null) { scanMd(syn, "synopsis.md", W + " の OVERVIEW"); imagesInMd(syn, W + " の OVERVIEW"); }
      }

      /* WORLD SETTING / TERMINOLOGY */
      var groups = [["world-setting", "world-setting", "items", "WORLD SETTING"], ["terminology", "terminology", "terms", "TERMINOLOGY"]];
      for (var g = 0; g < groups.length; g++) {
        if (avail.indexOf(groups[g][0]) === -1) continue;
        var base = "data/" + w.id + "/" + groups[g][1];
        var d = await getJSON(base + ".json", W + " の " + groups[g][3], null);
        if (d && Array.isArray(d[groups[g][2]])) {
          scanJSON(d, groups[g][1] + ".json", W + " の " + groups[g][3]);
          for (var q = 0; q < d[groups[g][2]].length; q++) await readBody(d[groups[g][2]][q], base + "/", W + " の " + groups[g][3]);
        }
      }

      /* SPECIAL FILES */
      var sp = w.special || [];
      for (var s2 = 0; s2 < sp.length; s2++) {
        var sb = "data/" + w.id + "/special/" + sp[s2].key;
        var sd = await getJSON(sb + ".json", W + " の SPECIAL FILES「" + sp[s2].key + "」", "ERROR");
        if (sd && Array.isArray(sd.items)) {
          scanJSON(sd, sp[s2].key + ".json", W + " の SPECIAL FILES「" + sp[s2].key + "」");
          for (var q2 = 0; q2 < sd.items.length; q2++) await readBody(sd.items[q2], sb + "/", W + " の SPECIAL FILES「" + sp[s2].key + "」");
        }
      }

      /* CHARACTER FILES */
      if (avail.indexOf("character-files") !== -1) {
        var C = W + " の人物";
        var cl = await getJSON("data/" + w.id + "/characters.json", C, null);
        if (cl && Array.isArray(cl.characters)) {
          scanJSON(cl, "characters.json", C);
          var cids = {};
          for (var ci = 0; ci < cl.characters.length; ci++) {
            var c = cl.characters[ci];
            var CC = C + "「" + (c.name || c.id) + "」";
            if (cids[c.id]) add("ERROR", CC, "人物ID「" + c.id + "」が重複しています");
            cids[c.id] = true;
            if (!c.affiliation && !c.position) add("WARNING", CC, "一覧に出す所属・役職が、どちらも空です");
            if (!c.image) add("WARNING", CC, "一覧の画像(image)が空です(代替パネルが出ます)");
            useImage(c.image, CC + " の一覧画像");
            var dp = "data/" + w.id + "/characters/" + c.id + ".json";
            var dr = await getRaw(dp);
            if (!dr.ok) { add("WARNING", CC, "詳細ファイル " + dp + " がありません(ページに「詳細データがまだありません」と出ます)"); continue; }
            var dj = await getJSON(dp, CC, "ERROR");
            if (!dj) continue;
            scanJSON(dj, c.id + ".json", CC);
            var tls = Array.isArray(dj.timelines) ? dj.timelines : [];
            var tids = {};
            tls.forEach(function(t){ if (tids[t.id]) add("ERROR", CC, "時系列ID「" + t.id + "」が重複しています"); tids[t.id] = true; });
            if (dj.defaultTimeline && !tids[dj.defaultTimeline]) add("ERROR", CC, "defaultTimeline「" + dj.defaultTimeline + "」に合うタブがありません");
            var imgSets = [dj.common && dj.common.images].concat(tls.map(function(t){ return t.override && t.override.images; }));
            imgSets.forEach(function(im){
              if (!im) return;
              useImage(im.main, CC + " のメイン画像");
              (im.gallery || []).forEach(function(gg){ useImage(gg.file, CC + " のギャラリー"); useImage(gg.thumb, CC + " のサムネイル"); });
            });
            var docLists = [dj.common && dj.common.documents].concat(tls.map(function(t){ return t.override && t.override.documents; }));
            var cbase = "data/" + w.id + "/characters/" + c.id + "/";
            for (var dl = 0; dl < docLists.length; dl++) {
              var lst = docLists[dl] || [];
              for (var di = 0; di < lst.length; di++) {
                if (lst[di].file) {
                  var tx = await getText(cbase + lst[di].file, CC, "ERROR");
                  if (tx !== null) { scanMd(tx, cbase + lst[di].file, CC); imagesInMd(tx, CC); }
                } else if (typeof lst[di].text === "string") imagesInMd(lst[di].text, CC);
              }
            }
            if (!(dj.common && dj.common.images) && !tls.some(function(t){ return t.override && t.override.images; }) && !c.image)
              add("INFO", CC, "画像の指定が、どこにもありません");
          }
        }
      }
    }
  }

  /* BGM */
  imagePaths["audio/bgm.mp3"] = "BGM";

  /* ---- 画像・音声の存在とサイズ ---- */
  var paths = Object.keys(imagePaths);
  var idx = 0;
  async function worker(){
    while (idx < paths.length) {
      var p = paths[idx++];
      var where = imagePaths[p];
      if (opts.skipImages) continue;
      try {
        var res = await fetch(p, { method: "HEAD", cache: "no-store" });
        if (!res.ok) {
          if (p === "audio/bgm.mp3") add("WARNING", "BGM", "audio/bgm.mp3 がありません(BGMのボタンが出ません)");
          else add("ERROR", where, "画像 " + p + " が見つかりません(大文字小文字・拡張子・フォルダを確認)");
          continue;
        }
        var size = Number(res.headers.get("content-length")) || 0;
        if (p !== "audio/bgm.mp3") { stats.images++; stats.imageBytes += size; }
        if (size > 3 * 1024 * 1024) add("WARNING", where, p + " が " + (size / 1048576).toFixed(1) + "MB あります(目安は1〜3MB)");
      } catch (e) { add("ERROR", where, p + " を確認できませんでした"); }
    }
  }
  var pool = [];
  for (var n = 0; n < 6; n++) pool.push(worker());
  await Promise.all(pool);

  return { issues: issues, stats: stats };
}
