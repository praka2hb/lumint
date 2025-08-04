import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Logo from '@/components/Logo';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';

export default function FeedScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const FeedCard = ({ creator, content, likes, comments }: any) => (
    <ThemedView style={[styles.feedCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={styles.creatorInfo}>
          <View style={[styles.avatar, { backgroundColor: colors.icon }]} />
          <View>
            <ThemedText type="defaultSemiBold">{creator}</ThemedText>
            <ThemedText style={[styles.timestamp, { color: colors.icon }]}>2h ago</ThemedText>
          </View>
        </View>
        <TouchableOpacity>
          <IconSymbol name="ellipsis" size={20} color={colors.icon} />
        </TouchableOpacity>
      </View>
      
      <ThemedText style={styles.content}>{content}</ThemedText>
      
      <View style={[styles.mediaPlaceholder, { backgroundColor: colors.border }]}>
        <IconSymbol name="photo" size={40} color={colors.icon} />
      </View>
      
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.actionButton}>
          <IconSymbol name="heart" size={20} color={colors.icon} />
          <ThemedText style={[styles.actionText, { color: colors.icon }]}>{likes}</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <IconSymbol name="message" size={20} color={colors.icon} />
          <ThemedText style={[styles.actionText, { color: colors.icon }]}>{comments}</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <IconSymbol name="square.and.arrow.up" size={20} color={colors.icon} />
        </TouchableOpacity>
      </View>
    </ThemedView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Logo width={32} height={32} color={colors.tint} />
        <TouchableOpacity>
          <IconSymbol name="plus.circle" size={28} color={colors.tint} />
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <FeedCard 
          creator="@alexcreator" 
          content="Just finished my latest digital art piece! What do you think about this new style I'm experimenting with?"
          likes="1.2k"
          comments="89"
        />
        <FeedCard 
          creator="@musicmaker" 
          content="Behind the scenes of my new track. The creative process has been incredible!"
          likes="856"
          comments="124"
        />
        <FeedCard 
          creator="@designguru" 
          content="Quick tip: Always consider the user's journey when designing interfaces. Small details make big differences!"
          likes="2.1k"
          comments="203"
        />
        <FeedCard 
          creator="@techvlogger" 
          content="Just unboxed the latest camera gear. Can't wait to test it out for my upcoming travel series!"
          likes="945"
          comments="67"
        />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  feedCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  creatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  timestamp: {
    fontSize: 12,
  },
  content: {
    marginBottom: 12,
    lineHeight: 20,
  },
  mediaPlaceholder: {
    height: 200,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 14,
  },
});
