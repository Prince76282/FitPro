import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme'; // Use your project's theme

interface EditScreenInfoProps {
  path: string;
}

export const EditScreenInfo: React.FC<EditScreenInfoProps> = ({ path }) => {
  const title = 'Open up the code for this screen:';
  const description =
    'Change any of the text, save the file, and your app will automatically update.';

  return (
    <View style={styles.outerContainer}>
      <View style={styles.getStartedContainer}>
        {/* Title */}
        <Text style={styles.getStartedText}>{title}</Text>

        {/* Path Highlight Box */}
        <View style={styles.codeHighlightContainer}>
          <Text style={styles.codeText}>{path}</Text>
        </View>

        {/* Description */}
        <Text style={styles.descriptionText}>{description}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  getStartedContainer: {
    alignItems: 'center',
    marginHorizontal: 40,
    backgroundColor: COLORS.card || '#1A1A1A', // Card-style grouping
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border || '#2A2A2A',
  },
  getStartedText: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 24,
    textAlign: 'center',
    color: COLORS.textPrimary || '#FFFFFF',
    marginBottom: 12,
  },
  codeHighlightContainer: {
    backgroundColor: COLORS.inputBg || '#2A2A2A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.accent || '#FF6B00', // Subtle accent border
  },
  codeText: {
    color: COLORS.accent || '#FF6B00',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 14,
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: COLORS.textSecondary || '#A0A0A0',
  },
});