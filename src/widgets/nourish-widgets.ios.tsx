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
  var dark = _env && _env.colorScheme === 'dark';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var primaryText = dark ? '#F6A58F' : '#B84429';
  var skyText = dark ? '#97C9F2' : '#235F92';
  var vacText = props.vaccineUrgent ? (dark ? '#F69A9E' : '#9F282F') : (dark ? '#8ADBB6' : '#1D6E4D');
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <HStack>
        <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(textMain)]}>{props.babyName}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(primaryText)]}>
          {props.timerActive ? 'LIVE' : 'NOURISH'}
        </Text>
      </HStack>
      <Text modifiers={[font({ size: 18, weight: 'bold' }), foregroundStyle(textMain)]}>{props.nextFeedLabel}</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(textMuted)]}>
        Start {props.recommendedSide} · {props.feedsToday} feeds · {props.volumeLabel}
      </Text>
      {props.diaperEnabled ? (
        <Text modifiers={[font({ size: 12 }), foregroundStyle(skyText)]}>
          Diapers: {props.wetDiapers}W · {props.dirtyDiapers}D · Water: {props.momWater}/8
        </Text>
      ) : null}
      {props.vaccineEnabled ? (
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(vacText)]}>
          Vaccine: {props.vaccineLine}
        </Text>
      ) : null}
    </VStack>
  );
}

function NourishFeedIos(props: FeedWidgetProps, _env: WidgetEnvironment) {
  'widget';
  var dark = _env && _env.colorScheme === 'dark';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var primaryText = dark ? '#F6A58F' : '#B84429';
  var mintText = dark ? '#8ADBB6' : '#1D6E4D';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(primaryText)]}>
        {props.timerRunning ? 'TIMER LIVE' : 'NEXT FEED'}
      </Text>
      <Text modifiers={[font({ size: 19, weight: 'bold' }), foregroundStyle(textMain)]}>{props.statusLabel}</Text>
      <Text modifiers={[font({ size: 11 }), foregroundStyle(textMuted)]}>
        {props.subLabel}
      </Text>
      <Spacer />
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(mintText)]}>
        Start {props.sideLabel} side
      </Text>
    </VStack>
  );
}

function NourishDiapersIos(props: DiaperWidgetProps, _env: WidgetEnvironment) {
  'widget';
  var dark = _env && _env.colorScheme === 'dark';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var skyText = dark ? '#97C9F2' : '#235F92';
  var mintText = dark ? '#8ADBB6' : '#1D6E4D';
  return (
    <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 12 })]}>
      <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(skyText)]}>
        {props.diaperEnabled ? 'DIAPERS' : 'MOM CARE'}
      </Text>
      <Text modifiers={[font({ size: 19, weight: 'bold' }), foregroundStyle(textMain)]}>
        {props.diaperEnabled ? `${props.wetCount}W · ${props.dirtyCount}D` : `${props.momWater} / 8`}
      </Text>
      <Spacer />
      <Text modifiers={[font({ size: 11 }), foregroundStyle(mintText)]}>
        Water {props.momWater}/8 · D3 {props.vitD3Done ? 'Done' : 'Pending'}
      </Text>
    </VStack>
  );
}

function NourishVaccinesIos(props: VaccineWidgetProps, _env: WidgetEnvironment) {
  'widget';
  var dark = _env && _env.colorScheme === 'dark';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var primaryText = dark ? '#F6A58F' : '#B84429';
  var badgeText = props.isOverdue ? (dark ? '#F69A9E' : '#9F282F') : (dark ? '#C6B7EE' : '#58419B');
  return (
    <VStack alignment="leading" spacing={5} modifiers={[padding({ all: 12 })]}>
      <HStack>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(badgeText)]}>
          {props.badgeLabel}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 11 }), foregroundStyle(textMuted)]}>
          {props.progressLabel}
        </Text>
      </HStack>
      <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(textMain)]}>{props.title}</Text>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(primaryText)]}>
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

export function reloadNativeWidgets(): void {
  try {
    dashboardWidget.reload();
    feedWidget.reload();
    diaperWidget.reload();
    vaccineWidget.reload();
  } catch {
    // Ignore silently when native widget bridge is unavailable
  }
}
