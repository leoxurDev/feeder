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

import type { VaccineWidgetProps } from '@/widgets/widget-types';

const INITIAL_VACCINE_PROPS: VaccineWidgetProps = {
  babyName: 'Baby',
  badgeLabel: 'IAP VACCINES',
  title: 'Indian Vaccine Log',
  dueDateLabel: 'Open app to sync due dates',
  progressLabel: '0/33',
  importanceLine: 'Tap to view schedule & log doses',
  isOverdue: false,
  isDueSoon: false,
};

function NourishVaccinesLayout(
  props: VaccineWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  var dark = environment && environment.colorScheme === 'dark';
  var bg = props.isOverdue
    ? (dark ? '#3B1E20' : '#FDEBEB')
    : props.isDueSoon
      ? (dark ? '#3B2D18' : '#FFF4D6')
      : (dark ? '#29223B' : '#F0ECFB');
  var accentBg = props.isOverdue
    ? (dark ? '#F27D82' : '#B8323A')
    : props.isDueSoon
      ? (dark ? '#F2BE63' : '#C98216')
      : (dark ? '#B3A1E8' : '#6952AC');
  var badgeFg = props.isDueSoon ? '#171316' : (dark ? '#171316' : '#FFFFFF');
  var accentText = props.isOverdue
    ? (dark ? '#F69A9E' : '#9F282F')
    : props.isDueSoon
      ? (dark ? '#F6CE82' : '#8A5600')
      : (dark ? '#C6B7EE' : '#58419B');
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';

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
        <Column modifiers={[background(accentBg), cornerRadius(10), padding(8, 3, 8, 3)]}>
          <Text color={badgeFg} style={{ fontSize: 11, fontWeight: 'bold' }}>
            {props.badgeLabel}
          </Text>
        </Column>
        <Spacer modifiers={[width(10)]} />
        <Text color={accentText} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.progressLabel}
        </Text>
      </Row>

      <Spacer modifiers={[height(10)]} />

      <Text color={textMain} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
        {props.title}
      </Text>
      <Text color={accentText} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
        {props.dueDateLabel}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
        {props.importanceLine}
      </Text>
    </Column>
  );
}

export const vaccineWidget = createWidget<VaccineWidgetProps>(
  'NourishVaccines',
  NourishVaccinesLayout,
  INITIAL_VACCINE_PROPS
);
