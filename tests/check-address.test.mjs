import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFarmAddress } from '../supabase/functions/check-address/handler.ts';

const farmId = 'b0000000-0000-4000-8000-000000000001';
const farm = { address: 'ул. Лозарска 7', settlement: 'Арбанаси', address_check: null };

// Services that record what was asked, so a test can see that Google was not called and nothing was saved.
function services(over = {}) {
  const log = [];
  return {
    log,
    mayReadAddress: async () => true,
    isTeam: async () => false,
    loadFarm: async () => farm,
    askGoogle: async (address, settlement) => { log.push(`google: ${address}, ${settlement}`); return { verdict: { validationGranularity: 'PREMISE' } }; },
    save: async (_id, result) => { log.push(`save: ${result}`); return true; },
    ...over,
  };
}

test('a member gets the address checked and saved', async () => {
  const s = services();
  assert.deepEqual(await checkFarmAddress({ farm_id: farmId }, s), { status: 200, body: { address_check: 'found' } });
  assert.deepEqual(s.log, ['google: ул. Лозарска 7, Арбанаси', 'save: found']);
});

test('a stranger learns nothing, and neither Google nor the farm is touched', async () => {
  const s = services({ mayReadAddress: async () => false, loadFarm: async () => assert.fail('the farm was read') });
  const answer = await checkFarmAddress({ farm_id: farmId }, s);
  assert.equal(answer.status, 403);
  assert.deepEqual(s.log, []);
});

test('a broken request is refused before any access is checked', async () => {
  for (const body of [null, undefined, 'x', [], {}, { farm_id: 5 }, { farm_id: null }, { farm_id: 'x' }, { farm_id: { eq: farmId } }]) {
    const s = services({ mayReadAddress: async () => assert.fail('access was checked') });
    assert.equal((await checkFarmAddress(body, s)).status, 400, JSON.stringify(body));
  }
});

test('a member cannot make us pay Google again for an unchanged address; the team can', async () => {
  const checked = async () => ({ ...farm, address_check: 'unclear' });
  const member = services({ loadFarm: checked });
  assert.deepEqual(await checkFarmAddress({ farm_id: farmId }, member), { status: 200, body: { address_check: 'unclear' } });
  assert.deepEqual(member.log, []);
  const team = services({ loadFarm: checked, isTeam: async () => true });
  assert.equal((await checkFarmAddress({ farm_id: farmId }, team)).body.address_check, 'found');
});

test('a result for the old address is never saved for a new one', async () => {
  for (const change of [{ address: 'ул. Измислена 99' }, { settlement: 'Дряново' }]) {
    let reads = 0;
    const s = services({ loadFarm: async () => (reads++ ? { ...farm, ...change } : farm) });
    assert.equal((await checkFarmAddress({ farm_id: farmId }, s)).status, 409);
    assert.ok(!s.log.some((line) => line.startsWith('save')));
  }
});

test('without an address, an answer from Google or a successful save, no result is claimed', async () => {
  assert.equal((await checkFarmAddress({ farm_id: farmId }, services({ loadFarm: async () => ({ ...farm, address: null }) }))).status, 400);
  assert.equal((await checkFarmAddress({ farm_id: farmId }, services({ loadFarm: async () => null }))).status, 400);
  const silent = services({ askGoogle: async () => null });
  assert.equal((await checkFarmAddress({ farm_id: farmId }, silent)).status, 502);
  assert.deepEqual(silent.log, []);
  assert.equal((await checkFarmAddress({ farm_id: farmId }, services({ save: async () => false }))).status, 500);
});
