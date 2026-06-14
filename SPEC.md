# Browser History Link Title 仕様書

## 概要

Browser History Link Title は、Obsidian 上で URL を Markdown リンク形式へ変換する Community Plugin である。

通常のタイトル取得系プラグインと異なり、まずローカルの Chrome 履歴からタイトルを取得することで、

* 認証が必要なページ（社内Wiki、GitHub Enterprise、Jira、Confluence 等）にも対応しやすい
* 不要な Web リクエストを削減できる
* プライバシーに配慮した動作を実現する

ことを目的とする。

初期版（v1.0）では Chrome のみ対応する。

---

# プラグイン情報

## プラグイン名

```text
Browser History Link Title
```

## 説明文（Community Plugins 向け）

```text
Convert pasted URLs into Markdown links using titles from your local browser history.
```

## README 用説明

Browser History Link Title は、貼り付けた URL を Markdown リンクへ変換します。

通常の Web タイトル取得ではなく、まずローカルの Chrome 履歴からタイトルを検索するため、認証が必要なページや社内システムのリンクにも対応しやすく、不要な通信を削減できます。

ブラウザ履歴はローカルでのみ利用され、外部へ送信されることはありません。必要に応じて、履歴に存在しない場合のみ Web 取得を利用できます。

本プラグインは Obsidian Desktop のみを対象とします。

---

# 実装方針

* Vanilla JavaScript を使用する
* Obsidian API を利用する
* TypeScript は使用しない
* Unit Test を実装する
* シンプルさを重視する
* 外部サービスへのデータ送信は行わない

---

# 基本機能

## URL ペースト時の自動変換

エディタへ貼り付けられた内容が「単一の URL」である場合、Markdown リンクへ変換する。

貼り付け時は、まず URL をそのまま貼り付ける。

その後、非同期でタイトル取得を行い、安全に置換可能な場合のみ Markdown リンクへ置換する。

### 入力

```text
https://example.com
```

### 出力

```md
[Example Domain](https://example.com)
```

---

## 前後の空白・改行

前後に空白や改行のみが含まれる場合は trim した上で判定する。

### 対象

```text

  https://example.com

```

↓

```md
[Example Domain](https://example.com)
```

---

## 自動変換しないケース

以下の場合は何も行わない。

### URL 以外の文字列を含む

```text
see https://example.com
```

### 複数 URL を含む

```text
https://example.com https://example.org
```

### 除外ドメインに一致する

設定された除外ドメインに一致する URL。

### 既に Markdown リンク内である

既存の Markdown リンクの編集・再取得は行わない。

例：

```md
[Google](https://google.com)
```

に対しては何も行わない。

### 判定不能

Markdown リンク内かどうか、安全に置換可能かどうかの判定ができない場合は何も行わない。

---

# タイトル取得

## タイトル取得順序

1. Chrome 履歴を検索する
2. タイトルが見つかった場合はそれを利用する
3. タイトルが見つからず、Web フォールバックが ON の場合は Web 取得を行う
4. Web 取得に成功した場合はそのタイトルを利用する
5. Web 取得に失敗した場合は URL のままとする
6. Web フォールバックが OFF の場合は URL のままとする

---

# Web フォールバック

## 設定

```text
ON
OFF
```

### デフォルト

```text
ON
```

## 動作

Chrome 履歴にタイトルが存在しない場合のみ Web 取得を行う。

Web フォールバックが OFF の場合は、一切 HTTP リクエストを行わない。

Chrome 履歴ファイルが見つからない場合でも、Web フォールバックが ON であれば Web 取得を行ってよい。

---

# Chrome 履歴参照

## 対応ブラウザ

v1.0：

```text
Chrome のみ
```

## 対応環境

v1.0：

```text
Obsidian Desktop のみ
```

## 履歴ファイル探索

Chrome History Path が設定されている場合は、そのパスを最優先で使用する。

未設定の場合は、主要デスクトップ環境で一般的な既定パスを順に探索する。

既定パス候補のうち、最初に見つかった既読可能な History ファイルを利用する。

