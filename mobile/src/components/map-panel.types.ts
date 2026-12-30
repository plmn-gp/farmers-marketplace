import type { Farmer } from '../data/farmers';
import type { Bounds, Point, Scope } from '../lib/discovery';
export type MapCamera = {center:Point;zoom:number;overview:number;moved:boolean};
export type MapPanelProps = {
  getCamera?:()=>MapCamera|undefined;
  onCameraChange?:(camera:MapCamera)=>void;
  compact: boolean;
  scope: Scope;
  farmers: Farmer[];
  counts: Record<string,number>;
  selectedId?: string;
  onSelectRegion: (code:string)=>void;
  onSelectFarmer: (id:string)=>void;
  onSearch: (bounds:Bounds)=>void;
  onReset: ()=>void;
  onCollapse: ()=>void;
  onNearby: ()=>void;
  onPlaces: ()=>void;
};
