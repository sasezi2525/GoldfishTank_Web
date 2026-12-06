# デジタル水槽 スマホブラウザ版 v1.0.0

S3を接続せずに動作します。画面をタップすると餌を落とします。「音」を押すとポンプ音が鳴り、餌やりに短い効果音が付きます。「設定」で背景、金魚、時計などを変更できます。

## スマホで開く

1. ZIPをPCで展開し、START-LAN.cmdを実行します。WindowsでPython 3が必要です。
2. スマホをPCと同じWi-Fiに接続します。PCでipconfigを実行してWi-FiのIPv4アドレスを確認します。
3. スマホのブラウザで http://PCのIPv4アドレス:8765/ を開きます。例えばPCが192.168.1.20なら http://192.168.1.20:8765/ です。PCの起動ウィンドウを閉じると配信が停止します。

Aquarium.htmlは画像とコードを内蔵した単体ファイルです。JavaScriptを実行できるブラウザで直接開けます。スマホのファイルプレビューで操作できないときは、上記のWi-Fi経由で開いてください。ウェブサーバーへ配置する場合は、index.html、app.js、style.css、manifest.webmanifest、sw.js、assetsを同じフォルダ構成で公開してください。HTTPSで配信すると、対応ブラウザでホーム画面に追加し、初回読み込み後にオフラインでも水槽を開けます。

時計はスマホの時刻を使用します。設定はブラウザに保存し、写真は開いている間だけ使用します。天気・警報は初期状態でオフです。オンにすると地域に応じて Open-Meteo と気象庁へブラウザから直接問い合わせます。取得できない情報は表示しません。音は「音」を押してから再生します。

START-LAN.cmd uses a local cache for JMA alerts. Direct file and static-host copies can only show alerts when the browser can access the JMA feed.
