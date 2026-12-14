# TurboWarp-Time-Space-Sync

<img src="assets/block-icon.svg" alt="" width="48" height="48">

[English](README.md) | 日本語

`turbowarp-extension-template` v0.4.0を元にした、時刻対応とカメラ配置校正のTurboWarp拡張です。光学時刻パターンの表示・復号と、実寸基準に対するカメラ配置のsolveを実装しています。`twtss.pattern.v2`では、投影した同じパターンの4隅を配置の基準としても使えます（`measure pattern corners for [SECONDS] seconds`でソース解像度のサブピクセル隅を測り、`pattern reference JSON`で壁上の実測値から基準を作ります）。

機能は`config/feature-flags.ts`の起動時固定フラグで囲ってあり、**既定はOFF**です。フラグなしで読み込むとblockを1つも公開しません。

```js
globalThis.__TWTSS_FEATURE_FLAGS__ = {opticalTimeSyncV1: true, placementSolveV1: true};
```

光学観測が拘束するのは、時計差・カメラ側遅延・表示側遅延の**和だけ**です。3つは分離できないため、結果は`displayToTimestampDelayUs`として、折り込まれた成分を列挙して返します。時計差とは呼びません。時刻補正は同時露光を意味しません。

パターンの符号は1リフレッシュのあいだ画面に出続けるので、実効分解能はリフレッシュ間隔であり、1msのステップは表示値の量子化幅にすぎません。復号は露光全体が1つの符号に収まったときだけ成功するため、復号率はおよそ`1 - 露光時間 / リフレッシュ間隔`になります。復号率が低いときは、暗いのではなく露光が長い場合が多く、復号器はどちらかを返します。

カメラのフレーム間隔がパターンステップの4の倍数になると、下位2セルが変化せず、校正がコントラストなしとして失敗します。

全画面パターンは広い面積を毎リフレッシュ反転させます。表示には操作者の明示的な同意が必要で、既定のパネルは画面短辺の35%、Escapeでいつでも撤去できます。判定基準は視距離に依存し、それをこの処理の中の何も知らないため、これらは緩和であって適合の主張ではありません。

## 他の拡張から使う runtime capability

他のunsandboxed拡張は、blockを使わずにパターン表示とデコーダーを操作できます。この拡張は、構築時に`Scratch.vm.runtime.kubohiroyaTimeSpaceSyncCapability`（version `1`）を公開します。`requireVersion(1)`はcapabilityを返し、他の数値は例外を投げるので、利用側はどの契約に対して書かれたかを明示できます。

| メンバー | 内容 |
|---|---|
| `patternProfile()` | 使っているパターンプロファイル |
| `showPattern(acknowledgement)` / `hidePattern()` | 全画面パターンの表示と撤去。`acknowledgement`は`{acknowledgedByOperator: true, acknowledgedAtUs}`で、SHOW入力による同意と同じく操作者の同意に基づく値を渡す |
| `patternShown()` / `patternRefreshUs()` | 表示中かどうかと、表示のリフレッシュ間隔（マイクロ秒） |
| `startDecoder({cameraId, referenceId, calibrationSeconds, displayRefreshUs, refreshUncertaintyUs, displayDomain?, intrinsicProfileId?})` / `stopDecoder()` | 開始blockと同じくデコーダーを開始・停止する。`displayRefreshUs`は仮定せず必ず渡す |
| `decoderState()` / `decoderError()` | `idle`・`acquiring-camera`・`calibrating`・`ready`・`error`のいずれかと、エラーコード |
| `takeObservation()` / `drainObservations()` | 溜まった`twtss/optical-time-observation`を、最古の1件、またはすべて取り出す |

`@kubohiroya/turbowarp-time-space-sync/runtime`サブエントリには、利用側に必要な宣言と定数だけがあります。`readTimeSpaceSyncCapability(runtime)`（拡張が読み込まれていなければ`undefined`を返す）、`runtimeCapabilityKey`、`runtimeCapabilityVersion`、`timeSpaceSyncExtensionId`、`TimeSpaceSyncCapabilityV1`、観測・時刻対応・配置の型、エラーコード表です。形を自前で写さずこれを使ってください。拡張本体は読み込まれません。

### 目的

時刻対応とカメラ配置の校正を提供するTurboWarp拡張として開発する。

