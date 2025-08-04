import { PublicKey } from '@solana/web3.js';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Logo from '@/components/Logo';
import { ThemedText } from '@/components/ThemedText';
import { WalletConnectButton, useWalletConnection } from '@/components/WalletConnect';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useEffect } from 'react';

export default function LandingScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { connectedWallet, isConnected } = useWalletConnection();

  // Auto-navigate to tabs if wallet is connected
  useEffect(() => {
    if (isConnected && connectedWallet) {
      router.push('/(tabs)');
    }
  }, [isConnected, connectedWallet]);

  const handleConnectionSuccess = (publicKey: PublicKey) => {
    console.log('Wallet connected:', publicKey.toBase58());
    router.push('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <Logo width={100} height={100} color={colors.tint} />
          <ThemedText type="brand" style={styles.brandText}>
            Lumint
          </ThemedText>
          <ThemedText style={[styles.tagline, { color: colors.icon }]}>
            Create, Connect & Earn on Solana
          </ThemedText>
        </View>

        {/* Wallet Connect Section */}
        <View style={styles.walletSection}>
          <WalletConnectButton
            onConnectionSuccess={handleConnectionSuccess}
            buttonStyle={styles.connectButton}
            textStyle={styles.connectButtonText}
            connectText="Connect Wallet & Start"
            connectingText="Connecting..."
          />
          
          {connectedWallet && (
            <ThemedText style={[styles.walletInfo, { color: colors.icon }]}>
              Connected: {connectedWallet.toBase58().slice(0, 6)}...{connectedWallet.toBase58().slice(-6)}
            </ThemedText>
          )}
        </View>

        {/* Simple Feature Highlight */}
        <View style={styles.featureSection}>
          <ThemedText style={[styles.featureText, { color: colors.icon }]}>
            🎬 Create Content • 💰 Earn SOL • 🚀 Build Audience
          </ThemedText>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  brandText: {
    marginTop: 16,
    marginBottom: 8,
    fontSize: 36,
    fontWeight: '800',
  },
  tagline: {
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '500',
    opacity: 0.8,
  },
  walletSection: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    marginBottom: 32,
  },
  connectButton: {
    width: '100%',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 16,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  connectButtonText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  walletInfo: {
    marginTop: 12,
    fontSize: 14,
    opacity: 0.7,
  },
  featureSection: {
    alignItems: 'center',
  },
  featureText: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.6,
    fontWeight: '500',
  },
}); 