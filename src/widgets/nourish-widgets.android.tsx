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
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type {
  AllWidgetSnapshots,
  DashboardWidgetProps,
  DiaperWidgetProps,
  FeedWidgetProps,
  VaccineWidgetProps,
} from '@/widgets/widget-types';

function NourishDashboardLayout(
  props: DashboardWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  const dark = environment?.colorScheme === 'dark';
  const bg = dark ? '#1E1916' : '#FFFBF5';
  const cardBg = dark ? '#2A231F' : '#F8EFE4';
  const textMain = dark ? '#F7F1EB' : '#2A211B';
  const textMuted = dark ? '#C4B5A7' : '#736559';
  const primary = '#C96B4B';
  const sage = '#4F7B64';
  const info = '#3D6B82';
  const vacBg = props.vaccineUrgent ? (dark ? '#442222' : '#FCE8E6') : dark ? '#28312B' : '#EDF4F0';
  const vacFg = props.vaccineUrgent ? '#C63D3D' : sage;

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        background(bg),
        paddingAll(14),
        openURL('feeder://'),
      ]}>
      <Row modifiers={[fillMaxWidth()]} verticalAlignment="center" horizontalArrangement="spaceBetween">
        <Column>
          <Text
            color={textMain}
            maxLines={1}
            style={{ fontSize: 16, fontWeight: 'bold' }}>
            {props.babyName}
          </Text>
          <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
            {props.ageLabel} · Updated {props.updatedAtLabel}
          </Text>
        </Column>
        <Text
          color="#FFFFFF"
          style={{ fontSize: 10, fontWeight: 'bold' }}
          modifiers={[cornerRadius(10), background(props.timerActive ? sage : primary), padding(8, 4, 8, 4)]}>
          {props.timerActive ? 'TIMER LIVE' : 'NOURISH'}
        </Text>
      </Row>

      <Spacer modifiers={[height(10)]} />

      <Column
        modifiers={[
          fillMaxWidth(),
          cornerRadius(14),
          background(cardBg),
          paddingAll(10),
        ]}>
        <Text color={primary} style={{ fontSize: 10, fontWeight: 'bold' }}>
          NEXT FEED
        </Text>
        <Text color={textMain} maxLines={1} style={{ fontSize: 18, fontWeight: 'bold' }}>
          {props.nextFeedLabel}
        </Text>
        <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
          Start {props.recommendedSide} · {props.feedsToday} feeds · {props.volumeLabel}
        </Text>
      </Column>

      <Spacer modifiers={[height(8)]} />

      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        {props.diaperEnabled ? (
          <Column
            modifiers={[
              cornerRadius(12),
              background(dark ? '#233037' : '#EBF3F7'),
              padding(10, 8, 10, 8),
            ]}>
            <Text color={info} style={{ fontSize: 10, fontWeight: 'bold' }}>
              DIAPERS
            </Text>
            <Text color={textMain} style={{ fontSize: 14, fontWeight: 'bold' }}>
              {props.wetDiapers}W · {props.dirtyDiapers}D
            </Text>
          </Column>
        ) : (
          <Column
            modifiers={[
              cornerRadius(12),
              background(cardBg),
              padding(10, 8, 10, 8),
            ]}>
            <Text color={primary} style={{ fontSize: 10, fontWeight: 'bold' }}>
              FEEDS
            </Text>
            <Text color={textMain} style={{ fontSize: 14, fontWeight: 'bold' }}>
              {props.feedsToday} today
            </Text>
          </Column>
        )}

        <Column
          modifiers={[
            cornerRadius(12),
            background(dark ? '#28312B' : '#EDF4F0'),
            padding(10, 8, 10, 8),
          ]}>
          <Text color={sage} style={{ fontSize: 10, fontWeight: 'bold' }}>
            MOM WATER
          </Text>
          <Text color={textMain} style={{ fontSize: 14, fontWeight: 'bold' }}>
            {props.momWater} / 8
          </Text>
        </Column>
      </Row>

      {props.vaccineEnabled ? (
        <>
          <Spacer modifiers={[height(8)]} />
          <Column
            modifiers={[
              fillMaxWidth(),
              cornerRadius(12),
              background(vacBg),
              padding(10, 8, 10, 8),
            ]}>
            <Text color={vacFg} style={{ fontSize: 10, fontWeight: 'bold' }}>
              VACCINE · {props.vaccineBadge}
            </Text>
            <Text color={textMain} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
              {props.vaccineLine}
            </Text>
          </Column>
        </>
      ) : null}
    </Column>
  );
}

function NourishFeedLayout(
  props: FeedWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  const dark = environment?.colorScheme === 'dark';
  const bg = dark ? '#1E1916' : '#FFFBF5';
  const textMain = dark ? '#F7F1EB' : '#2A211B';
  const textMuted = dark ? '#C4B5A7' : '#736559';
  const primary = props.timerRunning ? '#4F7B64' : '#C96B4B';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        background(bg),
        paddingAll(14),
        openURL('feeder:///log'),
      ]}
      verticalArrangement="spaceBetween">
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween" verticalAlignment="center">
        <Text
          color="#FFFFFF"
          style={{ fontSize: 10, fontWeight: 'bold' }}
          modifiers={[cornerRadius(10), background(primary), padding(7, 3, 7, 3)]}>
          {props.timerRunning ? 'LIVE' : 'FEED'}
        </Text>
        <Text color={textMuted} style={{ fontSize: 10, fontWeight: 'bold' }}>
          {props.feedsToday} today
        </Text>
      </Row>

      <Column>
        <Text color={textMain} maxLines={1} style={{ fontSize: 20, fontWeight: 'bold' }}>
          {props.statusLabel}
        </Text>
        <Text color={textMuted} maxLines={2} style={{ fontSize: 11 }}>
          {props.subLabel}
        </Text>
      </Column>

      <Text color={primary} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
        Start {props.sideLabel} side →
      </Text>
    </Column>
  );
}

