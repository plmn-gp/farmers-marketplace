// What delete-account does, without Supabase, so tests can run it. index.ts connects the real services.

export type Bucket = 'listing-photos' | 'avatars';
/** One line in a folder: a file, or a folder with more inside. */
export type Entry = { name: string; folder: boolean };
export type Services = {
  /** The signed-in person, from their own token; null for anyone else. */
  callerId(): Promise<string | null>;
  /** Farms that are deleted together with the caller; null when the database did not answer. */
  farmsDeletedWithCaller(): Promise<string[] | null>;
  /** Up to PAGE entries of a folder from `offset`; null when storage did not answer. */
  list(bucket: Bucket, folder: string, offset: number): Promise<Entry[] | null>;
  remove(bucket: Bucket, paths: string[]): Promise<boolean>;
  deleteAccount(): Promise<boolean>;
};
export type Answer = { status: number; body: { error: string } | { deleted: true } };

export const PAGE = 100;
const refuse = (status: number, error: string): Answer => ({ status, body: { error } });

async function filesIn(services: Services, bucket: Bucket, folder: string): Promise<string[] | null> {
  const files: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const entries = await services.list(bucket, folder, offset);
    if (!entries) return null;
    for (const entry of entries) {
      const path = `${folder}/${entry.name}`;
      if (!entry.folder) { files.push(path); continue; }
      const inside = await filesIn(services, bucket, path);
      if (!inside) return null;
      files.push(...inside);
    }
    if (entries.length < PAGE) return files;
  }
}

// The files go first. If anything fails, the account is still there and the person can try again; the other order
// could leave public photos that nobody owns.
export async function deleteAccount(services: Services): Promise<Answer> {
  const me = await services.callerId();
  if (!me) return refuse(401, 'sign in to delete your account');
  const farms = await services.farmsDeletedWithCaller();
  if (!farms) return refuse(502, 'the farms were not read');

  const folders: [Bucket, string][] = [...farms.map((id): [Bucket, string] => ['listing-photos', id]), ['avatars', me]];
  for (const [bucket, folder] of folders) {
    // An empty name would mean the whole bucket.
    if (!/^[0-9a-f-]{36}$/i.test(folder)) return refuse(500, 'unexpected folder');
    const files = await filesIn(services, bucket, folder);
    if (!files) return refuse(502, 'the photos were not read');
    for (let i = 0; i < files.length; i += PAGE) {
      if (!await services.remove(bucket, files.slice(i, i + PAGE))) return refuse(502, 'the photos were not deleted');
    }
  }
  if (!await services.deleteAccount()) return refuse(500, 'the account was not deleted');
  return { status: 200, body: { deleted: true } };
}
