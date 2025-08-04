import React, { useEffect } from 'react';
import { Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

interface StreamEndNotificationProps {
  visible: boolean;
  streamTitle?: string;
  creatorName?: string;
  message?: string;
  onClose: () => void;
  onGoBack: () => void;
}

export const StreamEndNotification: React.FC<StreamEndNotificationProps> = ({
  visible,
  streamTitle,
  creatorName,
  message,
  onClose,
  onGoBack,
}) => {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    if (visible) {
      // Auto-close after 5 seconds
      const timer = setTimeout(onClose, 5000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.container}>
          <View style={[styles.notificationCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
            {/* Header */}
            <View style={styles.header}>
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(255, 68, 68, 0.1)' }]}>
                <IconSymbol name="video.slash.fill" size={32} color="#ff4444" />
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <IconSymbol name="xmark" size={20} color={colors.icon} />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <View style={styles.content}>
              <ThemedText type="title" style={[styles.title, { color: colors.text }]}>
                Stream Ended
              </ThemedText>
              
              <ThemedText style={[styles.message, { color: colors.tabIconDefault }]}>
                {message || 'The live stream you were watching has ended.'}
              </ThemedText>

              {streamTitle && (
                <View style={[styles.streamInfo, { backgroundColor: colors.cardBackground }]}>
                  <IconSymbol name="play.rectangle" size={16} color={colors.tint} />
                  <ThemedText style={[styles.streamTitle, { color: colors.text }]} numberOfLines={2}>
                    {streamTitle}
                  </ThemedText>
                </View>
              )}

              {creatorName && (
                <View style={styles.creatorInfo}>
                  <IconSymbol name="person.circle" size={16} color={colors.tabIconDefault} />
                  <ThemedText style={[styles.creatorName, { color: colors.tabIconDefault }]}>
                    by {creatorName}
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.secondaryButton, { borderColor: colors.border }]}
                onPress={onClose}
              >
                <ThemedText style={[styles.secondaryButtonText, { color: colors.text }]}>
                  Dismiss
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: colors.accent }]}
                onPress={onGoBack}
              >
                <IconSymbol name="arrow.left" size={16} color="white" />
                <ThemedText style={styles.primaryButtonText}>
                  Go Back
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    maxWidth: 400,
  },
  notificationCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 0,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
    paddingTop: 0,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  streamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  streamTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  creatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  creatorName: {
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingTop: 0,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 8,
    padding: 12,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
