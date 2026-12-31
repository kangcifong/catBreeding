import React from 'react';
import { Pressable } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme/theme';

function GuideHeaderButton() {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push('/guide')}
      hitSlop={8}
      style={{ marginRight: 14 }}
      accessibilityLabel="使用教學與功能導覽"
    >
      <Ionicons name="help-circle-outline" size={24} color={theme.colors.primary} />
    </Pressable>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerTitleStyle: { color: theme.colors.ink, fontWeight: '800', fontSize: 18 },
        headerShadowVisible: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inkTertiary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 76,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
          justifyContent: 'center',
        },
        tabBarIconStyle: {
          width: 24,
          height: 24,
          marginBottom: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          lineHeight: 16,
          marginTop: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '總覽',
          headerShown: false,
          tabBarIcon: ({ color }) => (
            <Ionicons name="home-outline" size={22} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="cats"
        options={{
          title: '貓咪',
          headerTitle: '貓咪檔案庫',
          headerRight: () => <GuideHeaderButton />,
          tabBarIcon: ({ color }) => (
            <Ionicons name="paw-outline" size={22} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="simulator"
        options={{
          title: '配種模擬',
          headerTitle: '配種基因與風險模擬',
          headerRight: () => <GuideHeaderButton />,
          tabBarIcon: ({ color }) => (
            <Ionicons name="flask-outline" size={22} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="breeding"
        options={{
          title: '繁育',
          headerTitle: '繁育與幼貓管理',
          headerRight: () => <GuideHeaderButton />,
          tabBarIcon: ({ color }) => (
            <Ionicons name="calendar-outline" size={22} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="compliance"
        options={{
          title: '法規',
          headerTitle: '各國法規與法定台帳',
          headerRight: () => <GuideHeaderButton />,
          tabBarIcon: ({ color }) => (
            <Ionicons name="shield-checkmark-outline" size={22} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
    </Tabs>
  );
}
