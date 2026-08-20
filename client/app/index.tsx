import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../hooks';

export default function RootIndexScreen() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading) {
    return <Redirect href={isAuthenticated ? '/(tabs)' : '/(auth)/login'} />;
  }

  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3b82f6" />
    </View>
  );
}
