amazon.co.jp での検索結果から、マーケットプレイス等を排除して amazon.co.jp のものだけにする chrome extension
 
https://chrome.google.com/webstore/detail/just-amazon-jp/onlpmlkjcaeiajmonbeioinniidpiooa にて公開してます。

## Chrome での回帰テスト

Node.js と Chrome をインストールし、`node tests/chrome-tab-rules.cjs` を実行します。
Windows の標準インストール先以外の Chrome を使う場合は、環境変数 `JUST_AMAZON_CHROME_PATH` に実行ファイルのパスを指定してください。

テストは一時プロファイルで拡張機能を読み込み、実際の Amazon.co.jp への検索で、タブ間のフィルタの独立性と Amazon Haul の除外を確認します。インターネット接続が必要です。切り替え処理は DevTools 経由で呼び出します。

## 更新履歴

- Version 3.0.0: Manifest V3 に移行しました。動作原理などなど変わっています。

- Version 3.0.1: ON/OFFの動作周りを少し変更しました。(Version 2.* の頃までのタブ毎の管理が残っていたので利用しないようにしました)

- Version 3.0.2: アイコンと適用されている状態が異なる場合がる問題を修正

- Version 3.0.3: タブを開いた時の初期値が OFF になっていた問題を修正

- Version 3.0.4: https://www.amazon.co.jp/stores/... のURLで誤動作に対応

- Version 3.0.5: Amazon Haul では動作しないように変更

- Version 3.0.6: 「直販のみ」と「業者も表示」をタブごとに切り替えられるようにし、別のタブの検索結果に影響する問題を修正しました。「業者も表示」に切り替えた際に再読み込みが繰り返される問題も修正し、MIT ライセンスを追加しました。
