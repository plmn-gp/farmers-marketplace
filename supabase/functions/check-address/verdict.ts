// Turns Google's Address Validation verdict into what the team sees. It only informs the person approving.
export type AddressCheck = 'found' | 'not_found' | 'unclear';
export type Verdict = { validationGranularity?: string; addressComplete?: boolean; hasUnconfirmedComponents?: boolean };

const PRECISE = new Set(['SUB_PREMISE', 'PREMISE', 'PREMISE_PROXIMITY']);
const STREET = new Set(['BLOCK', 'ROUTE']);

export function addressCheck(verdict: Verdict | undefined): AddressCheck {
  const g = verdict?.validationGranularity ?? 'GRANULARITY_UNSPECIFIED';
  if (PRECISE.has(g) && !verdict?.hasUnconfirmedComponents) return 'found';
  if (PRECISE.has(g) || STREET.has(g)) return 'unclear';
  return 'not_found';
}
