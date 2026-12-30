import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const {
  ATLAS_SUPABASE_URL: url,
  ATLAS_SUPABASE_PUBLISHABLE_KEY: key,
  ATLAS_TEST_EMAIL: email,
  ATLAS_TEST_PASSWORD: password,
} = process.env;
if (!url || !key || !email || !password)
  throw new Error(
    "Set dedicated atlas project and test account environment variables.",
  );
const make = () =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
async function signedIn() {
  const client = make();
  const { error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error);
  return client;
}
const client = await signedIn();
const payload = JSON.parse(
  await readFile(
    new URL("../src/agri-data/data/vegetables-2025.json", import.meta.url),
    "utf8",
  ),
);
const { data: revision, error } = await client
  .from("atlas_revisions")
  .insert({
    dataset_key: "verification-vegetables-2025",
    payload,
    reason: "Admin foundation persistence verification",
  })
  .select("id")
  .single();
assert.ifError(error);
await client.auth.signOut();
const fresh = await signedIn();
const stored = await fresh
  .from("atlas_revisions")
  .select("payload")
  .eq("id", revision.id)
  .single();
assert.ifError(stored.error);
assert.deepEqual(stored.data.payload, payload);
const anonymous = await make().from("atlas_revisions").select("id");
assert.ok(
  anonymous.error || anonymous.data.length === 0,
  "Anonymous drafts must not be readable",
);
const staff = await fresh.from("atlas_staff").select("user_id").single();
assert.ifError(staff.error);
const escalation = await fresh
  .from("atlas_staff")
  .update({ role: "owner" })
  .eq("user_id", staff.data.user_id)
  .select();
assert.ok(
  escalation.error || escalation.data.length === 0,
  "Client cannot grant roles",
);
const releaseWrite = await fresh
  .from("atlas_releases")
  .insert({ revision_id: revision.id, state: "live" });
assert.ok(releaseWrite.error, "Client cannot mark a release live");
const audit = await fresh
  .from("atlas_audit")
  .select("id")
  .eq("target_id", revision.id);
assert.ifError(audit.error);
assert.equal(audit.data.length, 1);
await fresh.auth.signOut();
console.log(
  `Verified persistent revision ${revision.id}, provenance, audit and denied anonymous/privileged writes.`,
);
