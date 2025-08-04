import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Dimensions, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Logo from '@/components/Logo';
import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useWalletConnection } from '@/components/WalletConnect';
import { Colors } from '@/constants/Colors';
import { useProfile } from '@/contexts/ProfileContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { WalletSession } from '@/utils/walletSession';

const { width: screenWidth } = Dimensions.get('window');
const postSize = (screenWidth - 6) / 3; // 3 posts per row with small gaps

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { disconnect } = useWalletConnection();
  const { profile, isLoading, error, checkProfile } = useProfile();
  const [storedAddress, setStoredAddress] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'posts' | 'reels' | 'tagged'>('posts');
  const router = useRouter();

  useEffect(() => {
    const loadStoredAddress = async () => {
      const address = await WalletSession.getPublicKey();
      setStoredAddress(address);
      
      if (address && !profile && !isLoading) {
        await checkProfile(address);
      }
    };
    
    loadStoredAddress();
  }, [profile, isLoading, checkProfile]);

  useEffect(() => {
    setImageLoadError(false);
  }, [profile?.profilePicture]);

  const handleRefresh = async () => {
    if (!storedAddress) return;
    
    setRefreshing(true);
    try {
      await checkProfile(storedAddress);
    } catch (error) {
      console.error('Error refreshing profile:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreatePost = () => {
    // TODO: Navigate to create post screen
    Alert.alert('Create Post', 'Create post functionality coming soon!');
  };

  const handleDisconnectWallet = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await disconnect();
            await WalletSession.clear();
            setStoredAddress(null);
            router.replace('/landing');
          },
        },
      ]
    );
  };

  const getCategoryIcon = (category: string) => {
    const categoryIcons: { [key: string]: string } = {
      creator: 'paintbrush',
      collector: 'square.grid.3x3',
      artist: 'paintpalette',
      developer: 'laptopcomputer',
      other: 'ellipsis',
    };
    return categoryIcons[category] || 'person';
  };

  const getCategoryDisplayName = (category: string) => {
    const categoryNames: { [key: string]: string } = {
      creator: 'Creator',
      collector: 'Collector',
      artist: 'Artist',
      developer: 'Developer',
      other: 'Other',
    };
    return categoryNames[category] || category;
  };

  const renderProfileImage = () => {
    if (profile?.profilePicture && !imageLoadError) {
      return (
        <Image
          source={{ uri: profile.profilePicture }}
          style={styles.profileImage}
          onError={() => setImageLoadError(true)}
        />
      );
    }
    
    return (
      <View style={[styles.profileImage, styles.profileImagePlaceholder, { backgroundColor: colors.tint }]}>
        <IconSymbol name="person.fill" size={40} color="white" />
      </View>
    );
  };

  const renderStatsItem = (count: string, label: string) => (
    <TouchableOpacity style={styles.statItem}>
      <ThemedText style={styles.statCount}>{count}</ThemedText>
      <ThemedText style={[styles.statLabel, { color: colors.icon }]}>{label}</ThemedText>
    </TouchableOpacity>
  );

  const renderTabButton = (tab: 'posts' | 'reels' | 'tagged', icon: string) => (
    <TouchableOpacity
      style={[styles.tabButton, selectedTab === tab && { borderBottomColor: colors.text }]}
      onPress={() => setSelectedTab(tab)}
    >
      <IconSymbol 
        name={icon as any} 
        size={24} 
        color={selectedTab === tab ? colors.text : colors.icon} 
      />
    </TouchableOpacity>
  );

  const renderPostGrid = () => {
    // Mock posts data - replace with real data from API
    const mockPosts = Array.from({ length: 12 }, (_, index) => ({
      id: index,
      image: `https://picsum.photos/400/400?random=${index}`,
      type: 'image'
    }));

    return (
      <View style={styles.postsGrid}>
        {mockPosts.map((post) => (
          <TouchableOpacity key={post.id} style={styles.postItem}>
            <Image source={{ uri: post.image }} style={styles.postImage} />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (error) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <IconSymbol name="exclamationmark.triangle" size={48} color={colors.icon} />
          <ThemedText type="title" style={styles.errorTitle}>Something went wrong</ThemedText>
          <ThemedText style={[styles.errorMessage, { color: colors.icon }]}>{error}</ThemedText>
          <TouchableOpacity 
            style={[styles.retryButton, { backgroundColor: colors.tint }]} 
            onPress={handleRefresh}
          >
            <ThemedText style={{ color: 'white', fontWeight: '600' }}>Retry</ThemedText>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading profile...</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Logo width={32} height={32} color={colors.tint} />
        <TouchableOpacity onPress={handleDisconnectWallet}>
          <Ionicons name="log-out-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            {renderProfileImage()}
            
            <View style={styles.statsContainer}>
              {renderStatsItem('0', 'Posts')}
              {renderStatsItem('1K', 'Followers')}
              {renderStatsItem('34', 'Following')}
            </View>
          </View>

          {profile && (
            <View style={styles.profileInfo}>
              <ThemedText type="defaultSemiBold" style={styles.displayName}>
                @{profile.username}
              </ThemedText>
              
              <View style={styles.categoryBadge}>
                <IconSymbol 
                  name={getCategoryIcon(profile.category) as any} 
                  size={14} 
                  color={colors.tint} 
                />
                <ThemedText style={[styles.categoryText, { color: colors.tint }]}>
                  {getCategoryDisplayName(profile.category)}
                </ThemedText>
              </View>

              <ThemedText style={[styles.bio, { color: colors.text }]}>
                {profile.bio}
              </ThemedText>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: colors.tint }]}
              onPress={handleCreatePost}
            >
              <IconSymbol name="plus" size={16} color="white" />
              <ThemedText style={[styles.actionButtonText, { color: 'white' }]}>
                Create Post
              </ThemedText>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionButton, { borderColor: colors.border, borderWidth: 1 }]}>
              <ThemedText style={styles.actionButtonText}>Edit Profile</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Tabs */}
        <View style={[styles.tabsContainer, { borderTopColor: colors.border }]}>
          {renderTabButton('posts', 'grid')}
          {renderTabButton('reels', 'play.rectangle')}
          {renderTabButton('tagged', 'person.crop.square')}
        </View>

        {/* Content Grid */}
        {selectedTab === 'posts' && renderPostGrid()}
        
        {selectedTab === 'reels' && (
          <View style={styles.emptyState}>
            <IconSymbol name="play.rectangle" size={48} color={colors.icon} />
            <ThemedText style={{ color: colors.icon, marginTop: 10 }}>No reels yet</ThemedText>
          </View>
        )}
        
        {selectedTab === 'tagged' && (
          <View style={styles.emptyState}>
            <IconSymbol name="person.crop.square" size={48} color={colors.icon} />
            <ThemedText style={{ color: colors.icon, marginTop: 10 }}>No tagged posts</ThemedText>
          </View>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  profileSection: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statCount: {
    fontSize: 18,
    fontWeight: '600',
  },
  statLabel: {
    fontSize: 14,
    marginTop: 2,
  },
  profileInfo: {
    marginBottom: 16,
  },
  displayName: {
    fontSize: 16,
    marginBottom: 4,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    fontWeight: '100',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '500',
  },
  bio: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    paddingHorizontal: 2,
  },
  postItem: {
    width: postSize,
    height: postSize,
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    marginTop: 10,
    marginBottom: 5,
  },
  errorMessage: {
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomSpacing: {
    height: 50,
  },
});