一般的な既定パスを探索する際は、Chrome の主要なプロファイル候補も順に探索してよい。

どの候補も利用できない場合は Chrome 履歴未検出として扱う。

## 履歴検索

正規化後 URL の完全一致検索を行う。

履歴タイトルが存在する場合はそれを利用する。

履歴に URL は存在しても、タイトルが空文字または空白のみの場合は未ヒットとして扱う。

## 履歴 DB の扱い

Chrome 起動中のロック対策として、History DB を直接開いてはならない。

以下の手順で処理する。

1. History ファイルを一時ディレクトリへコピーする
2. コピー先 SQLite を参照する
3. 検索する
4. 接続を閉じる
5. 一時ファイルを削除する

---

# URL 判定

URL 判定は厳密に行う。

対象：

```text
http://
https://
```

で始まる URL。

貼り付け文字列は前後の空白・改行を trim した上で判定する。

単一文字列として妥当な URL のみを対象とし、URL 以外の文字列を含む場合や複数 URL を含む場合は対象外とする。

判定不能な場合は対象外とする。

## URL 正規化

実用性を優先し、履歴検索前に URL を正規化する。

正規化ルールは以下とする。

1. 前後の空白・改行を除去する
2. ホスト名を小文字化する
3. 既定ポート `:80` `:443` を除去する
4. 空パスは `/` と同等として扱う
5. フラグメント `#...` は履歴検索時には無視する

クエリ文字列は保持する。

履歴検索は、正規化後 URL の完全一致のみを行う。

正規化後 URL でも履歴ヒットしない場合は、第2段階の履歴再検索は行わず、そのまま Web フォールバック判定へ進む。

判定ロジックには Unit Test を実装する。

---

# 選択文字列へのリンク化

## 機能

文字列を選択した状態で URL を貼り付けた場合、

### 入力

選択中：

```text
Obsidian公式サイト
```

貼り付け：

```text
https://obsidian.md
```

↓

### 出力

```md
[Obsidian公式サイト](https://obsidian.md)
```

## 設定

```text
ON
OFF
```

### デフォルト

```text
ON
```

## 備考

* この機能ではタイトル取得を行わない。
* 既に Markdown リンクとなっている選択範囲では何もしない。
* 判定不能な場合は何もしない。

---

# 設定項目

## Web フォールバック

```text
ON
OFF
```

### デフォルト

```text
ON
```

---

## Chrome History Path

Chrome History ファイルの参照先を指定できる。

未設定の場合は、主要デスクトップ環境で一般的な既定パスを順に探索する。

### デフォルト

```text
空欄
```

---

## 選択文字列リンク化

```text
ON
OFF
```

### デフォルト

```text
ON
```

---

## 除外ドメイン

複数指定可能。

例：

```text
example.com
internal.example.com
localhost
```

一致する URL には反応しない。

ホスト名、サブドメイン、ポート付きホスト、IP アドレスを対象にする。

例：

* ドメイン名を指定した場合は、そのドメイン自体とサブドメインを除外対象とする
* 例：`example.com` を設定した場合、`example.com` と `internal.example.com` は一致する
* `badexample.com` のような別ドメインには一致しない
* `localhost` を指定した場合は、ポート番号の有無を問わず `localhost` に一致する
* 例：`localhost` を設定した場合、`localhost` と `localhost:3000` は一致する
* IP アドレスを指定した場合は、その IP アドレス自体にのみ一致する
* 例：`127.0.0.1` を設定した場合、`127.0.0.1` と `127.0.0.1:3000` は一致するが、`127.0.0.2` には一致しない
* CIDR などの範囲指定は v1.0 では対応しない

# Unit Test

以下について Unit Test を実装する。

---

## URL 判定

### 単一 URL

入力：

```text
https://example.com
```

期待結果：

```text
有効な単一URLとして判定される
```

---

### 前後の空白・改行

入力：

```text

  https://example.com

```

期待結果：

```text
trim後、有効な単一URLとして判定される
```

---

### URL以外の文字列を含む

入力：

```text
see https://example.com
```

期待結果：

