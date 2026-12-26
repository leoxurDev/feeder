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
  progressLabel: '0/31',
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
  var accent = props.isOverdue ? '#B8323A' : props.isDueSoon ? '#8A5600' : '#6952AC';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#A3938B' : '#5F5249';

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
        <Column modifiers={[background(accent), cornerRadius(10), padding(8, 3, 8, 3)]}>
          <Text color="#FFFFFF" style={{ fontSize: 10, fontWeight: 'bold' }}>
            {props.badgeLabel}
          </Text>
        </Column>
        <Spacer modifiers={[width(10)]} />
        <Text color={accent} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.progressLabel}
        </Text>
      </Row>

      <Spacer modifiers={[height(10)]} />

      <Text color={textMain} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>
        {props.title}
      </Text>
      <Text color={accent} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold' }}>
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
