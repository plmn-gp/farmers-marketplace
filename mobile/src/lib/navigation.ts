// The tabs of the first screen, addressed as "/?page=Карта".
export const tabs = ['Пазар', 'Карта', 'Добави', 'Заявки', 'Профил'] as const;
export type Tab = typeof tabs[number];

// The market is the first screen. "Продукти" was a tab of its own; old links to it open the market.
export const tabFor = (page?: string | string[]): Tab => tabs.find((t) => t === page) ?? 'Пазар';
