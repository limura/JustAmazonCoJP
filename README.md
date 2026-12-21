amazon.co.jp での検索結果から、マーケットプレイス等を排除して amazon.co.jp のものだけにする chrome extension
 
https://chrome.google.com/webstore/detail/just-amazon-jp/onlpmlkjcaeiajmonbeioinniidpiooa にて公開してます。

## Chrome での回帰テスト

Node.js と Chrome をインストールし、`node tests/chrome-tab-rules.cjs` を実行します。
Windows の標準インストール先以外の Chrome を使う場合は、環境変数 `JUST_AMAZON_CHROME_PATH` に実行ファイルのパスを指定してください。

テストは一時プロファイルで拡張機能を読み込み、実際の Amazon.co.jp への検索で、タブ間のフィルタの独立性と Amazon Haul の除外を確認します。インターネット接続が必要です。切り替え処理は DevTools 経由で呼び出します。
