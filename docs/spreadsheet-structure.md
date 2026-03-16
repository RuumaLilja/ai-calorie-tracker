# スプレッドシート構成

このアプリでは、Google スプレッドシートを簡易データベース兼ダッシュボードとして利用しています。

使用しているシートは以下の3つです。

- `meal_logs`
- `daily_summary`
- `dashboard`

## 全体像

### `meal_logs`

食事1回ごとの記録を保存するメインシートです。  
GPT Actions と Google Apps Script から保存される元データを保持します。

### `daily_summary`

`meal_logs` をもとに、日単位で摂取カロリーを集計するシートです。  
日別の合計値や食事回数の把握に使います。

### `dashboard`

記録状況を見やすく確認するための表示用シートです。  
`daily_summary` と `meal_logs` を参照し、今日の状況・直近7日・最新ログを一覧表示します。

---

# 1. meal_logs

## 役割

食事記録の元データを1行ずつ保存するシートです。  
ユーザーが自然文で入力した内容と、GPT が推定したカロリー結果を記録します。

このシートを基準に、`daily_summary` や `dashboard` を作成します。

## カラム構成

| 列  | 項目名             | 内容                                           |
| --- | ------------------ | ---------------------------------------------- |
| A   | timestamp          | 記録日時（ISO8601）                            |
| B   | meal_type          | 食事区分（breakfast / lunch / dinner / snack） |
| C   | input_text         | ユーザーが入力した元の文章                     |
| D   | estimated_calories | 推定合計カロリー                               |
| E   | confidence         | 推定の確からしさ（high / medium / low）        |
| F   | items_json         | 食品内訳を JSON 文字列化したもの               |
| G   | note               | 補足メモ                                       |
| H   | date               | `yyyy/MM/dd` 形式の日付                        |
| I   | month              | `yyyy-MM` 形式の月                             |

## 保存例

| timestamp                 | meal_type | input_text                                                                                                                                  | estimated_calories | confidence | items_json                                                           | note                   | date       | month   |
| ------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -----------------: | ---------- | -------------------------------------------------------------------- | ---------------------- | ---------- | ------- |
| 2026-03-16T08:00:00+09:00 | breakfast | 小岩井ヨーグルト無糖100g、冷凍ブルーベリー、冷凍バナナ半分、目玉焼き、シャウエッセン1本、塩パン、プレーンベーグル、コーヒー牛乳入り（無糖） |                720 | medium     | [{"name":"小岩井ヨーグルト無糖","amount_text":"100g","calories":60}] | 量は一般的な目安で推定 | 2026/03/16 | 2026-03 |

## 補足

- `items` は配列のままセル保存しづらいため、Apps Script 側で JSON 文字列に変換して保存しています。
- `date` と `month` は Apps Script 側で `timestamp` から生成しています。
- 写真ファイル自体は保存していないため、写真関連の列は持たせていません。
- まずは「自然文で食事を記録し、推定カロリーを残す」ことに絞った最小構成です。

---

# 2. daily_summary

## 役割

`meal_logs` のデータを日単位で集計するシートです。  
1日の総摂取カロリーや食事回数を把握するために利用します。

## 主な用途

- 1日の合計摂取カロリー確認
- 朝昼夜間食ごとの摂取カロリー確認
- 記録回数の確認
- 推定の確からしさの傾向確認

## カラム構成

| 列  | 項目名                  | 内容                       |
| --- | ----------------------- | -------------------------- |
| A   | date                    | 対象日                     |
| B   | total_calories          | その日の合計摂取カロリー   |
| C   | breakfast_calories      | 朝食の摂取カロリー合計     |
| D   | lunch_calories          | 昼食の摂取カロリー合計     |
| E   | dinner_calories         | 夕食の摂取カロリー合計     |
| F   | snack_calories          | 間食の摂取カロリー合計     |
| G   | meal_count              | 記録された食事回数         |
| H   | high_confidence_count   | confidence = high の件数   |
| I   | medium_confidence_count | confidence = medium の件数 |
| J   | low_confidence_count    | confidence = low の件数    |

## レイアウト

- `A1`: `daily_summary`
- `A3:J3`: ヘッダ行
- `A4` 以降: 日次集計データ

## ヘッダ

| セル | 値                      |
| ---- | ----------------------- |
| A3   | date                    |
| B3   | total_calories          |
| C3   | breakfast_calories      |
| D3   | lunch_calories          |
| E3   | dinner_calories         |
| F3   | snack_calories          |
| G3   | meal_count              |
| H3   | high_confidence_count   |
| I3   | medium_confidence_count |
| J3   | low_confidence_count    |

## 関数

### 日付一覧

`A4`

```
=SORT(UNIQUE(FILTER(meal_logs!H2:H, meal_logs!H2:H<>"")))
```

### 合計カロリー

`B4`

```
=IF(A4="","",SUMIF(meal_logs!H:H,A4,meal_logs!D:D))
```

### 朝食カロリー

`C4`

```
=IF(A4="","",SUMIFS(meal_logs!D:D, meal_logs!H:H, A4, meal_logs!B:B, "breakfast"))
```

### 昼食カロリー

`D4`

```
=IF(A4="","",SUMIFS(meal_logs!D:D, meal_logs!H:H, A4, meal_logs!B:B, "lunch"))
```

### 夕食カロリー

`E4`

```
=IF(A4="","",SUMIFS(meal_logs!D:D, meal_logs!H:H, A4, meal_logs!B:B, "dinner"))
```

### 間食カロリー

`F4`

