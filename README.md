# AIカロリー記録アプリ

自然文で食事内容を入力すると、GPT が食材とカロリーを整理し、Google スプレッドシートに記録してくれる食事記録アプリです。

MyGPT + GPT Actions + Google Apps Script + Google スプレッドシートだけで構成しており、認証や独自フロントを持たない最小構成で作っています。

## 作った理由

カロリー記録アプリはたくさんありますが、実際には次のような操作が面倒で続きませんでした。

- アプリを開く
- 入力画面に移動する
- 食品を1つずつ検索する
- 分量を個別に選ぶ
- 1食ごとに登録する

精度の高いアプリは多い一方で、入力の手間が継続のハードルになりやすいと感じました。

そこで、普段使っている AI のチャット画面からそのまま自然文で食事を記録できる仕組みを作りました。

たとえば、次のように入力できます。

```text
朝ごはんは無糖ヨーグルト100g、バナナ半分、目玉焼き、塩パン
```
これを GPT が解釈し、食材ごとの内訳と合計カロリーを推定したうえで Google スプレッドシートに保存します。


## できること

- 自然文から食事内容を記録できる
- 食材ごとの内訳を推定できる
- 合計カロリーを記録できる
- Google スプレッドシートにログを保存できる
- 日次集計と簡易ダッシュボードを表示できる

## 構成

このアプリは以下の構成で動きます。

```
ユーザー入力
  ↓
MyGPT
  ↓
GPT Actions
  ↓
Google Apps Script
  ↓
Google スプレッドシート
```

### 役割分担

- **MyGPT**
  - 自然文の解釈
  - 食材ごとの整理
  - カロリー推定
  - 保存用 JSON の生成
- **GPT Actions**
  - Apps Script の Web アプリ呼び出し
- **Google Apps Script**
  - リクエスト受信
  - スプレッドシートへの保存
- **Google スプレッドシート**
  - ログ保存
  - 日次集計
  - ダッシュボード表示

## 使用技術

- ChatGPT GPTs
- GPT Actions
- OpenAPI schema
- Google Apps Script
- Google スプレッドシート

## リポジトリ構成

```
.
├─ README.md
├─ gas
│  └─ main.gs
├─ openapi
│  └─ schema.sample.json
├─ prompts
│  └─ mygpt-instructions.md
└─ docs
   ├─ actions.md
   ├─ spreadsheet-structure.md
   └─ setup.md
```

## 各ファイルの説明

- `gas/main.gs`
  - Google Apps Script の保存処理です。
  - GPT Actions から受け取った JSON を `meal_logs` シートに保存します。
- `openapi/schema.sample.json`
  - GPT Actions 用の公開サンプルスキーマです。
  - 実際のデプロイ URL は含めず、差し替え前提の形にしています。
- `prompts/mygpt-instructions.md`
  - MyGPT に設定する指示文です。
  - 食事入力の解釈や JSON 化の方針を記述しています。
- `docs/actions.md`
  - GPT Actions の役割や OpenAPI schema の考え方をまとめています。
- `docs/spreadsheet-structure.md`
  - `meal_logs` / `daily_summary` / `dashboard` の構成をまとめています。
- `docs/setup.md`
  - 再現手順をまとめています。

## スプレッドシート構成

使用するシートは以下の3つです。

- `meal_logs`
- `daily_summary`
- `dashboard`

### meal_logs

食事1件ごとの元データを保存するメインシートです。

| 列  | 項目名             |
| --- | ------------------ |
| A   | timestamp          |
| B   | meal_type          |
| C   | input_text         |
| D   | estimated_calories |
| E   | confidence         |
| F   | items_json         |
| G   | note               |
| H   | date               |
| I   | month              |

### daily_summary

`meal_logs` をもとに日次集計を行うシートです。

### dashboard

今日の合計、直近7日の推移、最新ログを見やすく表示するシートです。

詳細は `docs/spreadsheet-structure.md` を参照してください。

## セットアップ方法

セットアップ手順は `docs/setup.md` にまとめています。

大まかな流れは以下です。

1. Google スプレッドシートを作成する
2. `meal_logs` / `daily_summary` / `dashboard` を用意する
3. Apps Script に `gas/main.gs` を貼る
4. Web アプリとしてデプロイする
5. OpenAPI schema を自分の URL に合わせて修正する
6. MyGPT に指示文を設定する
7. GPT Actions を設定する
8. 動作確認する

## 動作イメージ

### 入力例

夜ごはんは韓国風スープを3杯分、雑穀米135g、納豆

### 保存されるイメージ

- meal_type: `dinner`
- estimated_calories: `620`
- confidence: `high`
- items:
  - 韓国風スープ
  - 雑穀米
  - 納豆

## 設計方針

このアプリでは、まず「続けやすいこと」を優先しています。

そのため、以下のような方針を取っています。

- 入力は自然文ベース
- まずは最小構成で動かす
- 認証は入れない
- 独自 UI は作らない
- 保存先はスプレッドシートにする

高機能な食事管理サービスを作るというより、**入力のハードルを下げて記録を続けやすくすること** を重視しています。

## 制約

この構成は個人用のプロトタイプとして作っています。

そのため、以下の制約があります。

- カロリーは推定値であり、正確な栄養計算ではない
- GPT の解釈に依存するため、食品や量の推定にはぶれがある
- Apps Script はアクセス設定を `全員` にしないとうまく動作しなかった
- 実運用向けの認証や厳密な入力制御は入れていない

## 今後やりたいこと

- PFC の推定
- 週次 / 月次サマリ
- 食事傾向の分析
- 運動記録との連携
- 体重ログとの連携
- 入力補助の改善
- 保存ログの見やすさ改善

## このリポジトリについて

このリポジトリは、完成したプロダクトというより、**MyGPT と GPT Actions を使った最小構成の食事記録アプリの再現例** として公開しています。

同じように、

- AIチャットから入力したい
- スプレッドシートに記録したい
- まずは小さく作りたい

という用途の参考になればうれしいです。
