# 在庫管理（zaiko-kanri）

サロンの材料・商品在庫を管理するWebアプリです。
既存のGoogleスプレッドシートの構成を踏襲し、入出庫記録から在庫数・在庫金額を**自動集計**します。ログイン機能はなく、入出庫時に担当者を選択する簡易方式です。

## 技術スタック
- **Next.js 16**（App Router / TypeScript / Tailwind CSS v4）
- **Cloudflare Workers**（`@opennextjs/cloudflare` でNext.jsをWorkerとしてデプロイ）
- **Cloudflare D1**（SQLiteベースのサーバーレスDB）
- **GitHub**（ソース管理。Cloudflareの「Gitと連携」機能でpush時に自動デプロイ）

## 画面構成
- **トップ**（`/`）… 【入庫】【出庫】【在庫一覧】の3ボタン＋現在の在庫一覧を1画面で表示
- **入庫**（`/transactions/in`）… 日付・品名・仕入先・金額（税込単価）・数量・更新者・メモ
- **出庫**（`/transactions/out`）… 日付・品名・仕入先・数量・更新者・メモ（金額なし）
- **在庫一覧**（`/inventory`）… 材料／商品タブ切り替え、在庫僅少アラート表示
- **品目マスタ**（`/items`）… 品目の登録・編集・削除
- **仕入先マスタ**（`/suppliers`）… 仕入先の登録・編集・削除
- **担当者**（`/staff`）… 担当者の登録（ログインなし、選択式）

画面右上のボタンで、明るいウォーム配色とライトモードを切り替えられます（選択はブラウザに保存されます）。

## 在庫数・在庫金額の計算ロジック（最終仕入原価法）
`stock_transactions`（入出庫記録）への登録のみで自動集計されます（`inventory_summary` ビュー）。

- 入庫: 数量を加算し、品目マスタの「直近仕入単価」を今回の仕入単価で更新
- 出庫: 数量を減算（単価の変更はなし）
- 在庫金額 = 直近仕入単価 × 在庫数量（＝最終仕入原価法）

## 品目・仕入先の削除について
- **品目**: 入出庫記録が1件もない場合のみ完全に削除します。記録がある場合は一覧・選択肢から非表示にします（データは保持）。
- **仕入先**: 品目または入出庫記録から参照されている場合は削除できません（エラーメッセージが表示されます）。先に品目側の仕入先を変更してから削除してください。

## ディレクトリ構成（抜粋）
```
schema.sql                … D1のテーブル定義（仕入先/品目/担当者/入出庫トランザクション/在庫集計ビュー）
wrangler.jsonc            … Cloudflare Workersの設定（D1バインディングなど）
open-next.config.ts       … OpenNext (Cloudflare) の設定
src/app/page.tsx          … トップ画面（入庫/出庫/在庫一覧ボタン＋在庫一覧）
src/app/inventory/        … 在庫一覧画面
src/app/transactions/in/  … 入庫記録の入力・一覧画面
src/app/transactions/out/ … 出庫記録の入力・一覧画面
src/app/items/            … 品目マスタ画面（登録・編集・削除）
src/app/suppliers/        … 仕入先マスタ画面（登録・編集・削除）
src/app/staff/            … 担当者マスタ画面
src/app/api/              … 各種API Route Handlers（inventory/items/suppliers/staff/transactions）
src/lib/db.ts             … D1バインディング取得ヘルパー
```

## セットアップ手順

### 0. 前提
- Node.js 20以上
- Cloudflareアカウント（無料枠で問題ありません）
- GitHubアカウント

### 1. 依存関係のインストール
```bash
npm install
```

### 2. Cloudflareにログイン
```bash
npx wrangler login
```
ブラウザが開くのでCloudflareアカウントでログインしてください。

### 3. D1データベースの作成
```bash
npx wrangler d1 create zaiko-kanri-db
```
実行結果に表示される `database_id` をコピーし、`wrangler.jsonc` の
`"REPLACE_WITH_YOUR_D1_DATABASE_ID"` を置き換えてください。

### 4. スキーマの適用
ローカル開発用とCloudflare本番用、両方に適用します。
```bash
npm run db:migrate:local    # ローカル開発用（wrangler dev / next dev）
npm run db:migrate:remote   # Cloudflare上の本番D1
```

### 5. ローカルで動作確認
```bash
npm run dev
```
`http://localhost:3000` で動作します（`initOpenNextCloudflareForDev()` によりD1バインディングも利用できます）。

本番相当のWorker環境で確認したい場合:
```bash
npm run preview
```

### 6. GitHubリポジトリへのpush
このリポジトリは既に GitHub（`arnako/zaiko-kanri`）に接続済みです。変更がある場合は通常どおり：
```bash
git add -A
git commit -m "変更内容"
git push origin main
```

### 7. Cloudflareと連携して自動デプロイ
Cloudflareダッシュボード → Workers & Pages → 「新規作成」→「Workers」→「Gitに接続」で、
`arnako/zaiko-kanri` リポジトリを選択してください。ビルドコマンドは `npm run deploy`（または `opennextjs-cloudflare build`）、
出力は Workers ビルド設定の指示に従ってください。D1のバインディング（`DB` → `zaiko-kanri-db`）が
Cloudflareダッシュボード側でも設定されていることを確認してください（`wrangler.jsonc` の内容が自動的に反映されます）。

これでmainブランチにpushするたびに自動でビルド・デプロイされます。

### 8. 型定義の再生成（任意）
D1やバインディングを追加・変更した場合:
```bash
npm run cf-typegen
```

## 今後の拡張候補
- 在庫アラートのメール/Slack通知（Cloudflare Workers Cron Triggers + 外部通知）
- CSVエクスポート（既存スプレッドシート運用との併用期間向け）
- 月次の入出庫集計レポート
