import type { Farmer } from '../data/farmers';
export type MapPanelProps = { selectedRegion: string | null; farmers: Farmer[]; onSelectRegion: (code: string) => void; onSelectFarmer: (id: string) => void };
