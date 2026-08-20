import React from 'react';
import { View, Text } from 'react-native';
import { Meal } from '../../types';

interface MealItemProps {
  meal: Meal;
  onPress?: () => void;
}

export const MealItem: React.FC<MealItemProps> = ({ meal, onPress }) => {
  return (
    <View className="mb-2 rounded-lg bg-white p-4 shadow">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="font-bold">{meal.name}</Text>
          <Text className="text-xs capitalize text-gray-600">{meal.mealType}</Text>
        </View>
        <Text className="font-bold text-blue-600">{meal.calories} kcal</Text>
      </View>
      <View className="mt-2 flex-row justify-between">
        <Text className="text-xs text-gray-600">P: {meal.protein}g</Text>
        <Text className="text-xs text-gray-600">C: {meal.carbs}g</Text>
        <Text className="text-xs text-gray-600">F: {meal.fats}g</Text>
      </View>
    </View>
  );
};
