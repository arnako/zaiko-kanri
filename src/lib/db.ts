import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Cloudflare D1 バインディングを取得する。
 * `next dev` 実行時も initOpenNextCloudflareForDev() のおかげで
 * wrangler.jsonc の d1_databases 設定からローカルD1が使える。
 */
export async function getDb() {
  const { env } = await getCloudflareContext({ async: true });
  return env.DB;
}
