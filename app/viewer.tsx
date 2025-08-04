import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StreamEndNotification } from '@/components/StreamEndNotification';
import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useStreaming } from '@/contexts/StreamingContext';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function ViewerScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { 
    currentStream, 
    viewerCount, 
    isViewing, 
    leaveStream,
    streamEndNotification,
    hideStreamEndNotification,
    error
  } = useStreaming();
  
  const [isLeaving, setIsLeaving] = useState(false);

  // Redirect if not viewing
  useEffect(() => {
    if (!isViewing || !currentStream) {
      router.replace('/(tabs)/livestream');
    }
  }, [isViewing, currentStream]);

  const handleLeaveStream = async () => {
    setIsLeaving(true);
    try {
      leaveStream();
      router.replace('/(tabs)/livestream');
    } catch (err) {
      Alert.alert('Error', 'Failed to leave stream');
    } finally {
      setIsLeaving(false);
    }
  };

  const handleBackPress = () => {
    Alert.alert(
      'Leave Stream',
      'Are you sure you want to leave this stream?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'default',
          onPress: handleLeaveStream
        }
      ]
    );
  };

  if (!currentStream) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading stream...</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Stream Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackPress}
        >
          <IconSymbol name="chevron.left" size={24} color={colors.icon} />
        </TouchableOpacity>
        
        <View style={styles.streamInfo}>
          <View style={[styles.liveIndicator, { backgroundColor: colors.accent }]}>
            <ThemedText style={styles.liveText}>LIVE</ThemedText>
          </View>
          <View style={styles.viewerInfo}>
            <IconSymbol name="eye" size={16} color={colors.icon} />
            <ThemedText style={[styles.viewerCount, { color: colors.icon }]}>{viewerCount}</ThemedText>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.leaveButton, { borderColor: '#ff4444' }]}
          onPress={handleLeaveStream}
          disabled={isLeaving}
        >
          <ThemedText style={[styles.leaveButtonText, { color: '#ff4444' }]}>
            {isLeaving ? 'Leaving...' : 'Leave'}
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Video Container */}
      <View style={[styles.videoContainer, { backgroundColor: colors.border }]}>
        <View style={styles.videoPlaceholder}>
          <IconSymbol name="video" size={64} color={colors.icon} />
          <ThemedText style={[styles.videoText, { color: colors.icon }]}>
            Stream video will appear here
          </ThemedText>
          <ThemedText style={[styles.videoSubtext, { color: colors.icon }]}>
            VideoSDK integration in progress
          </ThemedText>
        </View>

        {/* Stream Info Overlay */}
        <View style={styles.infoOverlay}>
          <ThemedText style={styles.streamTitle} numberOfLines={2}>
            {currentStream.title}
          </ThemedText>
          <ThemedText style={styles.creatorName}>
            by {currentStream.creatorUsername || currentStream.creatorPublicKey?.slice(0, 8) + '...' || 'Unknown'}
          </ThemedText>
        </View>
      </View>

      {/* Viewer Controls */}
      <View style={[styles.controls, { backgroundColor: colors.cardBackground }]}>
        <View style={[styles.infoPanel, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <ThemedText style={[styles.infoPanelTitle, { color: colors.text }]}>Stream Info</ThemedText>
          <View style={styles.statRow}>
            <ThemedText style={[styles.statLabel, { color: colors.icon }]}>Creator:</ThemedText>
            <ThemedText style={[styles.statValue, { color: colors.text }]}>
              {currentStream.creatorUsername || currentStream.creatorPublicKey?.slice(0, 8) + '...' || 'Unknown'}
            </ThemedText>
          </View>
          <View style={styles.statRow}>
            <ThemedText style={[styles.statLabel, { color: colors.icon }]}>Viewers:</ThemedText>
            <ThemedText style={[styles.statValue, { color: colors.text }]}>{viewerCount}</ThemedText>
          </View>
          <View style={styles.statRow}>
            <ThemedText style={[styles.statLabel, { color: colors.icon }]}>Status:</ThemedText>
            <ThemedText style={[styles.statValue, { color: colors.accent }]}>Live</ThemedText>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.accent }]}
            onPress={() => Alert.alert('Feature Coming Soon', 'Chat feature will be available soon!')}
          >
            <IconSymbol name="message" size={20} color="white" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.accent }]}
            onPress={() => Alert.alert('Feature Coming Soon', 'Share feature will be available soon!')}
          >
            <IconSymbol name="square.and.arrow.up" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Stream End Notification */}
      {streamEndNotification && (
        <StreamEndNotification
          visible={streamEndNotification.visible}
          streamTitle={streamEndNotification.streamTitle}
          creatorName={streamEndNotification.creatorName}
          message={streamEndNotification.message}
          onClose={hideStreamEndNotification}
          onGoBack={() => {
            hideStreamEndNotification();
            router.replace('/(tabs)/livestream');
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
  },
  streamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    justifyContent: 'center',
  },
  liveIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  liveText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  viewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewerCount: {
    fontSize: 16,
    fontWeight: '600',
  },
  leaveButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  leaveButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  videoContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  videoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  videoText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  videoSubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  infoOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    padding: 12,
  },
  streamTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  creatorName: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
  },
  infoPanel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  infoPanelTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtons: {
    gap: 8,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 