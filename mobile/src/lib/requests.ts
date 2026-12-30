// Request rules shared by the buyer and seller screens. Pure functions, so they are easy to test.

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'changed' | 'completed' | 'cancelled' | 'expired';
export type Fulfilment = 'pickup' | 'market' | 'delivery';
export type Role = 'buyer' | 'seller';

export const statusNames: Record<RequestStatus, string> = {
  pending: 'Чака отговор', accepted: 'Приета', declined: 'Отказана',
  changed: 'Предложена промяна', completed: 'Завършена', cancelled: 'Отменена', expired: 'Изтекла',
};
export const fulfilmentNames: Record<Fulfilment, string> = {
  pickup: 'Вземане от фермата', market: 'На пазара', delivery: 'Доставка по договаряне',
};
// "3 кг", but "4 x 400 г": a unit that is itself a number must not run into the quantity.
export const amountText = (quantity: number, unit: string) =>
  `${String(quantity).replace('.', ',')}${/^\d/.test(unit) ? ' x' : ''} ${unit}`;
export const MAX_NOTE = 500;
export const MAX_MESSAGE = 2000;

// A request is open while either side can still act on it; closed requests keep their chat read-only.
export const isOpen = (s: RequestStatus) => s === 'pending' || s === 'changed' || s === 'accepted';
export const RESPONSE_HOURS = 72;

export type RequestAction = { status: RequestStatus; label: string; tone: 'primary' | 'plain' | 'danger' };

// What each side may do next. The database enforces the same rules (guard_request).
// The seller proposes a change; only the buyer accepts it (or declines it, back to waiting).
export function actionsFor(status: RequestStatus, role: Role): RequestAction[] {
  if (role === 'buyer') {
    if (status === 'changed') return [
      { status: 'accepted', label: 'Приеми промяната', tone: 'primary' },
      { status: 'pending', label: 'Откажи промяната', tone: 'plain' },
      { status: 'cancelled', label: 'Отмени заявката', tone: 'danger' },
    ];
    return status === 'pending' || status === 'accepted' ? [{ status: 'cancelled', label: 'Отмени заявката', tone: 'danger' }] : [];
  }
  switch (status) {
    case 'pending': return [
      { status: 'accepted', label: 'Приеми', tone: 'primary' },
      { status: 'changed', label: 'Предложи промяна', tone: 'plain' },
      { status: 'declined', label: 'Откажи', tone: 'danger' },
    ];
    case 'accepted': return [
      { status: 'completed', label: 'Отбележи като завършена', tone: 'primary' },
      { status: 'cancelled', label: 'Отмени с причина', tone: 'danger' },
    ];
    default: return [];
  }
}

// The three steps every request normally goes through. Anything else is said in words instead: see statusNotice.
export const requestSteps = ['Изпратена', 'Приета', 'Завършена'] as const;
export const stepsDone = (s: RequestStatus) => (s === 'pending' ? 1 : s === 'accepted' ? 2 : s === 'completed' ? 3 : null);

export function statusNotice(status: RequestStatus, role: Role, reason?: string | null): string | null {
  const buyer = role === 'buyer';
  switch (status) {
    case 'changed': return buyer
      ? 'Фермата предлага промяна. Приеми я или я откажи: при отказ заявката остава както си я изпратил.'
      : 'Чакаш купувача да приеме или откаже промяната.';
    case 'declined': return buyer ? 'Фермата отказа тази заявка.' : 'Ти отказа тази заявка.';
    case 'cancelled': return reason ? `Фермата отмени: ${reason}` : 'Заявката е отменена и няма да бъде изпълнена.';
    case 'expired': return `Нямаше отговор до ${RESPONSE_HOURS} часа, затова заявката изтече.`;
    default: return null;
  }
}

export type BasketLine = { listingId: string; farmId: string; quantity: number };

// A basket with products from several farms is sent as one request per farm.
export function splitBasket(lines: BasketLine[]) {
  const byFarm = new Map<string, BasketLine[]>();
  for (const l of lines) byFarm.set(l.farmId, [...(byFarm.get(l.farmId) ?? []), l]);
  return [...byFarm.entries()].map(([farmId, items]) => ({ farmId, items }));
}

export type Item = { quantity: number; price_cents: number; proposed_quantity: number | null; proposed_price_cents: number | null };
export const itemTotal = (i: Item, proposed = false) =>
  Math.round((proposed ? i.proposed_quantity ?? i.quantity : i.quantity) * (proposed ? i.proposed_price_cents ?? i.price_cents : i.price_cents));
export const requestTotal = (items: Item[], proposed = false) => items.reduce((sum, i) => sum + itemTotal(i, proposed), 0);

// Ways to receive the produce that the farm actually offers.
export function fulfilmentsFor(farm: { offers_pickup?: boolean; offers_delivery?: boolean; market_note?: string | null }): Fulfilment[] {
  const out: Fulfilment[] = [];
  if (farm.offers_pickup !== false) out.push('pickup');
  if (farm.market_note) out.push('market');
  if (farm.offers_delivery) out.push('delivery');
  return out.length ? out : ['pickup'];
}

// "Вземане от фермата, на пазара или доставка по договаряне".
export function waysText(ways: Fulfilment[]): string {
  const names = ways.map((w, i) => (i ? fulfilmentNames[w].toLowerCase() : fulfilmentNames[w]));
  return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' или ' + names[names.length - 1];
}

export type RequestForm = { fulfilment: Fulfilment; time: string; note: string };

export function quantityProblem(text: string, minimum: number): string | null {
  const q = Number(text.replace(',', '.'));
  if (!(q > 0)) return 'Въведи количество.';
  if (q < minimum) return `Минималното количество е ${minimum}.`;
  if (q > 100000) return 'Количеството е твърде голямо.';
  return null;
}

export function requestProblem(f: RequestForm): string | null {
  if (f.time.length > 120) return 'Удобното време е до 120 знака.';
  if (f.note.length > MAX_NOTE) return `Бележката е до ${MAX_NOTE} знака.`;
  return null;
}

// "14:05" today, "вчера 14:05", otherwise "12.12 14:05".
export function messageTime(iso: string, now = Date.now()) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date(now)) - day(d)) / 86400000);
  if (diff === 0) return time;
  if (diff === 1) return 'вчера ' + time;
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} ${time}`;
}

// Messages the farm sent with "Изпрати адреса ми" / "Изпрати телефона ми" (share_farm_contact writes these prefixes).
// Only messages from the farm's side count, so a buyer typing the same words gets no links; other text is never parsed.
export const ADDRESS_PREFIX = 'Адрес за среща: ';
export const PHONE_PREFIX = 'Телефон: ';
export type SharedContact = { kind: 'address'; address: string; google: string; waze: string } | { kind: 'phone'; phone: string; tel: string };
export function sharedContact(body: string, fromFarm: boolean): SharedContact | null {
  if (!fromFarm) return null;
  if (body.startsWith(ADDRESS_PREFIX)) {
    const address = body.slice(ADDRESS_PREFIX.length).trim();
    if (!address) return null;
    const q = encodeURIComponent(address);
    return { kind: 'address', address, google: `https://www.google.com/maps/search/?api=1&query=${q}`, waze: `https://waze.com/ul?q=${q}&navigate=yes` };
  }
  if (body.startsWith(PHONE_PREFIX)) {
    const phone = body.slice(PHONE_PREFIX.length).trim();
    if (!/^\+?[0-9 ]{6,20}$/.test(phone)) return null;
    return { kind: 'phone', phone, tel: `tel:${phone.replace(/ /g, '')}` };
  }
  return null;
}
