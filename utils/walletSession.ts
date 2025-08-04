import AsyncStorage from '@react-native-async-storage/async-storage';

const WALLET_PUBLIC_KEY = 'wallet_public_key';

export const WalletSession = {
  async savePublicKey(publicKey: string) {
    try {
      await AsyncStorage.setItem(WALLET_PUBLIC_KEY, publicKey);
    } catch (e) {
      console.error('Failed to save public key:', e);
    }
  },
  async getPublicKey(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(WALLET_PUBLIC_KEY);
    } catch (e) {
      console.error('Failed to get public key:', e);
      return null;
    }
  },
  async clear() {
    try {
      await AsyncStorage.removeItem(WALLET_PUBLIC_KEY);
    } catch (e) {
      console.error('Failed to clear public key:', e);
    }
  },
}; 