import { Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  height,
  openURL,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { DiaperWidgetProps } from '@/widgets/widget-types';

const INITIAL_DIAPER_PROPS: DiaperWidgetProps = {
  wetCount: 0,
  dirtyCount: 0,
  momWater: 0,
  vitD3Done: false,
  diaperEnabled: true,
};

function NourishDiapersLayout(
  props: DiaperWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  var dark = environment && environment.colorScheme === 'dark';
  var bg = dark ? '#171316' : '#FFF9F2';
  var textMain = dark ? '#F8F1EC' : '#2E2520';
  var textMuted = dark ? '#AFA098' : '#6A5D53';
  var onTint = dark ? '#171316' : '#FFFFFF';
  var skyBg = dark ? '#7AB9EC' : '#2F72AB';
  var mintText = dark ? '#8ADBB6' : '#1D6E4D';

  var mainValue = props.diaperEnabled
    ? props.wetCount + 'W · ' + props.dirtyCount + 'D'
    : props.momWater + ' / 8';
  var subText = props.diaperEnabled ? 'Wet · Dirty today' : 'Glasses of water';
  var footerText = props.diaperEnabled
    ? 'Water ' + props.momWater + '/8 · D3 ' + (props.vitD3Done ? 'Done' : 'Due')
    : 'Vit D3: ' + (props.vitD3Done ? 'Done' : 'Pending');

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(bg),
        cornerRadius(24),
        paddingAll(12),
        openURL('feeder://log'),
      ]}>
      <Column modifiers={[background(skyBg), cornerRadius(10), padding(8, 3, 8, 3)]}>
        <Text color={onTint} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {props.diaperEnabled ? 'DIAPERS' : 'MOM CARE'}
        </Text>
      </Column>

      <Spacer modifiers={[height(12)]} />

      <Text color={textMain} maxLines={1} style={{ fontSize: 20, fontWeight: 'bold' }}>
        {mainValue}
      </Text>
      <Text color={textMuted} maxLines={1} style={{ fontSize: 11 }}>
        {subText}
      </Text>

      <Spacer modifiers={[height(12)]} />

      <Text color={mintText} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
        {footerText}
      </Text>
    </Column>
  );
}

export const diaperWidget = createWidget<DiaperWidgetProps>(
  'NourishDiapers',
  NourishDiapersLayout,
  INITIAL_DIAPER_PROPS
);
