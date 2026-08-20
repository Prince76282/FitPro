import React from 'react';
import { View, Text } from 'react-native';

interface DailySummaryProps {
  calories: number;
  goal: number;
  protein: number;
  carbs: number;
  fats: number;
}

export const DailySummary: React.FC<DailySummaryProps> = ({
  calories,
  goal,
  protein,
  carbs,
  fats,
}) => {
  const percentage = Math.min((calories / goal) * 100, 100);

  return (
    <View className="mb-4 rounded-lg bg-white p-4 shadow">
      <Text className="mb-3 font-bold">Daily Summary</Text>
      <View className="mb-2 h-2 overflow-hidden rounded-full bg-gray-200">
        <View className="h-full bg-blue-500" style={{ width: `${percentage}%` }} />
      </View>
      <Text className="mb-3 text-sm text-gray-600">
        {calories} / {goal} kcal
      </Text>
      <View className="flex-row">
        <View className="mr-1 flex-1 rounded bg-red-50 p-2">
          <Text className="text-xs text-gray-600">Protein</Text>
          <Text className="font-bold text-red-600">{protein}g</Text>
        </View>
        <View className="mx-1 flex-1 rounded bg-yellow-50 p-2">
          <Text className="text-xs text-gray-600">Carbs</Text>
          <Text className="font-bold text-yellow-600">{carbs}g</Text>
        </View>
        <View className="ml-1 flex-1 rounded bg-green-50 p-2">
          <Text className="text-xs text-gray-600">Fats</Text>
          <Text className="font-bold text-green-600">{fats}g</Text>
        </View>
      </View>
    </View>
  );
};
