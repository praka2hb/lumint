import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useProfile } from '@/contexts/ProfileContext';
import { useStreaming } from '@/contexts/StreamingContext';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function StreamingScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { 
    currentStream, 
    viewerCount, 
    isStreaming, 
    isWebcamOn, 
    isMicOn, 
    toggleWebcam, 
    toggleMic, 
    endStream,
    error
  } = useStreaming();
  const { profile } = useProfile();
  
  const [isEnding, setIsEnding] = useState(false);

  // Redirect if not streaming
  useEffect(() => {
    if (!isStreaming || !currentStream) {
      router.replace('/(tabs)/livestream');
    }
  }, [isStreaming, currentStream]);

  const handleEndStream = async () => {
    if (!currentStream || !profile) return;

    Alert.alert(
      'End Stream',
      'Are you sure you want to end your live stream?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Stream',
          style: 'destructive',
          onPress: async () => {
            setIsEnding(true);
            try {
              const success = await endStream(currentStream.id, profile.publicKey);
              if (success) {
                router.replace('/(tabs)/livestream');
              } else {
                Alert.alert('Error', error || 'Failed to end stream');
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to end stream');
            } finally {
              setIsEnding(false);
            }
          }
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
          style={[styles.endButton, { backgroundColor: '#ff4444' }]}
          onPress={handleEndStream}
          disabled={isEnding}
        >
          <ThemedText style={styles.endButtonText}>
            {isEnding ? 'Ending...' : 'End Stream'}
          </ThemedText>
        </TouchableOpacity>
      </View>

      {/* Video Container */}
      <View style={[styles.videoContainer, { backgroundColor: colors.border }]}>
        <View style={styles.videoPlaceholder}>
          <IconSymbol name="video" size={64} color={colors.icon} />
          <ThemedText style={[styles.videoText, { color: colors.icon }]}>
            Your camera feed will appear here
          </ThemedText>
          <ThemedText style={[styles.videoSubtext, { color: colors.icon }]}>
            VideoSDK integration in progress
          </ThemedText>
        </View>

        {/* Stream Title Overlay */}
        <View style={styles.titleOverlay}>
          <ThemedText style={styles.streamTitle} numberOfLines={2}>
            {currentStream.title}
          </ThemedText>
        </View>
      </View>

      {/* Controls */}
      <View style={[styles.controls, { backgroundColor: colors.cardBackground }]}>
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: isMicOn ? colors.accent : '#ff4444' }]}
          onPress={toggleMic}
        >
          <IconSymbol 
            name={isMicOn ? "mic.fill" : "mic.slash.fill"} 
            size={24} 
            color="white" 
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: isWebcamOn ? colors.accent : '#ff4444' }]}
          onPress={toggleWebcam}
        >
          <IconSymbol 
            name={isWebcamOn ? "video.fill" : "video.slash.fill"} 
            size={24} 
            color="white" 
          />
        </TouchableOpacity>

        <View style={[styles.infoPanel, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <ThemedText style={[styles.infoPanelTitle, { color: colors.text }]}>Stream Stats</ThemedText>
          <View style={styles.statRow}>
            <ThemedText style={[styles.statLabel, { color: colors.icon }]}>Viewers:</ThemedText>
            <ThemedText style={[styles.statValue, { color: colors.text }]}>{viewerCount}</ThemedText>
          </View>
          <View style={styles.statRow}>
            <ThemedText style={[styles.statLabel, { color: colors.icon }]}>Duration:</ThemedText>
            <ThemedText style={[styles.statValue, { color: colors.text }]}>Live</ThemedText>
          </View>
        </View>
      </View>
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
  streamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  endButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  endButtonText: {
    color: 'white',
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
  titleOverlay: {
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
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 16,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoPanel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginLeft: 16,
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
}); 