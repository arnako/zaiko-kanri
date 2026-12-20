// `npm run cf-typegen` を実行すると wrangler.jsonc の bindings から自動生成されます。
// ここでは最低限の型を手書きしておきます。
interface CloudflareEnv {
  DB: D1Database;
  ASSETS: Fetcher;
}
