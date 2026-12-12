# CENTRAL 見本ファイルと書き方ガイド

このフォルダ(`_templates`)は、**コピーして使う見本**です。先頭が `_` のフォルダは、公開サイトには表示されません(GitHub上でだけ見えます)。

## 見本の使い方(基本)

1. GitHubで、使いたい見本のファイルを開く
2. 右上の「Copy raw file」(コピーのアイコン)を押す。押せないときは、中身を全選択してコピーする
3. リポジトリの一番上で「Add file」→「Create new file」を選ぶ
4. ファイル名の欄に、**置きたい場所の名前**を入力する(例:`data/military/overview.json`)。フォルダは、名前に `/` を入れると自動で作られる
5. 中身に貼り付けて、書き換えて、「Commit changes」で保存する

## 見本の一覧

| 見本 | 置き場所(作品IDが military の場合) |
|---|---|
| `works-entry.json` | `data/works.json` の `"works"` の中に、1作品分として足す |
| `work/overview.json` | `data/military/overview.json` |
| `work/synopsis.md` | `data/military/synopsis.md` |
| `work/characters.json` | `data/military/characters.json` |
| `work/world-setting.json` | `data/military/world-setting.json` |
| `work/world-setting/item1.md` | `data/military/world-setting/item1.md` |
| `work/terminology.json` | `data/military/terminology.json` |
| `work/special-file.json` | `data/military/special/資料名.json` |
| `character/minimal.json` | `data/military/characters/人物ID.json`(基本の項目だけ) |
| `character/full.json` | `data/military/characters/人物ID.json`(全部入り。時系列・長文・画像の例つき) |

## 新しい作品を足す

1. `data/works.json` の `"works"` に、`works-entry.json` の内容を1作品分足す(前の作品の `}` の後ろに `,` を付ける)。`"id"`(半角英数字)、`"no"`、`"title"`、`"tags"` を書き換える
2. `data/作品ID/` に、まず `overview.json` と `synopsis.md` を作る
3. 完成した資料から、`works.json` の `"available"` に名前を足す(`overview` / `world-setting` / `character-files` / `terminology`)
4. 足した資料のカードだけが、作品ページで押せる状態になる

## 新しい人物を足す

1. `data/作品ID/characters.json` の `"characters"` に、1人分のまとまりを足す(`"id"` は半角英数字。順番が、一覧と前後移動の順)
2. `data/作品ID/characters/人物ID.json` を作る(`minimal.json` か `full.json` をコピー)。詳細ファイルがなくても、一覧とページ上部は表示される
3. 画像は `images/作品ID/人物ID/` に置き、`characters.json` の `"image"` や、詳細ファイルの `"images"` にパスを書く

## 長文資料(性格・生い立ちなど)を足す

詳細ファイルの `"documents"` に、1行足す。

`{ "key": "personality", "en": "PERSONALITY", "ja": "性格と人物像", "file": "personality.md" }`

文章は、`data/作品ID/characters/人物ID/personality.md` に書く。`"file"` の行がないブロックは表示されない。

## 画像を置く

- 置き場所は `images/作品ID/人物ID/`。ファイル名は半角英数字(例:`main.jpg`、`portrait1.jpg`)。大文字・小文字も、パスと**完全に同じ**にする
- 1枚あたり1〜3MBを目安にする
- GitHubでフォルダごとアップロードできないときは、先に `images/作品ID/人物ID/.gitkeep` を「Create new file」で作ってフォルダを用意し、そのフォルダの中で「Add file」→「Upload files」から、画像ファイル(フォルダではなく画像そのもの)を選ぶ
- 重い画像は、小さな画像を別に用意して、`"thumb"` にそのパスを書くと、サムネイルが軽くなる

## よくある書き間違い

| 症状 | 確認すること |
|---|---|
| 画面に「書き方の間違いがあります」と出る | 表示された行(line)の付近。最後の項目の後ろに `,` がないか、逆に、途中の項目に `,` が足りないか |
| 文字が表示されない | `"` が、全角(” “)になっていないか。半角のダブルクォート `"` を使う |
| 「見つかりません」と出る | ファイル名と置き場所が、書いたパスと完全に同じか(大文字・小文字、拡張子 `.md` `.json`) |
| 画像が出ない | `images/` から始まるパスが合っているか。画像が置かれているか。画面に「IMAGE NOT FOUND」と探した場所が出る |
| 資料のカードが押せない | `works.json` の `"available"` に、その資料の名前を足したか |
| 保存したのに変わらない | 1〜2分待って、`Ctrl + F5` で更新する |

## 書き方のルール(まとめ)

- 作品ID・人物ID・資料名は、半角の英数字とハイフンだけ。公開後は変えない
- 長い文章は `.md` ファイルに書く。段落は空行で分け、`## 見出し`、`- 箇条書き`、`**太字**`、表、画像(`![説明](パス)`)が使える
- 短い文章をJSONの中に書くときは、改行を `\n` と書く
- 詳しい仕様は、仕様書(18〜22章)を参照
