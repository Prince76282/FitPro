import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { useAuthStore } from '../store';
import '../global.css';

export default function RootLayout() {
  const { initialize, isLoading } = useAuthStore();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View className="flex-1 items-center justify-center bg-white">
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0A1F44' } }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="(modals)/add-meal" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="(modals)/add-progress" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="(modals)/ai-result-modal" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="(modals)/edit-profile" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="(modals)/change-password" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="(modals)/preferences" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
