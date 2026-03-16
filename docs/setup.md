# セットアップ手順

このドキュメントでは、MyGPT + GPT Actions + Google Apps Script + Google スプレッドシートで動く食事記録アプリを再現する手順をまとめます。

## 前提

必要なものは以下です。

- Google アカウント
- Google スプレッドシート
- Google Apps Script
- ChatGPT の GPTs / Actions を使える環境

## このリポジトリに含まれるもの

- `gas/main.gs`
  - Google Apps Script の保存処理
- `openapi/schema.sample.json`
  - GPT Actions 用の公開サンプルスキーマ
- `prompts/mygpt-instructions.md`
  - MyGPT 用の指示文
- `docs/actions.md`
  - Actions の設計説明
- `docs/spreadsheet-structure.md`
  - スプレッドシート構成

---

# 1. Google スプレッドシートを作成する

新しい Google スプレッドシートを作成し、以下の3シートを用意します。

- `meal_logs`
- `daily_summary`
- `dashboard`

## meal_logs のヘッダを作成する

`meal_logs` シートの1行目に以下のヘッダを設定します。

| A1        | B1        | C1         | D1                 | E1         | F1         | G1   | H1   | I1    |
| --------- | --------- | ---------- | ------------------ | ---------- | ---------- | ---- | ---- | ----- |
| timestamp | meal_type | input_text | estimated_calories | confidence | items_json | note | date | month |

`daily_summary` と `dashboard` の構成や関数は `docs/spreadsheet-structure.md` を参照してください。

---

# 2. Apps Script プロジェクトを作成する

Google スプレッドシートから Apps Script を開きます。

手順例:

1. スプレッドシートを開く
2. `拡張機能` → `Apps Script`
3. 新しいスクリプトプロジェクトを作成する

## Apps Script にコードを貼る

`gas/main.gs` の内容を貼り付けます。

その際、少なくとも以下は自分の環境に合わせて修正してください。

- `SPREADSHEET_ID`
- 必要なら `SHEET_NAME`

---

# 3. Apps Script を Web アプリとしてデプロイする

Apps Script のコードを保存したら、Web アプリとしてデプロイします。

手順例:

1. 右上の `デプロイ` をクリック
2. `新しいデプロイ` を選択
3. 種類で `ウェブアプリ` を選択
4. 実行ユーザーを自分に設定
5. アクセスできるユーザーを **全員** に設定
6. デプロイする
7. 発行された URL を控える

この URL が GPT Actions から呼び出すエンドポイントになります。

## 補足

この構成では、Apps Script のアクセスできるユーザーを **全員** にしないとうまく動作しませんでした。  
限定公開の設定では GPT Actions から正常に呼び出せない場合があります。

そのため、まずは `全員` で動作確認する前提にしています。

---

# 4. OpenAPI schema を準備する

`openapi/schema.sample.json` をベースに、Apps Script の Web アプリ URL を自分用に差し替えます。

## 差し替える箇所

- `servers.url`
- `paths`

この構成では、Apps Script の URL を `servers.url` と `paths` の両方に設定しています。

一般的な OpenAPI の書き方とは少し異なりますが、GPT Actions 上ではこの形のほうが安定して動作しました。

---

# 5. MyGPT を作成する

ChatGPT の GPTs 作成画面で新しい GPT を作ります。
この GPT の役割は次の通りです。

- ユーザーの自然文から食事内容を整理する
- 食品ごとのカロリーを推定する
- 合計カロリーを算出する
- 保存用 JSON を Actions 経由で送る

## Instructions を設定する

### 名前

食事記録アシスタント

### 説明

ユーザーが送った食事内容や写真をもとに、カロリー推定を行い、外部の記録APIに保存する
指示

### 指示

`prompts/mygpt-instructions.md` の内容をベースに、「指示」 に貼り付けます。

### 会話のきっかけ

なし

### 知識

なし

### 推奨モデル

推奨モデルを使用しない

### 機能

ウェブ検索のみ有効

---

# 6. GPT Actions を設定する

作成した GPT の Actions 設定画面を開きます。

## 手順

1. 新しい Action を追加する
2. OpenAPI schema を貼り付ける
3. 保存する
4. テスト実行する

※認証はなし

## 動作確認のポイント

正しく設定できていれば、GPT が構造化した JSON を Apps Script に POST できるようになります。

Apps Script 側でエラーがなければ、`meal_logs` に新しい行が追加されます。

---

# 7. daily_summary と dashboard を設定する

`daily_summary` と `dashboard` のレイアウトや関数は `docs/spreadsheet-structure.md` を参照して設定します。

このリポジトリでは、以下の役割でシートを分けています。

- `meal_logs`
  - 元データの保存
- `daily_summary`
  - 日次集計
- `dashboard`
  - 表示用画面

---

# 8. 動作確認をする

ここまで設定したら、GPT から食事内容を入力して保存テストを行います。

## 入力例

```text
朝ごはんは無糖ヨーグルト100g、バナナ半分、目玉焼き、塩パン
```

## 確認ポイント

- GPT が食材ごとの内訳を出せるか
- 合計カロリーを算出できるか
- Action が正常に呼び出されるか
- `meal_logs` に1行追加されるか
- `daily_summary` に集計が反映されるか
- `dashboard` に表示されるか

---

# 9. よくある詰まりポイント

## Apps Script の URL が違う

公開用サンプルの URL をそのまま使うと動きません。  
自分の Web アプリ URL に差し替えてください。

## スプレッドシート ID が違う

Apps Script の `SPREADSHEET_ID` は、自分のスプレッドシートの ID に変更する必要があります。

## シート名が一致していない

Apps Script 側の `SHEET_NAME` と、スプレッドシート上の `meal_logs` が一致しているか確認してください。

## Apps Script の公開設定が限定されている

この構成では、Apps Script のアクセスできるユーザーを `全員` にしないと動作しませんでした。  
GPT Actions からの呼び出しが失敗する場合は、デプロイ設定を見直してください。

---

# 10. この構成の考え方

このアプリでは、既存のカロリー記録アプリのように1品ずつ入力するのではなく、自然文で食事を入力して記録できることを重視しています。

そのため、まずは以下の最小構成で成立するようにしています。

- GPT が自然文を解釈する
- Apps Script が保存する
- スプレッドシートが記録・集計・表示を担う

認証や複雑な画面は持たせず、まず続けやすいことを優先しています。