```text
単一URLではないと判定される
```

---

### 複数URL

入力：

```text
https://example.com https://example.org
```

期待結果：

```text
単一URLではないと判定される
```

---

### 空文字

入力：

```text
```

期待結果：

```text
単一URLではないと判定される
```

---

### 既定ポート

入力：

```text
https://example.com:443/path
```

期待結果：

```text
有効な単一URLとして判定される
```

---

### フラグメント付き

入力：

```text
https://example.com/page#section
```

期待結果：

```text
有効な単一URLとして判定される
```

---

# URL 正規化

以下のケースについてテストを実装する。

---

## 末尾スラッシュ補正

入力：

```text
https://example.com
```

期待結果：

```text
履歴検索用 URL として https://example.com/ と同等に扱われる
```

---

## ホスト名の小文字化

入力：

```text
https://EXAMPLE.com/path
```

期待結果：

```text
ホスト名が小文字化される
```

---

## 既定ポート除去

入力：

```text
https://example.com:443/path
```

期待結果：

```text
履歴検索時に既定ポートが除去される
```

---

## フラグメント除去

入力：

```text
https://example.com/page#section
```

期待結果：

```text
履歴検索時にフラグメントが無視される
```

---

# 除外ドメイン判定

以下のケースについてテストを実装する。

---

## 完全一致

除外ドメイン：

```text
example.com
```

URL：

```text
https://example.com/page
```

期待結果：

```text
除外対象となる
```

---

## サブドメイン一致

除外ドメイン：

```text
example.com
```

URL：

```text
https://internal.example.com/page
```

期待結果：

```text
除外対象となる
```

---

## 非一致

除外ドメイン：

```text
example.com
```

URL：

```text
https://google.com
```

期待結果：

```text
除外対象とならない
```

---

## ポート付きホスト

除外ドメイン：

```text
localhost
```

URL：

```text
http://localhost:3000/page
```

期待結果：

```text
除外対象となる
```

---

## IP アドレス一致

除外ドメイン：

```text
127.0.0.1
```

URL：

```text
http://127.0.0.1:8080/page
```

期待結果：

```text
除外対象となる
```

---

## 誤一致しない

除外ドメイン：

```text
example.com
```

URL：

```text
https://badexample.com/page
```

期待結果：

```text
除外対象とならない
```

---

# タイトル取得

以下のケースについてテストを実装する。

---

## Chrome履歴ヒット

条件：

* Chrome履歴にタイトルが存在する
* Webフォールバックは任意

期待結果：

```text
Chrome履歴のタイトルを利用する
Web取得は行わない
```

---

## Chrome履歴未検出＋Web成功

条件：

* Chrome履歴ファイルが見つからない
* Webフォールバック ON
* Web取得成功

期待結果：

```text
Web取得したタイトルを利用する
```

---

## Chrome履歴ミス＋Web成功

条件：

* Chrome履歴に存在しない
* Webフォールバック ON
* Web取得成功

期待結果：

```text
Web取得したタイトルを利用する
```

---

## Chrome履歴ミス＋Web失敗

条件：

* Chrome履歴に存在しない
* Webフォールバック ON
* Web取得失敗

期待結果：

```text
URLのままとする
```

---

## Webフォールバック OFF

条件：

* Chrome履歴に存在しない
* Webフォールバック OFF

期待結果：

```text
HTTPリクエストを行わない
URLのままとする
```

---

## Chrome履歴タイトル空文字

条件：

* Chrome履歴に URL は存在する
* 履歴タイトルが空文字または空白のみ
* Webフォールバック ON

期待結果：

```text
Chrome履歴ヒットとはみなさず、Webフォールバック判定へ進む
```

---

## 除外ドメイン一致時

条件：

* URL が除外ドメインに一致する
* Webフォールバック ON

期待結果：

```text
Chrome履歴検索およびWeb取得を行わず、何も変換しない
```

---

# 選択文字列リンク化

以下のケースについてテストを実装する。

---

## ON

設定：

```text
選択文字列リンク化 = ON
```

選択文字列：

