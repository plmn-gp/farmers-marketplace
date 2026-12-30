import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteAccount, PAGE } from '../supabase/functions/delete-account/handler.ts';

const me = 'a0000000-0000-4000-8000-000000000001';
const mine = 'b0000000-0000-4000-8000-000000000001';
const shared = 'b0000000-0000-4000-8000-000000000002';

// A small stand-in for file storage: "<bucket>/<path>" names, listed one folder at a time in pages.
function services(names, over = {}) {
  const files = new Set(names);
  const log = [];
  return {
    files, log,
    callerId: async () => me,
    farmsDeletedWithCaller: async () => [mine],
    list: async (bucket, folder, offset) => {
      const start = `${bucket}/${folder}/`;
      const entries = new Map();
      for (const name of [...files].sort()) if (name.startsWith(start)) {
        const [first, ...rest] = name.slice(start.length).split('/');
        entries.set(first, { name: first, folder: rest.length > 0 });
      }
      return [...entries.values()].slice(offset, offset + PAGE);
    },
    remove: async (bucket, paths) => { log.push('files'); for (const p of paths) assert.ok(files.delete(`${bucket}/${p}`)); return true; },
    deleteAccount: async () => { log.push('account'); return true; },
    ...over,
  };
}

test('the photos of my farm and my own picture go before the account; other farms keep theirs', async () => {
  const s = services([`listing-photos/${mine}/l1/0.jpg`, `listing-photos/${mine}/l1/1.jpg`, `listing-photos/${mine}/l2/0.png`,
    `avatars/${me}/me.jpg`, `listing-photos/${shared}/l3/0.jpg`, `avatars/${shared}/x.jpg`]);
  assert.deepEqual(await deleteAccount(s), { status: 200, body: { deleted: true } });
  assert.deepEqual([...s.files], [`listing-photos/${shared}/l3/0.jpg`, `avatars/${shared}/x.jpg`]);
  assert.equal(s.log.at(-1), 'account');
  assert.equal(s.log.filter((x) => x === 'account').length, 1);
});

test('more photos than one page are all deleted', async () => {
  const s = services([
    ...Array.from({ length: PAGE * 2 + 7 }, (_, i) => `listing-photos/${mine}/l${i}/0.jpg`),
    ...Array.from({ length: PAGE }, (_, i) => `listing-photos/${mine}/full/${i}.jpg`)]);
  assert.equal((await deleteAccount(s)).status, 200);
  assert.equal(s.files.size, 0);
});

test('a person without photos can delete their account', async () => {
  const s = services([], { farmsDeletedWithCaller: async () => [] });
  assert.equal((await deleteAccount(s)).status, 200);
  assert.deepEqual(s.log, ['account']);
});

test('a guest deletes nothing', async () => {
  const s = services([`listing-photos/${mine}/l1/0.jpg`], { callerId: async () => null });
  assert.equal((await deleteAccount(s)).status, 401);
  assert.deepEqual([s.log, s.files.size], [[], 1]);
});

test('when farms or photos cannot be read or deleted, the account stays so the person can try again', async () => {
  for (const broken of [{ farmsDeletedWithCaller: async () => null }, { list: async () => null }, { remove: async () => false }]) {
    const s = services([`listing-photos/${mine}/l1/0.jpg`], broken);
    assert.equal((await deleteAccount(s)).status, 502);
    assert.ok(!s.log.includes('account'));
  }
  assert.equal((await deleteAccount(services([], { deleteAccount: async () => false }))).status, 500);
});

test('an empty or strange folder name never reaches storage', async () => {
  for (const id of ['', '..', `${mine}/../${shared}`]) {
    const s = services([], { farmsDeletedWithCaller: async () => [id], list: async () => assert.fail('storage was read') });
    assert.equal((await deleteAccount(s)).status, 500);
  }
});
