# 在庫管理（zaiko-kanri）

サロンの材料・商品在庫を管理するWebアプリです。
既存のGoogleスプレッドシート「アプリ定義_在庫一覧」（入出庫記録／在庫【材料】／在庫【商品】／初回仕入先登録）の構成を踏襲し、入出庫記録から在庫数・在庫金額を**自動集計**します。ログイン機能はなく、入出庫時に担当者を選択する簡易方式です。

## 技術スタック
- **Next.js 16**（App Router / TypeScript / Tailwind CSS v4）
- **Cloudflare Workers**（`@opennextjs/cloudflare` でNext.jsをWorkerとしてデプロイ）
- **Cloudflare D1**（SQLiteベースのサーバーレスDB）
- **GitHub**（ソース管理。Cloudflareの「Gitと連携」機能でpush時に自動デプロイ）

## 機能（MVP）
- 入出庫記録の入力（日付・入庫／出庫・品名・数量・単価・仕入先・担当者・メモ）
- 在庫一覧の自動集計（材料／商品、未開封・使用中・合計数量・在庫金額）
- 仕入先マスタ管理
- 担当者マスタ（ログインなし、選択式）
- 在庫僅少アラート（品目ごとに設定した閾値を下回ると一覧・ダッシュボードで警告表示）

## ディレクトリ構成（抜粋）
```
schema.sql                … D1のテーブル定義（仕入先/品目/担当者/入出庫トランザクション/在庫集計ビュー）
wrangler.jsonc            … Cloudflare Workersの設定（D1バインディングなど）
open-next.config.ts       … OpenNext (Cloudflare) の設定
src/app/page.tsx          … ダッシュボード（在庫金額サマリ・アラート一覧）
src/app/inventory/        … 在庫一覧画面
src/app/transactions/     … 入出庫記録の入力・一覧画面
src/app/suppliers/        … 仕入先マスタ画面
src/app/staff/            … 担当者マスタ画面
src/app/api/              … 各種API Route Handlers（inventory/items/suppliers/staff/transactions）
src/lib/db.ts             … D1バインディング取得ヘルパー
```

## 在庫数・在庫金額の計算ロジック
元のスプレッドシートでは「在庫【材料】」「在庫【商品】」シートの数量・合計欄を手入力で更新していましたが、
本アプリでは `stock_transactions`（入出庫記録）への登録のみで自動集計されます（`inventory_summary` ビュー）。

- 入庫: 未開封数量（`qty_sealed`）が加算され、品目マスタの「直近仕入単価」も更新
- 出庫:
  - 「未開封を出庫」… 未開封数量を減算（元シートの単純出庫に相当）
  - 「未開封→使用中へ開封」… 未開封を減らし、使用中を増やす
  - 「使用中を消費」… 使用中数量を減算
- 在庫金額 = 直近仕入単価 ×（未開封数量 + 使用中数量）※元シートと同じ計算式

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

### 6. GitHubリポジトリの作成とpush
```bash
git add -A
git commit -m "Initial commit: 在庫管理アプリの雛形"
gh repo create <あなたのリポジトリ名> --private --source=. --remote=origin --push
```
（`gh` コマンドがない場合は、GitHub上で空のリポジトリを作成し、`git remote add origin <URL>` → `git push -u origin main` でも構いません）

### 7. Cloudflareと連携して自動デプロイ
Cloudflareダッシュボード → Workers & Pages → 「新規作成」→「Workers」→「Gitに接続」で、
上記で作成したGitHubリポジトリを選択してください。ビルドコマンドは `npm run deploy`（または `opennextjs-cloudflare build`）、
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
- 品目マスタ・仕入先マスタの編集・削除UI
- CSVエクスポート（既存スプレッドシート運用との併用期間向け）
- 月次の入出庫集計レポート
