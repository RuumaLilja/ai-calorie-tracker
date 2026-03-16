# GPT Actions 設定

このアプリでは、ChatGPT の Actions 機能を使って Google Apps Script の Web アプリを呼び出し、食事記録を Google スプレッドシートへ保存しています。

## 役割

Actions の役割は以下です。

- ChatGPT から構造化された食事記録データを送る
- Google Apps Script の Web API を呼び出す
- Google スプレッドシートの `meal_logs` シートに1行追加する

自然文の解釈やカロリー推定は GPT 側で行い、Apps Script 側は保存処理に責務を寄せています。

## 全体の流れ

1. ユーザーが食事内容を自然文で入力する
2. GPT が食材や量を整理し、カロリーを推定する
3. GPT が記録用 JSON を組み立てる
4. Action から Google Apps Script の Web アプリへ POST する
5. Apps Script が `meal_logs` シートへ保存する
6. 保存結果を GPT がユーザーへ返す

## 使用技術

- GPTs
- GPT Actions
- OpenAPI schema
- Google Apps Script
- Google スプレッドシート

## エンドポイントについて

Google Apps Script を Web アプリとしてデプロイし、その URL を Action の呼び出し先として使用しています。

実運用では Apps Script のデプロイ URL を `servers.url` と `paths` の両方に設定しています。

一般的な OpenAPI の書き方とは少し異なりますが、この構成のほうが GPT Actions 上で安定して動作しました。

## 公開用スキーマについて

GitHub には公開用のサンプルスキーマを配置しています。

- `openapi/schema.sample.json`

公開版では、実際の Apps Script のデプロイ URL は含めず、`YOUR_DEPLOYMENT_ID` のようなプレースホルダに置き換えています。

利用する場合は、自分の Apps Script の Web アプリ URL に差し替えてください。

## リクエスト項目

Action から Apps Script に送る主な項目は以下です。

| 項目名             | 型     | 内容                                           |
| ------------------ | ------ | ---------------------------------------------- |
| timestamp          | string | 記録日時                                       |
| meal_type          | string | 食事区分（breakfast / lunch / dinner / snack） |
| input_text         | string | ユーザーが入力した元の文章                     |
| estimated_calories | number | 推定合計カロリー                               |
| confidence         | string | 推定の確からしさ（high / medium / low）        |
| items              | array  | 食品ごとの内訳                                 |
| note               | string | 補足メモ                                       |

## リクエスト例

```json
{
  "timestamp": "2026-03-16T08:15:00+09:00",
  "meal_type": "breakfast",
  "input_text": "小岩井ヨーグルト無糖100g、冷凍ブルーベリー、冷凍バナナ半分、目玉焼き、シャウエッセン1本、塩パン、プレーンベーグル、コーヒー牛乳入り（無糖）",
  "estimated_calories": 720,
  "confidence": "medium",
  "items": [
    {
      "name": "小岩井ヨーグルト無糖",
      "amount_text": "100g",
      "calories": 60
    },
    {
      "name": "冷凍ブルーベリー",
      "amount_text": "少量",
      "calories": 25
    },
    {
      "name": "バナナ",
      "amount_text": "1/2本",
      "calories": 45
    },
    {
      "name": "目玉焼き",
      "calories": 90
    },
    {
      "name": "シャウエッセン",
      "amount_text": "1本",
      "calories": 65
    },
    {
      "name": "塩パン",
      "amount_text": "1個",
      "calories": 140
    },
    {
      "name": "プレーンベーグル",
      "amount_text": "1個",
      "calories": 250
    },
    {
      "name": "コーヒー（牛乳入り・無糖）",
      "amount_text": "1杯",
      "calories": 40
    }
  ],
  "note": "量は一般的な目安で推定"
}
```

## レスポンス例

保存成功時は次のような JSON を返します。

```json
{
  "ok": true,
  "message": "saved",
  "saved_at": "2026-03-16T08:15:00+09:00",
  "row": 2
}
```

エラー時は次のような JSON を返します。

```json
{
  "ok": false,
  "error": "Error: ..."
}
```

## Apps Script 側の保存内容

Apps Script では受け取ったデータを `meal_logs` シートへ保存します。

保存列は以下です。

| 列  | 項目名             | 内容                             |
| --- | ------------------ | -------------------------------- |
| A   | timestamp          | 記録日時                         |
| B   | meal_type          | 食事区分                         |
| C   | input_text         | 元の入力文                       |
| D   | estimated_calories | 推定合計カロリー                 |
| E   | confidence         | 推定の確からしさ                 |
| F   | items_json         | `items` を JSON 文字列化したもの |
| G   | note               | 補足メモ                         |
| H   | date               | `yyyy/MM/dd` 形式の日付          |
| I   | month              | `yyyy-MM` 形式の月               |

`date` と `month` は Apps Script 側で `timestamp` から生成しています。

## 設計上のポイント

### 1. GPT 側で自然文を構造化している

Apps Script 側では自然文の解析を行わず、GPT が整えたデータをそのまま保存します。

これにより、保存処理をシンプルに保てます。

### 2. 食品内訳を `items` で持たせている

合計カロリーだけでなく、どの食品をどう見積もったかも残せるようにしています。

これにより、将来的に以下のような拡張がしやすくなります。

- 食品別の集計

- PFC の追加

- 食事傾向の分析

- ダッシュボードの強化

### 3. 写真関連の項目は持たせていない

このアプリでは写真ファイル自体は保存していません。

そのため、まずは「自然文で食事記録を残す」ことに絞り、JSON とスプレッドシートの項目も最小限にしています。

### 4. 認証なしの最小構成にしている

個人用プロトタイプとして、まず小さく動かすことを優先し、認証なしの構成にしています。

そのため、GitHub に公開しているスキーマでは実際のデプロイ URL を含めていません。

## 差し替えが必要な箇所

この構成を再利用する場合は、以下を自分用に変更してください。

- Apps Script のデプロイ URL

- スプレッドシート ID

- meal_type の定義

- 保存したい項目

- GPT 側の指示文

## 関連ファイル

- `openapi/schema.sample.json`: 公開用 OpenAPI スキーマ

- `gas/main.gs`: Google Apps Script の保存処理

- `docs/spreadsheet-structure.md`: スプレッドシート構成

- `docs/setup.md`: セットアップ手順
