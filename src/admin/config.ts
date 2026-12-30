export function adminConfig() {
  const url = process.env.ATLAS_SUPABASE_URL;
  const key = process.env.ATLAS_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