```text
Obsidian公式サイト
```

貼り付け：

```text
https://obsidian.md
```

期待結果：

```md
[Obsidian公式サイト](https://obsidian.md)
```

---

## OFF

設定：

```text
選択文字列リンク化 = OFF
```

期待結果：

```text
通常の貼り付け動作を行う
```

---

## Markdownリンク内

入力：

```md
[Google](https://google.com)
```

期待結果：

```text
何も行わない
```

---

## 判定不能

条件：

* 選択範囲またはカーソル位置が、Markdown リンク内かどうか安全に判定できない

期待結果：

```text
何も行わない
```

---

# 非同期置換

以下のケースについてテストを実装する。

---

## 貼り付け後に正常置換

条件：

* 単一 URL を貼り付ける
* 貼り付け直後の挿入範囲が未変更
* タイトル取得成功

期待結果：

```text
貼り付けた URL が Markdown リンクへ置換される
```

---

## 貼り付け後に編集済み

条件：

* 単一 URL を貼り付ける
* タイトル取得完了前に、貼り付け範囲または周辺がユーザーによって変更される

期待結果：

```text
壊れる可能性がある場合は置換を行わず、URL をそのまま保持する
```

---

## 判定不能な範囲

条件：

* 置換対象範囲を安全に特定できない

期待結果：

```text
置換を行わず、URL をそのまま保持する
```

---

# 非対応（v1.0）

以下は v1.0 の対象外とする。

* Firefox 対応
* Edge 対応
* Safari 対応
* 複数ブラウザ同時検索
* URL 一括変換コマンド
* Markdown 文書全体の変換
* 既存 Markdown リンクの再取得
* URL 短縮サービス対応
* Chrome プロファイル切り替え対応

---

# プライバシーポリシー

本プラグインは、ローカルのブラウザ履歴データベースを URL とタイトルの照合のためにのみ利用する。

ブラウザ履歴データを外部へ送信することはない。

Web フォールバックを有効にした場合のみ、Chrome履歴に存在しない URL に対してタイトル取得のための HTTP リクエストを行う。

本プラグインは Obsidian Desktop のみを対象とする。

---

# 実装上の注意事項

## History DB の直接参照禁止

Chrome の History DB は Chrome 起動中にロックされる可能性があるため、直接参照してはならない。

以下の手順で処理すること。

1. History ファイルを一時ディレクトリへコピーする
2. コピー先 SQLite を参照する
3. 必要な検索を行う
4. 接続を閉じる
5. 一時ファイルを削除する

---

## 履歴検索方式

正規化後 URL の完全一致検索を行う。

部分一致検索は行わない。

---

## Webフォールバックの実行条件

Web取得は以下の条件をすべて満たした場合のみ行う。

* Chrome履歴に一致するタイトルが存在しない
  * Chrome履歴ファイル未検出を含む
* Webフォールバック設定が ON
* URL が除外ドメインに一致しない

---

## エラー処理

以下のエラーが発生した場合でも、Obsidian の編集体験を阻害してはならない。

* History DB のコピー失敗
* SQLite 読み取り失敗
* Chrome履歴ファイル未検出
* Web取得失敗
* タイトル解析失敗
* 想定外の例外

これらの場合はログ出力を行い、元の URL をそのまま保持する。

## 非同期置換時の安全条件

貼り付け後の非同期置換では、貼り付け直後に挿入した文字列範囲が未変更であることを確認できた場合のみ置換する。

後続のユーザー操作やエディタ状態の変化により、別位置を書き換える可能性がある場合は置換を行わない。

安全に判定できない場合は置換を行わない。

---

# 完了条件

v1.0 の完了条件は以下を満たすこと。

* 単一URL貼り付けによる Markdown リンク化が動作する
* Chrome履歴からタイトル取得できる
* Chrome履歴に存在しない場合、設定に応じて Web フォールバックできる
* 選択文字列へのリンク化が動作する
* 除外ドメインが機能する
* Unit Test が実装され、すべて成功する
* README およびプライバシーポリシーが整備されている
* Community Plugin として公開可能な品質である