function NourishDiapersLayout(
  props: DiaperWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  const dark = environment?.colorScheme === 'dark';
  const bg = dark ? '#1E1916' : '#FFFBF5';
  const textMain = dark ? '#F7F1EB' : '#2A211B';
  const textMuted = dark ? '#C4B5A7' : '#736559';
  const info = '#3D6B82';
  const sage = '#4F7B64';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        background(bg),
        paddingAll(14),
        openURL('feeder:///log'),
      ]}
      verticalArrangement="spaceBetween">
      <Text
        color="#FFFFFF"
        style={{ fontSize: 10, fontWeight: 'bold' }}
        modifiers={[cornerRadius(10), background(info), padding(7, 3, 7, 3)]}>
        {props.diaperEnabled ? 'DIAPERS' : 'MOM CARE'}
      </Text>

      {props.diaperEnabled ? (
        <Column>
          <Text color={textMain} style={{ fontSize: 19, fontWeight: 'bold' }}>
            {props.wetCount}W · {props.dirtyCount}D
          </Text>
          <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
            Wet (pee) · Dirty (poop)
          </Text>
        </Column>
      ) : (
        <Column>
          <Text color={textMain} style={{ fontSize: 19, fontWeight: 'bold' }}>
            {props.momWater} / 8
          </Text>
          <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
            Glasses of water
          </Text>
        </Column>
      )}

      <Text color={sage} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
        {props.diaperEnabled
          ? `Water ${props.momWater}/8 · D3 ${props.vitD3Done ? 'Done' : 'Pending'}`
          : `Vitamin D3: ${props.vitD3Done ? 'Done' : 'Pending'}`}
      </Text>
    </Column>
  );
}

function NourishVaccinesLayout(
  props: VaccineWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  const dark = environment?.colorScheme === 'dark';
  const bg = props.isOverdue
    ? dark ? '#3D1E1E' : '#FCE8E6'
    : props.isDueSoon
      ? dark ? '#3D2E1A' : '#FDF0DF'
      : dark ? '#1E1916' : '#FFFBF5';
  const accent = props.isOverdue ? '#C63D3D' : props.isDueSoon ? '#C47D22' : '#4F7B64';
  const textMain = dark ? '#F7F1EB' : '#2A211B';
  const textMuted = dark ? '#C4B5A7' : '#736559';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        background(bg),
        paddingAll(14),
        openURL('feeder://'),
      ]}
      verticalArrangement="spaceBetween">
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween" verticalAlignment="center">
        <Text
          color="#FFFFFF"
          style={{ fontSize: 10, fontWeight: 'bold' }}
          modifiers={[cornerRadius(10), background(accent), padding(8, 3, 8, 3)]}>
          {props.badgeLabel}
        </Text>
        <Text color={accent} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.progressLabel}
        </Text>
      </Row>

      <Column>
        <Text color={textMain} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
          {props.title}
        </Text>
        <Text color={accent} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
          {props.dueDateLabel}
        </Text>
      </Column>

      <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
        {props.importanceLine}
      </Text>
    </Column>
  );
}

const dashboardWidget = createWidget<DashboardWidgetProps>('NourishDashboard', NourishDashboardLayout, {
  babyName: 'Baby',
  ageLabel: 'Newborn',
  nextFeedLabel: 'Open Nourish',
  recommendedSide: 'Left',
  feedsToday: 0,
  volumeLabel: '0 ml',
  wetDiapers: 0,
  dirtyDiapers: 0,
  diaperEnabled: true,
  momWater: 0,
  vaccineBadge: 'IAP',
  vaccineLine: 'Open app to view schedule',
  vaccineUrgent: false,
  vaccineEnabled: true,
  timerActive: false,
  updatedAtLabel: '--',
});

const feedWidget = createWidget<FeedWidgetProps>('NourishFeed', NourishFeedLayout, {
  babyName: 'Baby',
  statusLabel: 'Log Feed',
  subLabel: 'Tap to track',
  sideLabel: 'Left',
  feedsToday: 0,
  timerRunning: false,
});

const diaperWidget = createWidget<DiaperWidgetProps>('NourishDiapers', NourishDiapersLayout, {
  wetCount: 0,
  dirtyCount: 0,
  momWater: 0,
  vitD3Done: false,
  diaperEnabled: true,
});

const vaccineWidget = createWidget<VaccineWidgetProps>('NourishVaccines', NourishVaccinesLayout, {
  babyName: 'Baby',
  badgeLabel: 'IAP VACCINES',
  title: 'Open Nourish',
  dueDateLabel: 'Track due dates',
  progressLabel: '0/0 logged',
  importanceLine: 'Tap to open Indian pediatrician schedule',
  isOverdue: false,
  isDueSoon: false,
});

export function syncNativeWidgets(snapshots: AllWidgetSnapshots): void {
  try {
    dashboardWidget.updateSnapshot(snapshots.dashboard);
    feedWidget.updateSnapshot(snapshots.feed);
    diaperWidget.updateSnapshot(snapshots.diapers);
    vaccineWidget.updateSnapshot(snapshots.vaccines);
  } catch {
    // Ignore silently in runtimes where native widget bridge is unavailable
  }
}
