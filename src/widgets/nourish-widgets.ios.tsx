import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { foregroundStyle, font, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type {
  AllWidgetSnapshots,
  DashboardWidgetProps,
  DiaperWidgetProps,
  FeedWidgetProps,
  VaccineWidgetProps,
} from '@/widgets/widget-types';

function NourishDashboardIos(props: DashboardWidgetProps, _env: WidgetEnvironment) {
  'widget';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <HStack>
        <Text modifiers={[font({ size: 16, weight: 'bold' })]}>{props.babyName}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 10, weight: 'semibold' }), foregroundStyle('#C96B4B')]}>
          {props.timerActive ? 'LIVE' : 'NOURISH'}
        </Text>
      </HStack>
      <Text modifiers={[font({ size: 18, weight: 'bold' })]}>{props.nextFeedLabel}</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle('#736559')]}>
        Start {props.recommendedSide} · {props.feedsToday} feeds · {props.volumeLabel}
      </Text>
      {props.diaperEnabled ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle('#3D6B82')]}>
          Diapers: {props.wetDiapers}W · {props.dirtyDiapers}D · Water: {props.momWater}/8
        </Text>
      ) : null}
      {props.vaccineEnabled ? (
        <Text
          modifiers={[
            font({ size: 12, weight: 'semibold' }),
            foregroundStyle(props.vaccineUrgent ? '#C63D3D' : '#4F7B64'),
          ]}>
          Vaccine: {props.vaccineLine}
        </Text>
      ) : null}
    </VStack>
  );
}

function NourishFeedIos(props: FeedWidgetProps, _env: WidgetEnvironment) {
  'widget';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle('#C96B4B')]}>
        {props.timerRunning ? 'TIMER LIVE' : 'NEXT FEED'}
      </Text>
      <Text modifiers={[font({ size: 19, weight: 'bold' })]}>{props.statusLabel}</Text>
      <Text modifiers={[font({ size: 11 }), foregroundStyle('#736559')]}>
        {props.subLabel}
      </Text>
      <Spacer />
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#4F7B64')]}>
        Start {props.sideLabel} side
      </Text>
    </VStack>
  );
}

function NourishDiapersIos(props: DiaperWidgetProps, _env: WidgetEnvironment) {
  'widget';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle('#3D6B82')]}>
        {props.diaperEnabled ? 'DIAPERS' : 'MOM CARE'}
      </Text>
      <Text modifiers={[font({ size: 19, weight: 'bold' })]}>
        {props.diaperEnabled ? `${props.wetCount}W · ${props.dirtyCount}D` : `${props.momWater} / 8`}
      </Text>
      <Spacer />
      <Text modifiers={[font({ size: 11 }), foregroundStyle('#4F7B64')]}>
        Water {props.momWater}/8 · D3 {props.vitD3Done ? 'Done' : 'Pending'}
      </Text>
    </VStack>
  );
}

function NourishVaccinesIos(props: VaccineWidgetProps, _env: WidgetEnvironment) {
  'widget';
  return (
    <VStack alignment="leading" spacing={5} modifiers={[padding({ all: 12 })]}>
      <HStack>
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            foregroundStyle(props.isOverdue ? '#C63D3D' : '#4F7B64'),
          ]}>
          {props.badgeLabel}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 10 }), foregroundStyle('#736559')]}>
          {props.progressLabel}
        </Text>
      </HStack>
      <Text modifiers={[font({ size: 15, weight: 'bold' })]}>{props.title}</Text>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle('#C96B4B')]}>
        {props.dueDateLabel}
      </Text>
    </VStack>
  );
}

const dashboardWidget = createWidget<DashboardWidgetProps>('NourishDashboard', NourishDashboardIos);
const feedWidget = createWidget<FeedWidgetProps>('NourishFeed', NourishFeedIos);
const diaperWidget = createWidget<DiaperWidgetProps>('NourishDiapers', NourishDiapersIos);
const vaccineWidget = createWidget<VaccineWidgetProps>('NourishVaccines', NourishVaccinesIos);

export function syncNativeWidgets(snapshots: AllWidgetSnapshots): void {
  try {
    dashboardWidget.updateSnapshot(snapshots.dashboard);
    feedWidget.updateSnapshot(snapshots.feed);
    diaperWidget.updateSnapshot(snapshots.diapers);
    vaccineWidget.updateSnapshot(snapshots.vaccines);
  } catch {
    // Ignore silently when native widget bridge is unavailable
  }
}
