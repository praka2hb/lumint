import { Colors } from '@/constants/Colors';
import { useProfile } from '@/contexts/ProfileContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { CreateProfileData } from '@/utils/api';
import { WalletSession } from '@/utils/walletSession';
import { PublicKey } from '@solana/web3.js';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet } from 'react-native';
import { ProfileCreationForm } from './ProfileCreationForm';
import { ThemedText } from './ThemedText';

// Enhanced wallet installation guide with multiple options
const showEnhancedWalletGuide = () => {
  Alert.alert(
    '📱 Get a Solana Wallet',
    'Choose a wallet to get started with Lumint:',
    [
      {
        text: 'Cancel',
        style: 'cancel'
      },
      {
        text: '👻 Phantom (Recommended)',
        onPress: () => openPhantomDownload()
      },
      {
        text: '☀️ Solflare',
        onPress: () => openSolflareDownload()
      },
      {
        text: '📚 Learn More',
        onPress: () => showWalletSetupInstructions()
      }
    ]
  );
};

// Function to open Phantom download
const openPhantomDownload = () => {
  const downloadUrl = Platform.OS === 'ios' 
    ? 'https://apps.apple.com/app/phantom-solana-wallet/id1598432977'
    : 'https://play.google.com/store/apps/details?id=app.phantom';

  Linking.openURL(downloadUrl).catch(err => {
    console.error('Failed to open Phantom download link:', err);
    Alert.alert(
      'Download Phantom',
      `Visit the app store and search for "Phantom" or go to:\n\n${downloadUrl}`,
      [{ text: 'OK' }]
    );
  });
};

// Function to open Solflare download
const openSolflareDownload = () => {
  const downloadUrl = Platform.OS === 'ios' 
    ? 'https://apps.apple.com/app/solflare/id1580902717'
    : 'https://play.google.com/store/apps/details?id=com.solflare.mobile';

  Linking.openURL(downloadUrl).catch(err => {
    console.error('Failed to open Solflare download link:', err);
    Alert.alert(
      'Download Solflare',
      `Visit the app store and search for "Solflare" or go to:\n\n${downloadUrl}`,
      [{ text: 'OK' }]
    );
  });
};

// Function to show detailed setup instructions
const showWalletSetupInstructions = () => {
  Alert.alert(
    '🔧 Wallet Setup Guide',
    '1. Download a Solana wallet app (Phantom or Solflare)\n\n2. Create a new wallet or import an existing one\n\n3. Fund your wallet with SOL for transactions\n\n4. Return to Lumint and tap "Connect Wallet"\n\n5. Approve the connection in your wallet app',
    [
      {
        text: 'Back to Wallets',
        onPress: () => showEnhancedWalletGuide()
      },
      {
        text: 'Got It!',
        style: 'default'
      }
    ]
  );
};

// Function to show wallet installation guide
const showWalletInstallationGuide = () => {
  const downloadUrl = Platform.OS === 'ios' 
    ? 'https://apps.apple.com/app/phantom-solana-wallet/id1598432977'
    : 'https://play.google.com/store/apps/details?id=app.phantom';

  Alert.alert(
    '🚀 Install a Solana Wallet',
    'To connect your wallet and start creating, you need to install a Solana wallet app first.\n\nWe recommend Phantom - it\'s secure, easy to use, and supports all Solana features.',
    [
      {
        text: 'More Options',
        onPress: () => showEnhancedWalletGuide()
      },
      {
        text: '📱 Download Phantom',
        onPress: () => {
          Linking.openURL(downloadUrl).catch(err => {
            console.error('Failed to open download link:', err);
            Alert.alert('Download Phantom', `Please visit: ${downloadUrl}`, [{ text: 'OK' }]);
          });
        }
      }
    ]
  );
};

// Function to check if error is related to no wallet installed
const isNoWalletError = (error: any): boolean => {
  const errorMessage = error?.message?.toLowerCase() || '';
  return (
    errorMessage.includes('no installed wallet') ||
    errorMessage.includes('wallet that supports') ||
    errorMessage.includes('no wallet found') ||
    errorMessage.includes('wallet protocol') ||
    error?.name === 'SolanaMobileWalletAdapterError'
  );
};

// Simplified wallet connection for development builds
export const connectWallet = async (): Promise<PublicKey | undefined> => {
  try {
    const { transact } = require('@solana-mobile/mobile-wallet-adapter-protocol-web3js');
    
    if (!transact) {
      throw new Error('Mobile Wallet Adapter not available. Please use a development build.');
    }
    
    console.log('Attempting to connect wallet...');
    
    // 'transact' establishes a session with the wallet
    const result = await transact(async (wallet: any) => {
      // Authorize the app to connect to the wallet
      const authResult = await wallet.authorize({
        chain: 'solana:mainnet',
        identity: {
          name: 'Lumint',
          uri: 'https://www.lumint.fun/'
        }
      });
      return authResult;
    });

    const account = result.accounts[0];
    console.log('Received account:', account);
    
    // Convert address to PublicKey
    let userPublicKey: PublicKey;
    
    try {
      // Try direct conversion first (base58)
      userPublicKey = new PublicKey(account.address);
      console.log('Wallet connected successfully:', userPublicKey.toBase58());
    } catch (directError: any) {
      // Try base64 conversion
      try {
        const buffer = Buffer.from(account.address, 'base64');
        userPublicKey = new PublicKey(buffer);
        console.log('Wallet connected with base64 conversion:', userPublicKey.toBase58());
      } catch (base64Error: any) {
        console.error('Failed to convert wallet address:', { directError, base64Error });
        throw new Error('Unable to parse wallet address');
      }
    }
    
    return userPublicKey;

  } catch (error: any) {
    console.error('Wallet connection failed:', error);
    
    if (isNoWalletError(error)) {
      showWalletInstallationGuide();
      return undefined;
    }
    
    // Re-throw the error to be handled by the calling function
    throw error;
  }
};

