import React from 'react';
import { FontAwesome } from '@expo/vector-icons';

interface TabBarIconProps extends React.ComponentProps<typeof FontAwesome> {
  color: string;
}

export const TabBarIcon: React.FC<TabBarIconProps> = ({ color, ...props }) => {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} color={color} {...props} />;
};
