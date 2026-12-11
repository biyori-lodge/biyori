# biyori（びより）

**小さな個人宿の「おかえりなさい」を、1年でも長く支えるための軽量な天気・案内アプリ。**

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](./LICENSE)
[![Deploy: Cloudflare Pages](https://img.shields.io/badge/Deploy-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![Zero Build](https://img.shields.io/badge/Build-ビルド不要%20(静的HTML%2FJS)-10B981)](#5分で始めるセットアップcloudflare-pages)
[![Live Demo](https://img.shields.io/badge/Demo-biyori.pages.dev-0284C7)](https://biyori.pages.dev/m/demo/?lang=ja)

[🇬🇧 English README](./README.md)

---

## 🌐 ライブデモ

インストール不要で、ブラウザからそのまま触ってお試しいただけます。

| 画面モード | 地域・仕様 | デモリンク |
| :--- | :--- | :--- |
| **フロント横長モニター (16:9)** | 日本フルスペック（白樺高原・標高 1,450m） | [モニターデモを開く](https://biyori.pages.dev/m/demo/?lang=ja) / [English](https://biyori.pages.dev/m/demo/?lang=en) |
| **お客様スマホ用 PWA** | 日本フルスペック（雨雪レーダー・ひまわり・天気図） | [日本スマホデモを開く](https://biyori.pages.dev/p/demo/?lang=ja) / [English](https://biyori.pages.dev/p/demo/?lang=en) |
| **お客様スマホ用 PWA** | 海外自動引き算モード（ツェルマット・標高 1,620m） | [海外スマホデモを開く](https://biyori.pages.dev/p/demo-global/?lang=en) |

---

## 🎥 動作イメージ（10秒デモ）

### フロント横長モニター — 雨雪レーダー・ひまわり・天気図＆日英リアルタイム切替

https://github.com/user-attachments/assets/3d64f988-7782-405f-9460-cc91e2db7e28

### オーナー10秒投稿 — AI下書き提案＆自然な英語への自動翻訳

https://github.com/user-attachments/assets/718287f5-ee98-44d3-a5c6-dd7c0fc40a99

---

## 📸 スクリーンショット

### フロント横長モニター（16:9 ／ カメラ未登録時の自動2列レイアウト）

![フロント横長モニターデモ](docs/monitor-demo.png)

### お客様スマホ用 PWA ＆ オーナー10秒投稿画面

<table>
  <tr>
    <th width="33%">日本フルスペック（スマホ）</th>
    <th width="33%">海外引き算モード（ツェルマット）</th>
    <th width="33%">オーナー10秒投稿UI</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/mobile-jp.png" alt="日本スマホデモ" width="260" /></td>
    <td align="center"><img src="docs/mobile-global.png" alt="海外スマホデモ" width="260" /></td>
    <td align="center"><img src="docs/owner-demo.png" alt="オーナー投稿デモ" width="260" /></td>
  </tr>
</table>

---

## biyori について

25年間、冬になると同じ雪山のスキー場へ通い続けてきました。けれど、その歳月のあいだに、毎年「おかえりなさい」と迎えてくれた2軒の常宿が静かに灯りを消しました。

旅先で「便利だった」と記憶される場所はたくさんありますが、季節が巡るたびに自然と帰りたくなる「第二の帰る場所」は、人の温度がある小さな個人宿だけです。そんな宿の灯りを守るため、現場では一人のオーナーが日々の天気案内や言葉の壁、たくさんの手作業を背負っています。

**biyori** は、そんな小さな宿の玄関先にそっと置くための引き算の道具です。

- **宿が主役、仕組みは黒子。** 広告なし・会員登録なし・アプリストア不要。
- **現場の指先にやさしい操作。** オーナーはスマホから1タップで「今朝のひと言」を投稿でき、海外客向けへの自然な自動英訳にも対応（任意）。
- **維持費ほぼ0円で長く続けられる軽さ。** 静的HTML/JS ＋ Cloudflare Pages Functions & KV で完結し、ビルド環境は不要です。

---

## 1つのJSONで動く画面構成

`sites/<宿ID>.json` を1枚置くだけで、以下の画面がすべて連動して動きます。

| パス | 用途 | 主な特徴 |
| :--- | :--- | :--- |
| **`/p/{slug}/`** | **お客様スマホ用 PWA** | 宿の標高を反映した時間別・2週間予報、**去年の今日（昨年同日）の天気**、周辺ライブカメラ、オフラインQRシェア、端末内保存の1タップ帰宅ルート案内、弱電波キャッシュ。 |
| **`/m/{slug}/`** | **フロント横長モニター** | ロビーのテレビやサブモニター向けの16:9・スクロールなし全画面表示。カメラ有無に応じた自動レイアウト、30分ごとの気象自動更新、5分ごとのオーナーひと言反映。 |
| **`/owner/{slug}/?k={token}`** | **オーナー10秒投稿** | ID・パスワード入力不要の専用URL。1タップ速報ボタン、音声入力しやすい大きめUI、AI下書き提案（任意）。 |
| **`/about/`** | **案内・思想ページ** | 各画面の隅にある `Powered by biyori` から開く、静かな奥付ページ。 |

### 日本国内・海外の自動切り替え

- **日本国内の座標：** 気象庁の雨雪レーダー（宿中心・半径100km）・ひまわり赤外衛星動画・地上天気図（実況/24h/48h）・市町村別の警報注意報・日本の祝日・JARTIC道路規制を自動で有効化します。
- **海外の座標：** 日本専用パネルを自動で非表示にし、現地のタイムゾーン（`timezone=auto`）および南半球のスノーシーズン（6〜9月）へ自動対応します。

---

## 5分で始めるセットアップ（Cloudflare Pages）

Node.js などのビルド作業は一切不要です。

### 1. リポジトリをフォークして Cloudflare Pages へ接続

1. このリポジトリを GitHub で **Fork** します。
2. Cloudflare ダッシュボードで **Workers & Pages → 作成 → Pages → Git に接続** を開き、フォークしたリポジトリを選びます。
3. ビルド設定は以下のように空のままデプロイします。
   - **フレームワークプリセット:** `なし`
   - **ビルドコマンド:** *(空欄)*
   - **ビルド出力ディレクトリ:** `/` *(または空欄)*
4. 公開後、`/p/demo/`（日本の山宿デモ）または `/p/demo-global/`（海外ロッヂデモ）を開いて動作を確認します。

### 2. 自分の宿ファイル（`sites/<宿ID>.json`）を追加

`sites/demo.json`（または `sites/demo-global.json`）をコピーして `sites/<半角英数字の宿ID>.json` を作り、宿名・緯度・経度・標高・カメラURL等を書き換えます。

```json
{
  "name": "山小屋びより",
  "name_en": "Lodge Biyori",
  "app_short_name": "びより",
  "area_name": "白樺高原",
  "area_name_en": "Shirakaba Highland",
  "elevation": 1450,
  "lat": 36.115,
  "lon": 138.245,
  "tel": "",
  "email": "",
  "homepage_url": "[https://example.com](https://example.com)",
  "note_title": "宿からのひと言",
  "note_title_en": "Host's Note",
  "owner_token_hash": "",
  "mobile_options": {
    "show_qr_card": true,
    "en_hide_tel": true,
    "en_show_email": false
  },
  "jma_area": {},
  "cameras": []
}
```

- **宿専用PWAアイコン（任意）：** `512×512` の正方形PNGを `sites/<宿ID>.png`（お客様用）と `sites/<宿ID>_owner.png`（オーナー用）に置くと自動適用されます。未配置時は `biyori` 標準アイコンが使われます。
- **1タップ速報文言のカスタマイズ（任意）：** JSONに `"quick_stamps": [{"label": "❄️ 新雪！", "text": "今朝はいい雪が降りました！"}]`（最大4件）を入れると、オーナー投稿画面のボタン文言を上書きできます。

### 3. オーナーひと言機能を有効にする（任意・Cloudflare KV）

`/owner/{slug}/` を使う場合のみ、以下を設定します。

1. Cloudflare ダッシュボードで KV Namespace（例：`PENSION_NOTES`）を作成します。
2. Pages プロジェクトの **設定 → バインディング → 追加 → KV 名前空間** を開きます。
   - **変数名:** `PENSION_NOTES`
   - **KV 名前空間:** 作成した Namespace を選択
3. 秘密キー（16文字以上のランダム文字列）と、その SHA-256 ハッシュ値を生成します。
   ```bash
   # Python での生成例
   python -c "import secrets, hashlib; t=secrets.token_urlsafe(18); print('秘密キー:', t); print('SHA-256:', hashlib.sha256(t.encode()).hexdigest())"
   ```
4. 生成された **SHA-256 の文字列だけ** を `sites/<宿ID>.json` の `"owner_token_hash"` に貼り付けて Push します（秘密キー本体はJSONに書かないでください）。
5. オーナーのスマホで `/owner/<宿ID>/?k=<秘密キー>` を開き、「ホーム画面に追加」すれば準備完了です。

### 4. 環境変数（すべて任意・BYOK方式）

APIキーを設定しなくても、天気・レーダー・ライブカメラ・ひと言投稿はすべて正常に動作します。

| 環境変数名 | 必須 | 説明 |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | 任意 | 設定すると、オーナーが日本語で投稿した「ひと言」を自然な英語へ自動翻訳し、AI下書き3案も利用できるようになります。未設定時は翻訳を自動スキップし、内蔵テンプレート下書きへ切り替わります。 |
| `GEMINI_MODEL_NAME` | 任意 | 使用するGeminiモデルの上書き（既定：`gemini-3.5-flash-lite`）。 |
| `OWNER_TOKENS` | 任意 | `owner_token_hash` の代わりに環境変数でキーを管理したい場合のJSONマップ（例：`{"demo":"secret_key"}`）。 |

※ Open-Meteo の商用APIキーをお持ちの場合は、`sites/<宿ID>.json` 内に `"open_meteo_api_key"` を追記すると自動的に商用エンドポイントへ切り替わります。

---

## プライバシーと安全設計

- **トラッキングなし：** アクセス解析・広告・Cookie・会員登録は一切ありません。
- **帰宅先は端末内のみ保存：** お客様が登録した自宅や最寄りICの情報はスマホ内の `localStorage` にのみ保存され、宿や外部サーバーへ送信されません。
- **検索エンジン非公開：** すべての店舗ページに `X-Robots-Tag: noindex, nofollow` を付与し、個人宿が意図せず検索結果に晒されるのを防ぎます。

---

## データ出典

- 気象予報・昨年同日アーカイブ：[Open-Meteo](https://open-meteo.com/)
- 雨雪レーダー・ひまわり衛星・天気図・警報注意報：気象庁
- レーダー背景地図：国土地理院（淡色地図）
- 日本の祝日：[Holidays JP API](https://holidays-jp.github.io/)

---

## ライセンスおよび免責事項

本ソフトウェアは **GNU Affero General Public License v3.0 (AGPL-3.0)** のもとで公開されています（詳細は [LICENSE](./LICENSE) をご確認ください）。

**免責事項：** 本ソフトウェアは完全無料・**無保証（AS-IS）** で提供されます。個人の余暇から生まれた小さな道具のため、個別の導入代行・カスタマイズ・動作サポートは行っておりません。ご自身の責任において自由にフォーク・改変し、大切な宿のためにご活用ください。