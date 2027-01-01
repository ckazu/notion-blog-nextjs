# ckazu.dev

```sh
npm install
npm run dev      # http://localhost:4321/ 。draft の項目も出る
npm run build    # dist/ に書き出す。draft の項目は入らない
```

## ページ

| 場所 | 載せるもの |
| --- | --- |
| `/` | 各ページへのリンクだけ |
| `/slides/` | スライドの一覧。Speaker Deck にあるものは埋め込む |
| `/slides/<名前>/` | Speaker Deck を使わない資料。`public/slides/<名前>/` に置いたファイル |
| `/demos/` | デモ |
| `/demos/<名前>/` | このサイトで動かすデモ。`public/demos/<名前>/` に置いたファイル |
| `/works/` | ゲーム・アプリ |

開けるもの（`url` があるもの）がない種類は、ページもリンクも作らない。

## 項目を足す

`src/content/items/` に Markdown を 1 つ置く。

```yaml
---
kind: slide         # slide / demo / work（ゲーム・アプリ）
title: 題
date: 2026-12-17
url: https://speakerdeck.com/ckazu/…
speakerdeck: { id: …, width: 710, height: 399 }   # https://speakerdeck.com/oembed.json?url=… の値
---
```

Speaker Deck を使わないものは、`speakerdeck` の代わりに `image: name.webp`（`public/media/`、16:9）を書く。
`draft: true` を付けると、手元にだけ出る。公開用の書き出しには、資料のファイルも絵も入らない。

## 資料やデモのファイルを置く、更新する

```sh
npm run deck -- <書き出したフォルダ> <名前>         # public/slides/<名前>/ に写す
npm run deck -- <書き出したフォルダ> <名前> demos   # public/demos/<名前>/ に写す
```

X などで共有したときに出す画像は、`public/ogp/<名前>.jpg`（1200×630）に置く。

## 公開する

`master` にマージすると、Vercel が自動で ckazu.dev に反映する。プルリクエストごとに、確認用の URL ができる。

## 画面の決まり

- 左に今いる場所、右にその中身を置く。中身は新しい順
- 文字の大きさは 1 つ。間隔は行の高さ（28px）をもとに決める
- 青は「開ける」の意味にだけ使う。見たあとは、明るさと鮮やかさを変えずに角度だけ変える

## 残しておくもの

- `public/.well-known/nostr.json`: Nostr の本人確認に使う
- Google Tag Manager（`src/gtm.js`）: 本番の ckazu.dev でだけ動く