// Hook for managing wallet connection state
export const useWalletConnection = () => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectedWallet, setConnectedWallet] = useState<PublicKey | null>(null);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const { checkProfile, createProfile } = useProfile();

  const connect = useCallback(async (): Promise<boolean> => {
    if (isConnecting) {
      console.log('Connection already in progress...');
      return false;
    }
    
    setIsConnecting(true);
    
    try {
      const walletPublicKey = await connectWallet();
      
      if (walletPublicKey) {
        setConnectedWallet(walletPublicKey);
        await WalletSession.savePublicKey(walletPublicKey.toBase58());
        console.log('Wallet connection successful and saved');
        
        // Check if profile exists for this wallet
        const profileExists = await checkProfile(walletPublicKey.toBase58());
        
        if (!profileExists) {
          // Show profile creation form if profile doesn't exist
          setShowProfileForm(true);
        }
        
        return true;
      } else {
        console.log('Wallet connection returned undefined');
        return false;
      }
    } catch (error: any) {
      console.error('Wallet connection error:', error);
      
      let errorMessage = 'Failed to connect wallet. Please try again.';
      
      if (error.message?.includes('User rejected') || error.message?.includes('cancelled')) {
        errorMessage = 'Connection was cancelled by user.';
      } else if (error.message?.includes('not available')) {
        errorMessage = 'Mobile Wallet Adapter not available. Please use a development build with expo run:android or expo run:ios.';
      }
      
      Alert.alert('Connection Failed', errorMessage, [{ text: 'OK' }]);
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, [isConnecting, checkProfile]);

  const disconnect = useCallback(async () => {
    setConnectedWallet(null);
    setShowProfileForm(false);
    await WalletSession.clear();
    console.log('Wallet disconnected');
  }, []);

  const handleProfileCreation = useCallback(async (profileData: CreateProfileData): Promise<boolean> => {
    if (!connectedWallet) {
      Alert.alert('Error', 'No wallet connected');
      return false;
    }

    try {
      const success = await createProfile(connectedWallet.toBase58(), profileData);
      
      if (success) {
        setShowProfileForm(false);
        Alert.alert(
          '🎉 Profile Created!',
          'Welcome to Lumint! Your profile has been created successfully.',
          [{ text: 'Get Started' }]
        );
        return true;
      } else {
        Alert.alert('Error', 'Failed to create profile. Please try again.');
        return false;
      }
    } catch (error) {
      console.error('Profile creation error:', error);
      Alert.alert('Error', 'Failed to create profile. Please try again.');
      return false;
    }
  }, [connectedWallet, createProfile]);

  return {
    isConnecting,
    connectedWallet,
    connect,
    disconnect,
    isConnected: !!connectedWallet,
    isMockMode: false,
    showProfileForm,
    setShowProfileForm,
    handleProfileCreation,
  };
};

// Reusable Wallet Connect Button Component
interface WalletConnectButtonProps {
  onConnectionSuccess?: (publicKey: PublicKey) => void;
  buttonStyle?: any;
  textStyle?: any;
  connectText?: string;
  connectingText?: string;
}

export const WalletConnectButton: React.FC<WalletConnectButtonProps> = ({
  onConnectionSuccess,
  buttonStyle,
  textStyle,
  connectText = 'Connect Wallet',
  connectingText = 'Connecting...'
}) => {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { 
    isConnecting, 
    connect, 
    connectedWallet,
    showProfileForm, 
    setShowProfileForm, 
    handleProfileCreation 
  } = useWalletConnection();

  const handleConnect = async () => {
    const success = await connect();
    if (success && onConnectionSuccess && connectedWallet) {
      // Use the already connected wallet from state, don't call connectWallet() again
      onConnectionSuccess(connectedWallet);
    }
  };

  return (
    <>
      <Pressable
        style={({ pressed }) => [
          styles.defaultButton,
          {
            backgroundColor: isConnecting ? colors.icon : colors.tint,
            borderColor: colors.border,
            opacity: pressed || isConnecting ? 0.9 : 1,
            transform: pressed ? [{ scale: 0.97 }] : [{ scale: 1 }],
          },
          buttonStyle
        ]}
        onPress={handleConnect}
        disabled={isConnecting}
      >
        <ThemedText style={[
          styles.defaultButtonText,
          { color: colorScheme === 'dark' ? colors.background : '#ffffff' },
          textStyle
        ]}>
          {isConnecting ? connectingText : connectText}
        </ThemedText>
      </Pressable>

      {/* Profile Creation Form Modal */}
      <ProfileCreationForm
        visible={showProfileForm}
        onClose={() => setShowProfileForm(false)}
        onSubmit={handleProfileCreation}
      />
    </>
  );
};

// Export utility functions for use in other components
export const WalletGuideUtils = {
  showEnhancedWalletGuide,
  showWalletSetupInstructions,
  openPhantomDownload,
  openSolflareDownload
};

// Simple Wallet Setup Info Component for onboarding screens
interface WalletSetupInfoProps {
  style?: any;
}

export const WalletSetupInfo: React.FC<WalletSetupInfoProps> = ({ style }) => {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <Pressable
      style={[
        {
          padding: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.cardBackground,
        },
        style
      ]}
      onPress={showEnhancedWalletGuide}
    >
      <ThemedText style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
        📱 Need a Wallet?
      </ThemedText>
      <ThemedText style={{ color: colors.icon, lineHeight: 20 }}>
        Tap here to get started with Phantom or Solflare wallet. 
        It's free and takes just a few minutes to set up.
      </ThemedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  defaultButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  defaultButtonText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
