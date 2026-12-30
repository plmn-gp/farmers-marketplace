import { Image, type ImageSourcePropType } from 'react-native';

// Older development builds have no RNSVGPath. Use the same Lucide artwork
// rasterized at 4x so neither loading nor drawing a native icon needs an SVG view.
type IconProps = {
  color?: string;
  size?: number;
  strokeWidth?: number;
  fill?: string;
};

function icon(outline: ImageSourcePropType, active?: ImageSourcePropType, filled?: ImageSourcePropType) {
  return function NativeIcon({ color = '#202820', size = 24, strokeWidth = 2, fill }: IconProps) {
    const solid = filled && fill && fill !== 'transparent' && fill !== 'none';
    const source = solid ? filled : strokeWidth > 2 && active ? active : outline;
    return (
      <Image
        accessible={false}
        source={source}
        resizeMode="contain"
        style={{ width: size, height: size, tintColor: solid ? fill : color }}
      />
    );
  };
}

export const ArrowLeft = icon(require('../../assets/lucide/arrow-left.png'));
export const ArrowUp = icon(require('../../assets/lucide/arrow-up.png'));
export const Camera = icon(require('../../assets/lucide/camera.png'));
export const Carrot = icon(require('../../assets/lucide/carrot.png'));
export const Check = icon(require('../../assets/lucide/check.png'));
export const ChevronDown = icon(require('../../assets/lucide/chevron-down.png'));
export const ChevronRight = icon(require('../../assets/lucide/chevron-right.png'));
export const ChevronUp = icon(require('../../assets/lucide/chevron-up.png'));
export const Crosshair = icon(require('../../assets/lucide/crosshair.png'));
export const Egg = icon(require('../../assets/lucide/egg.png'));
export const EllipsisVertical = icon(require('../../assets/lucide/ellipsis-vertical.png'));
export const Flower2 = icon(require('../../assets/lucide/flower-2.png'));
export const Heart = icon(require('../../assets/lucide/heart.png'), undefined, require('../../assets/lucide/heart-filled.png'));
export const LayoutGrid = icon(require('../../assets/lucide/layout-grid.png'), require('../../assets/lucide/layout-grid-active.png'));
export const List = icon(require('../../assets/lucide/list.png'));
export const LocateFixed = icon(require('../../assets/lucide/locate-fixed.png'));
export const LogOut = icon(require('../../assets/lucide/log-out.png'));
export const Map = icon(require('../../assets/lucide/map.png'), require('../../assets/lucide/map-active.png'));
export const MapPin = icon(require('../../assets/lucide/map-pin.png'));
export const Milk = icon(require('../../assets/lucide/milk.png'));
export const Minus = icon(require('../../assets/lucide/minus.png'));
export const Plus = icon(require('../../assets/lucide/plus.png'), require('../../assets/lucide/plus-active.png'));
export const Search = icon(require('../../assets/lucide/search.png'));
export const ShieldCheck = icon(require('../../assets/lucide/shield-check.png'));
export const ShoppingBag = icon(require('../../assets/lucide/shopping-bag.png'), require('../../assets/lucide/shopping-bag-active.png'));
export const SlidersHorizontal = icon(require('../../assets/lucide/sliders-horizontal.png'));
export const Sprout = icon(require('../../assets/lucide/sprout.png'));
export const Store = icon(require('../../assets/lucide/store.png'), require('../../assets/lucide/store-active.png'));
export const UserRound = icon(require('../../assets/lucide/user-round.png'), require('../../assets/lucide/user-round-active.png'));
export const Wheat = icon(require('../../assets/lucide/wheat.png'));
export const X = icon(require('../../assets/lucide/x.png'));
