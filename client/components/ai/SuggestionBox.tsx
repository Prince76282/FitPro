import React from 'react';
import { View, Text } from 'react-native';

interface SuggestionBoxProps {
  suggestion: string;
  mealType: string;
  calories: number;
}

export const SuggestionBox: React.FC<SuggestionBoxProps> = ({ suggestion, mealType, calories }) => {
  return (
    <View className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <Text className="mb-1 font-bold">{suggestion}</Text>
      <Text className="text-xs capitalize text-gray-600">{mealType}</Text>
      <Text className="text-sm font-bold text-blue-600">{calories} kcal</Text>
    </View>
  );
};
