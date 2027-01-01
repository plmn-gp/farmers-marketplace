// What check-address does, without Supabase or Google, so tests can run it. index.ts connects the real services.
import { addressCheck, type AddressCheck, type Verdict } from './verdict.ts';

export type Farm = { address: string | null; settlement: string | null; address_check: string | null };
export type Services = {
  /** Asked with the caller's own token: true only for a member of the farm or the team. */
  mayReadAddress(farmId: string): Promise<boolean>;
  isTeam(): Promise<boolean>;
  loadFarm(farmId: string): Promise<Farm | null>;
  /** Google's verdict, or null when Google did not answer. Each call is paid. */
  askGoogle(address: string, settlement: string | null): Promise<{ verdict: Verdict | undefined } | null>;
  save(farmId: string, result: AddressCheck): Promise<boolean>;
};
export type Answer = { status: number; body: { error: string } | { address_check: string } };

const refuse = (status: number, error: string): Answer => ({ status, body: { error } });
const sameAddress = (a: Farm, b: Farm | null) => a.address === b?.address && a.settlement === b?.settlement;

function farmIdFrom(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('farm_id' in body)) return null;
  return typeof body.farm_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.farm_id) ? body.farm_id : null;
}

export async function checkFarmAddress(body: unknown, services: Services): Promise<Answer> {
  const farmId = farmIdFrom(body);
  if (!farmId) return refuse(400, 'farm_id required');
  if (!await services.mayReadAddress(farmId)) return refuse(403, 'not allowed');

  const farm = await services.loadFarm(farmId);
  if (!farm?.address) return refuse(400, 'no address saved');
  // A saved result is cleared whenever the address changes, so a member gets the stored result back; only the team
  // asks Google again for an unchanged address.
  if (farm.address_check && !await services.isTeam()) return { status: 200, body: { address_check: farm.address_check } };

  const google = await services.askGoogle(farm.address, farm.settlement);
  // If Google is unavailable the farm stays unchecked; creation and approval are not blocked, and the team can retry.
  if (!google) return refuse(502, 'Google did not answer');
  // The address may have been changed while Google was answering. A result for the old one must not stand for the new one.
  if (!sameAddress(farm, await services.loadFarm(farmId))) return refuse(409, 'the address changed during the check');

  const result = addressCheck(google.verdict);
  if (!await services.save(farmId, result)) return refuse(500, 'the result was not saved');
  return { status: 200, body: { address_check: result } };
}
