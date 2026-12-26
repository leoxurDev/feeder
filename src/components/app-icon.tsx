import Ionicons from '@expo/vector-icons/Ionicons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type AppIconName =
  | 'home'
  | 'homeOutline'
  | 'log'
  | 'logOutline'
  | 'meals'
  | 'mealsOutline'
  | 'chat'
  | 'chatOutline'
  | 'baby'
  | 'babyOutline'
  | 'moon'
  | 'sun'
  | 'plus'
  | 'check'
  | 'checkCircle'
  | 'close'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'chevronUp'
  | 'clock'
  | 'water'
  | 'drop'
  | 'warning'
  | 'info'
  | 'trash'
  | 'edit'
  | 'send'
  | 'copy'
  | 'share'
  | 'upload'
  | 'download'
  | 'settings'
  | 'bell'
  | 'key'
  | 'chart'
  | 'heart'
  | 'sparkles'
  | 'sparklesOutline'
  | 'play'
  | 'pause'
  | 'stop'
  | 'refresh'
  | 'book'
  | 'shield'
  | 'search'
  | 'filter'
  | 'calendar'
  | 'swap'
  | 'scale'
  | 'location'
  | 'utensils'
  | 'leaf'
  | 'star'
  | 'globe'
  | 'bookmark'
  | 'bookmarkFill';

const ICON_MAP: Record<AppIconName, { sf: SFSymbol; ion: IoniconName }> = {
  home: { sf: 'house.fill', ion: 'home' },
  homeOutline: { sf: 'house', ion: 'home-outline' },
  log: { sf: 'drop.fill', ion: 'water' },
  logOutline: { sf: 'drop', ion: 'water-outline' },
  meals: { sf: 'fork.knife', ion: 'restaurant' },
  mealsOutline: { sf: 'fork.knife', ion: 'restaurant-outline' },
  chat: { sf: 'bubble.left.and.bubble.right.fill', ion: 'chatbubbles' },
  chatOutline: { sf: 'bubble.left.and.bubble.right', ion: 'chatbubbles-outline' },
  baby: { sf: 'person.crop.circle.fill', ion: 'person-circle' },
  babyOutline: { sf: 'person.crop.circle', ion: 'person-circle-outline' },
  moon: { sf: 'moon.fill', ion: 'moon' },
  sun: { sf: 'sun.max.fill', ion: 'sunny' },
  plus: { sf: 'plus', ion: 'add' },
  check: { sf: 'checkmark', ion: 'checkmark' },
  checkCircle: { sf: 'checkmark.circle.fill', ion: 'checkmark-circle' },
  close: { sf: 'xmark', ion: 'close' },
  chevronRight: { sf: 'chevron.right', ion: 'chevron-forward' },
  chevronLeft: { sf: 'chevron.left', ion: 'chevron-back' },
  chevronDown: { sf: 'chevron.down', ion: 'chevron-down' },
  chevronUp: { sf: 'chevron.up', ion: 'chevron-up' },
  clock: { sf: 'clock.fill', ion: 'time' },
  water: { sf: 'drop.fill', ion: 'water' },
  drop: { sf: 'drop', ion: 'water-outline' },
  warning: { sf: 'exclamationmark.triangle.fill', ion: 'warning' },
  info: { sf: 'info.circle.fill', ion: 'information-circle' },
  trash: { sf: 'trash', ion: 'trash-outline' },
  edit: { sf: 'pencil', ion: 'create-outline' },
  send: { sf: 'arrow.up', ion: 'arrow-up' },
  copy: { sf: 'doc.on.doc', ion: 'copy-outline' },
  share: { sf: 'square.and.arrow.up', ion: 'share-outline' },
  upload: { sf: 'arrow.up.doc', ion: 'cloud-upload-outline' },
  download: { sf: 'arrow.down.circle', ion: 'download-outline' },
  settings: { sf: 'gearshape.fill', ion: 'settings-outline' },
  bell: { sf: 'bell.fill', ion: 'notifications-outline' },
  key: { sf: 'key.fill', ion: 'key-outline' },
  chart: { sf: 'chart.bar.fill', ion: 'bar-chart-outline' },
  heart: { sf: 'heart.fill', ion: 'heart' },
  sparkles: { sf: 'sparkles', ion: 'sparkles' },
  sparklesOutline: { sf: 'sparkles', ion: 'sparkles-outline' },
  play: { sf: 'play.fill', ion: 'play' },
  pause: { sf: 'pause.fill', ion: 'pause' },
  stop: { sf: 'stop.fill', ion: 'stop' },
  refresh: { sf: 'arrow.clockwise', ion: 'refresh' },
  book: { sf: 'book.fill', ion: 'book-outline' },
  shield: { sf: 'shield.fill', ion: 'shield-checkmark-outline' },
  search: { sf: 'magnifyingglass', ion: 'search-outline' },
  filter: { sf: 'line.3.horizontal.decrease.circle', ion: 'options-outline' },
  calendar: { sf: 'calendar', ion: 'calendar-outline' },
  swap: { sf: 'arrow.left.arrow.right', ion: 'swap-horizontal' },
  scale: { sf: 'chart.line.uptrend.xyaxis', ion: 'trending-up' },
  location: { sf: 'mappin.and.ellipse', ion: 'location-outline' },
  utensils: { sf: 'fork.knife', ion: 'restaurant-outline' },
  leaf: { sf: 'leaf.fill', ion: 'leaf-outline' },
  star: { sf: 'star.fill', ion: 'star' },
  globe: { sf: 'globe', ion: 'globe-outline' },
  bookmark: { sf: 'bookmark', ion: 'bookmark-outline' },
  bookmarkFill: { sf: 'bookmark.fill', ion: 'bookmark' },
};

export function AppIcon({
  name,
  size = 20,
  color,
  style,
}: {
  name: AppIconName;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  const entry = ICON_MAP[name];
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={entry.sf}
        tintColor={color}
        resizeMode="scaleAspectFit"
        style={[{ width: size, height: size }, style]}
      />
    );
  }
  return <Ionicons name={entry.ion} size={size} color={color} style={style as never} />;
}