### 実装予定

- 光学時刻パターンの生成・読取りと、共通時刻への変換（差・ドリフト・不確かさ）。
- スクリーン等の既知の実寸基準からカメラ配置を推定し、固定rigの相対姿勢を管理する。
- 同一PCの複数カメラと、WebRTCで接続された複数PCの観測を同じAPIで扱う。

### パッケージ間の関係

- camera-source: 校正済み画像・撮影時刻。内部校正は本パッケージに重複実装しない。
- time-space-sync-app: QR搬送ペアリング、WebRTC接続、表示・実寸入力・観測収集の操作。既存realtime-motion-capture-appから共通処理を抽出する。
- AR / visual-tracking / photogrammetry / realtime-motion-capture: 同期・配置校正の利用側。

### 設計上の条件

時計差と表示・撮影遅延を区別する。時刻補正は同時露光を保証しない。投影歪み、測定寸法の精度、変換方向・軸・単位を記録する。

### 段階導入・受け入れ基準

1. 既存実装の所在・APIと校正形式を確認し、関連GitHub Issueでスコープを確定する。
2. 互換性を保った最小経路を実装する。新経路のフィーチャーフラグは既定OFFとし、導入時に設定場所を定義する。
3. 静止基準を撮影した2台の配置を独立した寸法測定で検証し、共通時刻の残差・再投影誤差を報告できる。
4. 単体検証に加えて実カメラによる統合検証を記録する。

### ロールバック

抽出元の旧経路を移行中は保持し、フラグOFFで切り戻す。保存済み校正形式の互換読取りを保持する。

### タスク管理

この文書はローカルの提案草案。実装着手前に本リポジトリのGitHub Issuesへ依存・DoD・チェックリスト・start/done/blockedログを記録する。Issueの作成・投稿は今回の初期配置には含まない。

## 最小デモ

[TurboWarp Editorで開く](https://turbowarp.org/editor?project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-time-space-sync%2Fsamples%2Foptical-pattern-observation.sb3) · [SB3](https://kubohiroya.github.io/turbowarp-time-space-sync/samples/optical-pattern-observation.sb3)

表示側でDisplayをクリックし、画面を見る全員が点滅に同意した場合だけSHOWを入力するとパターンを表示します。それ以外の入力はキャンセルです。撮影側は別端末で同じSB3を開きDecodeを明示クリックし、表示側の画面をカメラで撮影します。観測数とdecoderの状態を表示し、Sで表示と撮影を停止、Escapeでも表示を隠せます。

要件: 表示側と撮影側の2端末・カメラ・実際の画面リフレッシュ周期 / Camera Source関連拡張をID/SHA/license付き同梱 / 点滅開始前に利用者自身がSHOWを入力。既定OFFフラグは本体変更なし。

未検証: 実画面点滅とカメラ観測・時刻対応精度 / 実機camera decoder校正と観測率。自動検証は初期状態と表示同意のcancelのみ。 表示周期16667usは60Hzの開始値でありStageコードで実際の表示周期へ合わせます。minimum calibration secondsを使用します。サンプルだけopticalTimeSyncV1=true/placementSolveV1=falseをconstructor時に適用してglobalを復元し、本体の既定OFFを維持します。

[編集元・再生成手順](samples/README.md)

## 開発

`pnpm install --frozen-lockfile` 後、`pnpm run build` と型・lint・テストを実行します。生成物は `dist/time-space-sync.js` とAPI manifestです。

## ライセンス

MPL-2.0。

固定入力の編集は拡張構築時の任意editor APIを使います。後からのAPI追加・差替えにはGUI再読込と拡張インスタンス再構築が必要です。Dialogs/FixedInputsは起動時既定OFFです。未変更rawは保持し、reporterは評価しません。機器・sessionの実行条件は実行時検証の責務です。固定fieldのSchema正本は`schemas/block-editor-fixed-inputs.schema.json`、`docs/schemas/`は`scripts/generate-fixed-input-docs.mjs`による生成物です。Schema URIは識別子で、編集時に取得しません。

既存`./runtime`のTypeScript公開宣言にはホストambientの`TurboWarpRuntime`が必要です。strict consumer検証は`skipLibCheck:false`のまま、変更していない既存ホスト宣言を与えて実施します。ambientを持たない単独利用の制限は従来どおりです。
