import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { OnboardingModal } from '../components/OnboardingModal';
import { CatteryProvider } from '../context/CatteryContext';
import { theme } from '../theme/theme';

export default function RootLayout() {
  return (
    <CatteryProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { color: theme.colors.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="cat/[id]" options={{ title: '貓咪檔案' }} />
        <Stack.Screen name="cat/form" options={{ title: '新增貓咪' }} />
        <Stack.Screen name="litter/[id]" options={{ title: '窩次與幼貓成長' }} />
        <Stack.Screen name="guide" options={{ title: '使用教學與功能導覽' }} />
      </Stack>
      <OnboardingModal />
    </CatteryProvider>
  );
}
