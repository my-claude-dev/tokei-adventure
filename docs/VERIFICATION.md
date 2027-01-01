# 引継ぎパッケージ検証結果（2027-01-01）

> この文書は引継ぎ時点（改修前）の記録。改修後の仕様と未確認事項は HANDOFF.md、確認手順は TEST_CHECKLIST.md を参照。

## 原本
初回提供の公開用 ZIP を取得し、index.html、README.md、.gitignore を変更せず展開して baseline/ に収録した。
元ZIPのSHA-256:
a75b706bc45616d17cd37dd4a6df28889eba2ab232a8be51ce1124c99c851363

baseline/SHA256SUMS.txt で3ファイルの同一性を確認できる。
GitHubの現在のコード・コミットとは比較していない。既存GitHubのコードを正本とする。

## 今回実行
Node.js v24.24.0 で tests/baseline-smoke.cjs を baseline/index.html に対して実行し、正常終了。
- 12時間循環と時刻の変換、短針・長針の角度指定
- レベルごと200セッション、合計1,000セッション/10,000問の出題範囲・問題構成・重複なし・3択の一意性
- 各刻みにおける全候補時刻の選択肢生成チェック
- 初回正解時のみ加点、誤答やヒント後は加点なし、二重加点拒否
- 8/10で次ステージ解放、最高成績維持、上限ステージ、星の閾値
- 模擬localStorageにおける保存/復元・壊れたJSONからの初期化

出力：
PASS: time arithmetic, clock angles, 1,000 randomly generated sessions / 10,000 questions, choices, scoring, unlocking, simulated persistence, star thresholds.

## 検証範囲の限界
今回はDOMやlocalStorageをスタブ化したロジック検証であり、実ブラウザの操作や画面表示・音声・永続化を証明するものではない。
初回制作時にはChromiumテスト環境で5ステージ50問・ヒント・ドラッグ・スマホ横幅などの検証を実施したという前回報告があるが、今回の改修前に実環境で再確認する。
Vercelの現在の公開状態、GitHubの最新版、iOS/Android実機、Fireタブレット、ホーム画面アプリ化、音声の自然さは今回未検証。本番への変更は実施していない。
