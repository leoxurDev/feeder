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

import type { DashboardWidgetProps } from '@/widgets/widget-types';

const INITIAL_DASHBOARD_PROPS: DashboardWidgetProps = {
  babyName: 'Nourish',
  ageLabel: 'Ready',
  nextFeedLabel: 'Open to log feed',
  recommendedSide: 'Left',
  feedsToday: 0,
  volumeLabel: '--',
  wetDiapers: 0,
  dirtyDiapers: 0,
  diaperEnabled: true,
  momWater: 0,
  vaccineBadge: 'IAP',
  vaccineLine: 'Open app to sync schedule',
  vaccineUrgent: false,
  vaccineEnabled: true,
  timerActive: false,
  updatedAtLabel: 'Now',
};

function NourishDashboardLayout(
  props: DashboardWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  var dark = environment && environment.colorScheme === 'dark';
  var bg = dark ? '#171316' : '#FFF9F2';
  var cardBg = dark ? '#231D22' : '#FFFFFF';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var onTint = dark ? '#171316' : '#FFFFFF';
  var primary = dark ? '#F18E74' : '#BA492E';
  var primaryText = dark ? '#F6A58F' : '#B84429';
  var mint = dark ? '#6FD0A4' : '#247F5A';
  var mintText = dark ? '#8ADBB6' : '#1D6E4D';
  var mintSoft = dark ? '#193127' : '#E5F7EE';
  var skyText = dark ? '#97C9F2' : '#235F92';
  var skySoft = dark ? '#1A2D3B' : '#E6F3FC';
  var vacBg = props.vaccineUrgent ? (dark ? '#3B1E20' : '#FDEBEB') : (dark ? '#29223B' : '#F0ECFB');
  var vacFg = props.vaccineUrgent ? (dark ? '#F69A9E' : '#9F282F') : (dark ? '#C6B7EE' : '#58419B');

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(bg),
        cornerRadius(24),
        paddingAll(12),
        openURL('feeder://'),
      ]}>
      <Row modifiers={[fillMaxWidth()]}>
        <Column modifiers={[padding(0, 0, 8, 0)]}>
          <Text color={textMain} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
            {props.babyName}
          </Text>
          <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
            {props.ageLabel + ' · ' + props.updatedAtLabel}
          </Text>
        </Column>
        <Spacer modifiers={[width(10)]} />
        <Column
          modifiers={[
            background(props.timerActive ? mint : primary),
            cornerRadius(12),
            padding(9, 4, 9, 4),
          ]}>
          <Text color={onTint} style={{ fontSize: 11, fontWeight: 'bold' }}>
            {props.timerActive ? 'LIVE' : 'NOURISH'}
          </Text>
        </Column>
      </Row>

      <Spacer modifiers={[height(8)]} />

      <Column
        modifiers={[
          fillMaxWidth(),
          background(cardBg),
          cornerRadius(16),
          padding(12, 9, 12, 9),
        ]}>
        <Text color={primaryText} style={{ fontSize: 11, fontWeight: 'bold' }}>
          NEXT FEED
        </Text>
        <Text color={textMain} maxLines={1} style={{ fontSize: 18, fontWeight: 'bold' }}>
          {props.nextFeedLabel}
        </Text>
        <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
          {'Start ' + props.recommendedSide + ' · ' + props.feedsToday + ' feeds · ' + props.volumeLabel}
        </Text>
      </Column>

      <Spacer modifiers={[height(8)]} />

      <Row modifiers={[fillMaxWidth()]}>
        <Column
          modifiers={[
            background(skySoft),
            cornerRadius(14),
            padding(12, 8, 12, 8),
          ]}>
          <Text color={skyText} style={{ fontSize: 11, fontWeight: 'bold' }}>
            {props.diaperEnabled ? 'DIAPERS' : 'FEEDS'}
          </Text>
          <Text color={textMain} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold' }}>
            {props.diaperEnabled ? props.wetDiapers + 'W · ' + props.dirtyDiapers + 'D' : props.feedsToday + ' today'}
          </Text>
        </Column>

        <Spacer modifiers={[width(8)]} />

        <Column
          modifiers={[
            background(mintSoft),
            cornerRadius(14),
            padding(12, 8, 12, 8),
          ]}>
          <Text color={mintText} style={{ fontSize: 11, fontWeight: 'bold' }}>
            WATER
          </Text>
          <Text color={textMain} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold' }}>
            {props.momWater + ' / 8'}
          </Text>
        </Column>
      </Row>

      {props.vaccineEnabled ? (
        <Column modifiers={[fillMaxWidth(), padding(0, 8, 0, 0)]}>
          <Column
            modifiers={[
              fillMaxWidth(),
              background(vacBg),
              cornerRadius(14),
              padding(12, 8, 12, 8),
            ]}>
            <Text color={vacFg} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
              {'VACCINE · ' + props.vaccineBadge}
            </Text>
            <Text color={textMain} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
              {props.vaccineLine}
            </Text>
          </Column>
        </Column>
      ) : null}
    </Column>
  );
}

export const dashboardWidget = createWidget<DashboardWidgetProps>(
  'NourishDashboard',
  NourishDashboardLayout,
  INITIAL_DASHBOARD_PROPS
);
