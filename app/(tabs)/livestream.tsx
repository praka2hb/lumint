import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Logo from '@/components/Logo';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useProfile } from '@/contexts/ProfileContext';
import { useStreaming } from '@/contexts/StreamingContext';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function LiveStreamScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { activeStreams, isLoading, joinStreamAsViewer, startStream, getActiveStreams, error, clearError } = useStreaming();
  const { profile } = useProfile();
  
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [streamTitle, setStreamTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Filter active streams to only show live streams (safety measure)
  const liveStreams = activeStreams.filter(stream => stream.isActive === true);

  // Auto-refresh streams every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isLoading && !refreshing) {
        getActiveStreams();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isLoading, refreshing]);

  // Pull to refresh handler
  const onRefresh = async () => {
    setRefreshing(true);
    clearError(); // Clear any previous errors
    try {
      await getActiveStreams();
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateStream = async () => {
    if (!profile) {
      Alert.alert('Error', 'Please create a profile first to start streaming');
      return;
    }

    if (!streamTitle.trim()) {
      Alert.alert('Error', 'Please enter a stream title');
      return;
    }

    setIsCreating(true);
    try {
      const success = await startStream(profile.publicKey, streamTitle.trim());
      if (success) {
        setCreateModalVisible(false);
        setStreamTitle('');
        // Navigate to streaming screen
        router.push('/streaming' as any);
      } else {
        Alert.alert('Error', error || 'Failed to start stream');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to start stream');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinStream = async (streamId: string) => {
    if (!profile) {
      Alert.alert('Error', 'Please create a profile first to join streams');
      return;
    }

    try {
      const success = await joinStreamAsViewer(streamId, profile.publicKey);
      if (success) {
        // Navigate to viewer screen
        router.push('/viewer' as any);
      } else {
        Alert.alert('Error', error || 'Failed to join stream');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to join stream');
    }
  };

  const LiveStreamCard = ({ stream }: { stream: any }) => {
    // Check if stream was created recently (within last 10 minutes)
    const isNewStream = new Date().getTime() - new Date(stream.createdAt).getTime() < 10 * 60 * 1000;
    
    // Verify stream is actually active before rendering
    if (!stream.isActive) {
      return null; // Don't render ended streams
    }
    
    return (
      <TouchableOpacity 
        style={[styles.streamCard, { backgroundColor: colors.background, borderColor: colors.border }]}
        onPress={() => handleJoinStream(stream.id)}
        activeOpacity={0.8}
      >
        <View style={styles.streamThumbnail}>
          <View style={[styles.thumbnailPlaceholder, { backgroundColor: colors.tabIconDefault }]}>
            <IconSymbol name="play.fill" size={40} color={colors.background} />
          </View>
          
          {/* Live indicator */}
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <ThemedText style={styles.liveText}>LIVE</ThemedText>
          </View>

          {/* New stream indicator */}
          {isNewStream && (
            <View style={styles.newIndicator}>
              <ThemedText style={styles.newText}>NEW</ThemedText>
            </View>
          )}
          
          {/* Viewer count */}
          <View style={styles.viewerCount}>
            <IconSymbol name="person.2.fill" size={12} color={colors.background} />
            <ThemedText style={[styles.viewerText, { color: colors.background }]}>
              {stream.viewerCount?.toLocaleString() || '0'}
            </ThemedText>
          </View>
        </View>

        <View style={styles.streamInfo}>
          <ThemedText style={styles.streamTitle} numberOfLines={2}>{stream.title}</ThemedText>
          <ThemedText style={[styles.creatorName, { color: colors.tabIconDefault }]}>
            {stream.creatorUsername || stream.creatorPublicKey?.slice(0, 8) + '...'}
          </ThemedText>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Logo width={32} height={32} color={colors.tint} />
        
        <View style={styles.headerActions}>
          {/* Refresh Button */}
          <TouchableOpacity 
            style={[styles.refreshButton, { backgroundColor: colors.cardBackground }]}
            onPress={onRefresh}
            disabled={isLoading || refreshing}
          >
            <IconSymbol 
              name="arrow.clockwise" 
              size={16} 
              color={isLoading || refreshing ? colors.tabIconDefault : colors.tint} 
            />
          </TouchableOpacity>

          {/* Go Live Button */}
          <TouchableOpacity 
            style={[styles.goLiveButton, { backgroundColor: colors.accent }]}
            onPress={() => setCreateModalVisible(true)}
          >
            <IconSymbol name="dot.radiowaves.left.and.right" size={16} color="white" />
            <ThemedText style={styles.goLiveText}>Go Live</ThemedText>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollContainer} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
      >
        {/* Error Display */}
        {error && (
          <View style={[styles.errorContainer, { backgroundColor: 'rgba(255, 0, 0, 0.1)', borderColor: 'rgba(255, 0, 0, 0.3)' }]}>
            <IconSymbol name="exclamationmark.triangle.fill" size={16} color="#ff4444" />
            <ThemedText style={[styles.errorText, { color: '#ff4444' }]}>{error}</ThemedText>
            <TouchableOpacity onPress={clearError}>
              <IconSymbol name="xmark.circle.fill" size={16} color="#ff4444" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Live Now</ThemedText>
            <ThemedText style={[styles.streamCount, { color: colors.tabIconDefault }]}>
              {liveStreams.length} stream{liveStreams.length !== 1 ? 's' : ''}
            </ThemedText>
          </View>
          
          {isLoading && !refreshing ? (
            <View style={styles.loadingContainer}>
              <ThemedText style={[styles.loadingText, { color: colors.icon }]}>Loading streams...</ThemedText>
            </View>
          ) : liveStreams.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
              {liveStreams.map((stream) => (
                <LiveStreamCard key={stream.id} stream={stream} />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyContainer}>
              <IconSymbol name="video.slash" size={48} color={colors.tabIconDefault} />
              <ThemedText style={[styles.emptyText, { color: colors.icon }]}>No live streams right now</ThemedText>
              <ThemedText style={[styles.emptySubtext, { color: colors.tabIconDefault }]}>
                Be the first to go live!
              </ThemedText>
              <TouchableOpacity 
                style={[styles.emptyActionButton, { backgroundColor: colors.accent }]}
                onPress={() => setCreateModalVisible(true)}
              >
                <ThemedText style={styles.emptyActionText}>Start Streaming</ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Create Stream Modal */}
      <Modal
        visible={createModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <ThemedText type="subtitle">Start Your Stream</ThemedText>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <IconSymbol name="xmark" size={24} color={colors.icon} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <ThemedText style={[styles.inputLabel, { color: colors.icon }]}>Stream Title</ThemedText>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.cardBackground, borderColor: colors.border, color: colors.text }]}
                value={streamTitle}
                onChangeText={setStreamTitle}
                placeholder="Enter your stream title..."
                placeholderTextColor={colors.icon}
                maxLength={100}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.cancelButton, { borderColor: colors.border }]}
                  onPress={() => setCreateModalVisible(false)}
                >
                  <ThemedText style={[styles.cancelButtonText, { color: colors.icon }]}>Cancel</ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.createButton, { backgroundColor: colors.accent }]}
                  onPress={handleCreateStream}
                  disabled={isCreating || !streamTitle.trim()}
                >
                  <ThemedText style={styles.createButtonText}>
                    {isCreating ? 'Creating...' : 'Start Stream'}
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </ThemedView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goLiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  goLiveText: {
    color: 'white',
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
  },
  section: {
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    flex: 1,
  },
  streamCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  horizontalScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  streamCard: {
    width: 280,
    marginHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  streamThumbnail: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  thumbnailPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveIndicator: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'red',
  },
  liveText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  newIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  newText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  viewerCount: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  viewerText: {
    color: 'white',
    fontSize: 10,
  },
  streamInfo: {
    padding: 12,
  },
  streamTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  creatorName: {
    fontSize: 12,
    marginTop: 2,
  },
  loadingContainer: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  emptyActionButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    marginTop: 8,
  },
  emptyActionText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  createButton: {
    flex: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
}); 