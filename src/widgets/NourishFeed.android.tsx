import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FeedWidgetProps } from '@/widgets/widget-types';

const INITIAL_FEED_PROPS: FeedWidgetProps = {
  babyName: 'Baby',
  statusLabel: 'Log Feed',
  subLabel: 'Tap to track',
  sideLabel: 'Left',
  feedsToday: 0,
  timerRunning: false,
};

function NourishFeedLayout(
  props: FeedWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  var dark = environment && environment.colorScheme === 'dark';
  var bg = dark ? '#171316' : '#FFF9F2';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var onTint = dark ? '#171316' : '#FFFFFF';
  var accentBg = props.timerRunning ? (dark ? '#6FD0A4' : '#247F5A') : (dark ? '#F18E74' : '#BA492E');
  var accentText = props.timerRunning ? (dark ? '#8ADBB6' : '#1D6E4D') : (dark ? '#F6A58F' : '#B84429');

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(bg),
        cornerRadius(24),
        paddingAll(12),
        openURL('feeder://log'),
      ]}>
      <Row modifiers={[fillMaxWidth()]}>
        <Column modifiers={[background(accentBg), cornerRadius(10), padding(8, 3, 8, 3)]}>
          <Text color={onTint} style={{ fontSize: 11, fontWeight: 'bold' }}>
            {props.timerRunning ? 'LIVE' : 'FEED'}
          </Text>
        </Column>
        <Spacer modifiers={[width(10)]} />
        <Text color={textMuted} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.feedsToday + ' today'}
        </Text>
      </Row>

      <Spacer modifiers={[height(12)]} />

      <Text color={textMain} maxLines={1} style={{ fontSize: 20, fontWeight: 'bold' }}>
        {props.statusLabel}
      </Text>
      <Text color={textMuted} maxLines={2} style={{ fontSize: 11 }}>
        {props.subLabel}
      </Text>

      <Spacer modifiers={[height(12)]} />

      <Text color={accentText} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
        {'Start ' + props.sideLabel}
      </Text>
    </Column>
  );
}

export const feedWidget = createWidget<FeedWidgetProps>(
  'NourishFeed',
  NourishFeedLayout,
  INITIAL_FEED_PROPS
);
