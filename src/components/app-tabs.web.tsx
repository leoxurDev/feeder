import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Colors, Fonts } from '@/constants/theme';
import { useApp, useT } from '@/store/app-context';

function PillTabIcon({
  focused,
  activeIcon,
  inactiveIcon,
  activeColor,
  inactiveColor,
  pillBg,
}: {
  focused: boolean;
  activeIcon: AppIconName;
  inactiveIcon: AppIconName;
  activeColor: string;
  inactiveColor: string;
  pillBg: string;
}) {
  return (
    <View style={[styles.pill, focused ? { backgroundColor: pillBg } : null]}>
      <AppIcon
        name={focused ? activeIcon : inactiveIcon}
        size={20}
        color={focused ? activeColor : inactiveColor}
      />
    </View>
  );
}

export default function AppTabs() {
  const { effectiveScheme } = useApp();
  const t = useT();
  const colors = Colors[effectiveScheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 76,
          paddingTop: 6,
          paddingBottom: 10,
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.sans,
          fontSize: 11.5,
          lineHeight: 15,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabHome,
          tabBarIcon: ({ focused }) => (
            <PillTabIcon
              focused={focused}
              activeIcon="home"
              inactiveIcon="homeOutline"
              activeColor={colors.primary}
              inactiveColor={colors.textMuted}
              pillBg={colors.primarySoft}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: t.tabLog,
          tabBarIcon: ({ focused }) => (
            <PillTabIcon
              focused={focused}
              activeIcon="log"
              inactiveIcon="logOutline"
              activeColor={colors.primary}
              inactiveColor={colors.textMuted}
              pillBg={colors.primarySoft}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="meals"
        options={{
          title: t.tabMeals,
          tabBarIcon: ({ focused }) => (
            <PillTabIcon
              focused={focused}
              activeIcon="meals"
              inactiveIcon="mealsOutline"
              activeColor={colors.primary}
              inactiveColor={colors.textMuted}
              pillBg={colors.primarySoft}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t.tabAi,
          tabBarIcon: ({ focused }) => (
            <PillTabIcon
              focused={focused}
              activeIcon="sparkles"
              inactiveIcon="sparklesOutline"
              activeColor={colors.primary}
              inactiveColor={colors.textMuted}
              pillBg={colors.primarySoft}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.tabBaby,
          tabBarIcon: ({ focused }) => (
            <PillTabIcon
              focused={focused}
              activeIcon="baby"
              inactiveIcon="babyOutline"
              activeColor={colors.primary}
              inactiveColor={colors.textMuted}
              pillBg={colors.primarySoft}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 56,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