```
=IF(A4="","",SUMIFS(meal_logs!D:D, meal_logs!H:H, A4, meal_logs!B:B, "snack"))
```

### 記録回数

`G4`

```
=IF(A4="","",COUNTIF(meal_logs!H:H,A4))
```

### high 件数

`H4`

```
=IF(A4="","",COUNTIFS(meal_logs!H:H,A4, meal_logs!E:E, "high"))
```

### medium 件数

`I4`

```
=IF(A4="","",COUNTIFS(meal_logs!H:H,A4, meal_logs!E:E, "medium"))
```

### low 件数

`J4`

```
=IF(A4="","",COUNTIFS(meal_logs!H:H,A4, meal_logs!E:E, "low"))
```

## 補足

- `A4:J4` の数式を下方向へコピーして使います。
- `meal_logs` の `date` 列を集計キーにすることで、日次集計をシンプルにしています。
- 集計と表示を分けることで、後から拡張しやすい構成にしています。

---

# 3. dashboard

## 役割

ユーザーが記録結果を見やすく確認するための表示用シートです。  
保存先ではなく、参照と可視化を目的としたシートです。

## 主な用途

- 今日の摂取カロリー確認
- 朝昼夜間食の内訳確認
- 目標カロリーとの差分確認
- 直近7日分の推移確認
- 最新の食事記録確認

## レイアウト概要

### 上段

- 今日の日付
- 今日の合計カロリー
- 朝昼夜間食の内訳
- 記録回数
- 目標 kcal
- 残り / 超過

### 中段

- 直近7日分の日次サマリ
- 直近7日分の摂取カロリーグラフ

### 下段

- 最新の食事ログ5件

---

## セル配置

### タイトル・日付

| セル | 内容       |
| ---- | ---------- |
| A1   | dashboard  |
| A3   | today      |
| B3   | 当日の日付 |

`B3`

```
=TODAY()
```

### 今日のサマリ

| セル | 内容               |
| ---- | ------------------ |
| A5   | 今日の合計カロリー |
| A6   | 朝食               |
| A7   | 昼食               |
| A8   | 夕食               |
| A9   | 間食               |
| A10  | 記録回数           |

| セル | 関数                                                             |
| ---- | ---------------------------------------------------------------- |
| B5   | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!B:B), 0)` |
| B6   | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!C:C), 0)` |
| B7   | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!D:D), 0)` |
| B8   | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!E:E), 0)` |
| B9   | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!F:F), 0)` |
| B10  | `=IFERROR(XLOOKUP(B3, daily_summary!A:A, daily_summary!G:G), 0)` |

### 目標との差分

| セル | 内容        |
| ---- | ----------- |
| D3   | 目標 kcal   |
| E3   | 1400        |
| D5   | 残り / 超過 |
| E5   | 差分        |

`E5`

```
=E3-B5
```

- プラスなら目標までの残り
- マイナスなら目標超過

### 直近7日サマリ

| セル | 内容           |
| ---- | -------------- |
| A14  | 直近7日        |
| A16  | date           |
| B16  | total_calories |
| C16  | meal_count     |

`A17`

```
=SORT(
  QUERY(
    SORT(daily_summary!A4:G, 1, FALSE),
    "select Col1, Col2, Col7 where Col1 is not null limit 7",
    0
  ),
  1,
  TRUE
)
```

この式で以下をまとめて表示します。

- date
- total_calories
- meal_count

### 最新ログ

| セル | 内容               |
| ---- | ------------------ |
| A26  | 最新ログ           |
| A28  | timestamp          |
| B28  | meal_type          |
| C28  | input_text         |
| D28  | estimated_calories |
| E28  | confidence         |

`A29`

```
=QUERY(
  meal_logs!A2:E,
  "select A, B, C, D, E where A is not null order by A desc limit 5",
  0
)
```

---

## グラフ

`dashboard` には、直近7日分の摂取カロリー推移を表示する棒グラフを配置します。

### 元データ

- `A16:B23`

### グラフ種類

- 縦棒グラフ

### タイトル

- `直近7日の摂取カロリー`

### 目的

- 日ごとの摂取カロリー推移を視覚的に確認する
- 記録の継続状況を把握しやすくする

---

# シート間の関係

```
meal_logs
  ↓
daily_summary
  ↓
dashboard
```

- `meal_logs` が元データ
- `daily_summary` が日次集計
- `dashboard` が表示用画面

このように役割を分けることで、構成をシンプルに保ちながら拡張しやすくしています。

---

# 設計意図

## 1. 元データを中心にした構成

最も重要なのは、ユーザーの入力内容と推定結果を記録として残すことです。  
そのため `meal_logs` を中心に構成しています。

## 2. 集計用シートと表示用シートを分離した

集計と表示を同じシートにまとめると、後から見直しや拡張がしづらくなります。  
`daily_summary` と `dashboard` を分けることで、責務を明確にしています。

## 3. 最小構成から始められる

個人利用のカロリー記録アプリとして、まずは以下が分かれば十分です。

- 何を食べたか
- 推定何 kcal か
- 1日合計でどのくらいか

この3点を最短で実現するために、シンプルな3シート構成にしています。

---

# 今後の拡張案

将来的には、以下のような項目や集計を追加できます。

- タンパク質 / 脂質 / 炭水化物
- 食材カテゴリ
- 満足度や空腹度
- 体重や運動記録との連携
- 週次 / 月次サマリ
- グラフの追加
- ダッシュボードの自動整形

現在は「続けやすさ」と「実装の軽さ」を優先し、最小限の構成にしています。
