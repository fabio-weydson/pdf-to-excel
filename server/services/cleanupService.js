/**
 * Deletes converted files older than MAX_AGE_MS from the bank-statements bucket.
 * Runs from the Worker's cron trigger (see `scheduled` in index.js), so files are
 * removed even when the visitor never clicks "Apagar agora".
 */
export const BUCKET = "bank-statements";
export const MAX_AGE_MS = 60 * 60 * 1000; // 1 hour, the period shown on screen
const PAGE_SIZE = 1000;
const MAX_DEPTH = 4;

async function listFolder(supabase, prefix) {
  const entries = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(prefix, { limit: PAGE_SIZE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`list ${prefix || "/"}: ${error.message}`);
    entries.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return entries;
  }
}

/**
 * Returns the paths of files older than maxAgeMs. Folders come back from the
 * Storage API with `id: null` and are walked recursively.
 */
export async function findExpiredFiles(supabase, now = Date.now(), maxAgeMs = MAX_AGE_MS) {
  const expired = [];
  const walk = async (prefix, depth) => {
    for (const entry of await listFolder(supabase, prefix)) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) {
        if (depth < MAX_DEPTH) await walk(path, depth + 1);
        continue;
      }
      const created = Date.parse(entry.created_at);
      if (Number.isFinite(created) && now - created > maxAgeMs) expired.push(path);
    }
  };
  await walk("", 0);
  return expired;
}

export async function deleteExpiredFiles(supabase, now = Date.now()) {
  const expired = await findExpiredFiles(supabase, now);
  for (let i = 0; i < expired.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET).remove(expired.slice(i, i + 100));
    if (error) throw new Error(`remove: ${error.message}`);
  }
  return expired.length;
}
