import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, ...props }) => {
  return (
    <View className="mb-4">
      {label && <Text className="mb-1 text-sm font-bold">{label}</Text>}
      <TextInput
        className={`rounded-lg border p-3 ${error ? 'border-red-500' : 'border-gray-300'}`}
        placeholderTextColor="#999"
        {...props}
      />
      {error && <Text className="mt-1 text-xs text-red-500">{error}</Text>}
    </View>
  );
};
