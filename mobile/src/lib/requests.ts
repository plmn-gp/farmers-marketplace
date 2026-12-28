// Request rules shared by the buyer and seller screens. Pure functions, so they are easy to test.

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'changed' | 'completed' | 'cancelled';
export type Fulfilment = 'pickup' | 'market' | 'delivery';
export type Role = 'buyer' | 'seller';

export const statusNames: Record<RequestStatus, string> = {
  pending: 'Чака отговор', accepted: 'Приета', declined: 'Отказана',
  changed: 'Предложена промяна', completed: 'Завършена', cancelled: 'Отменена',
};
export const fulfilmentNames: Record<Fulfilment, string> = {
  pickup: 'Вземане от фермата', market: 'На пазара', delivery: 'Доставка',
};
export const MAX_NOTE = 500;
export const MAX_MESSAGE = 2000;

// A request is open while either side can still act on it; closed requests keep their chat read-only.
export const isOpen = (s: RequestStatus) => s === 'pending' || s === 'changed' || s === 'accepted';

export type RequestAction = { status: RequestStatus; label: string; tone: 'primary' | 'plain' | 'danger' };

// What each side may do next. The database also blocks buyers from anything but cancelling.
export function actionsFor(status: RequestStatus, role: Role): RequestAction[] {
  if (role === 'buyer') return isOpen(status) ? [{ status: 'cancelled', label: 'Отмени заявката', tone: 'danger' }] : [];
  switch (status) {
    case 'pending': return [
      { status: 'accepted', label: 'Приеми', tone: 'primary' },
      { status: 'changed', label: 'Предложи промяна', tone: 'plain' },
      { status: 'declined', label: 'Откажи', tone: 'danger' },
    ];
    case 'changed': return [
      { status: 'accepted', label: 'Приеми', tone: 'primary' },
      { status: 'declined', label: 'Откажи', tone: 'danger' },
    ];
    case 'accepted': return [{ status: 'completed', label: 'Отбележи като завършена', tone: 'primary' }];
    default: return [];
  }
}

// Ways to receive the produce that the farm actually offers.
export function fulfilmentsFor(farm: { offers_pickup?: boolean; offers_delivery?: boolean; market_note?: string | null }): Fulfilment[] {
  const out: Fulfilment[] = [];
  if (farm.offers_pickup !== false) out.push('pickup');
  if (farm.market_note) out.push('market');
  if (farm.offers_delivery) out.push('delivery');
  return out.length ? out : ['pickup'];
}

export type RequestForm = { quantity: string; fulfilment: Fulfilment; time: string; note: string };

export function requestProblem(f: RequestForm, minimum: number): string | null {
  const q = Number(f.quantity.replace(',', '.'));
  if (!(q > 0)) return 'Въведи количество.';
  if (q < minimum) return `Минималното количество е ${minimum}.`;
  if (q > 100000) return 'Количеството е твърде голямо.';
  if (f.time.length > 120) return 'Удобното време е до 120 знака.';
  if (f.note.length > MAX_NOTE) return `Бележката е до ${MAX_NOTE} знака.`;
  return null;
}

// Links that open turn-by-turn navigation to the farm once the request is accepted.
export function navigationLinks(lat: number, lng: number) {
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
  };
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
