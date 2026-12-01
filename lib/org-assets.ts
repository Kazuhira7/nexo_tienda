// Logos and photos live in the public Storage bucket "org-assets" (024), under <organization_id>/<folder>/.
// Only the owner can write there (storage RLS); the public URL is what we save in the database.

export const ORG_ASSETS_BUCKET = "org-assets";

export type AssetFolder = "logo" | "menu" | "products";

/** Public URL prefix of one organization's files. */
export function orgAssetPrefix(orgId: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${ORG_ASSETS_BUCKET}/${orgId}/`;
}

/** True when the URL points to a file of THIS organization in our bucket (server actions validate with it). */
export function isOrgAssetUrl(url: string, orgId: string): boolean {
  return url.length <= 500 && url.startsWith(orgAssetPrefix(orgId)) && !url.includes("..");
}

/** Storage path ("<org>/<folder>/<file>") from one of our public URLs, or null. */
export function orgAssetPath(url: string): string | null {
  const marker = `/storage/v1/object/public/${ORG_ASSETS_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}
