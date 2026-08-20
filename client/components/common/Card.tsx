import React from 'react';
import { View, Text } from 'react-native';

interface CardProps {
  title?: string;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, children }) => {
  return (
    <View className="mb-4 rounded-lg bg-white p-4 shadow">
      {title && <Text className="mb-3 font-bold">{title}</Text>}
      {children}
    </View>
  );
};
