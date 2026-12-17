import type { Farmer } from '../data/farmers';
import type { Bounds, Scope } from '../lib/discovery';
export type MapPanelProps = {
  scope: Scope;
  farmers: Farmer[];
  counts: Record<string,number>;
  selectedId?: string;
  onSelectRegion: (code:string)=>void;
  onSelectFarmer: (id:string)=>void;
  onSearch: (bounds:Bounds)=>void;
  onReset: ()=>void;
  onNearby: ()=>void;
  onPlaces: ()=>void;
};
