import { apiClient, CreateProfileData, UserProfile } from '@/utils/api';
import { WalletSession } from '@/utils/walletSession';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface ProfileContextType {
  profile: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  checkProfile: (publicKey: string) => Promise<boolean>;
  createProfile: (publicKey: string, profileData: CreateProfileData) => Promise<boolean>;
  clearProfile: () => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};

interface ProfileProviderProps {
  children: ReactNode;
}

export const ProfileProvider: React.FC<ProfileProviderProps> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debug profile state changes
  useEffect(() => {
    console.log('Profile state changed:', profile);
    if (profile) {
      console.log('Profile username:', profile.username);
      console.log('Profile category:', profile.category);
      console.log('Profile bio:', profile.bio);
      console.log('Profile picture:', profile.profilePicture);
    }
  }, [profile]);

  // Check if profile exists for a given public key
  const checkProfile = async (publicKey: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Checking profile for public key:', publicKey);
      const result = await apiClient.getProfileByPublicKey(publicKey);
      
      console.log('API result:', result);
      
      if (result.error) {
        if (result.error.includes('404') || result.error.includes('not found')) {
          // Profile doesn't exist
          console.log('Profile not found for public key:', publicKey);
          setProfile(null);
          return false;
        } else {
          // Other error occurred
          console.error('Error checking profile:', result.error);
          setError(result.error);
          return false;
        }
      }
      
      if (result.data) {
        console.log('Profile found:', result.data);
        console.log('Setting profile state with:', result.data);
        setProfile(result.data);
        console.log('Profile state should now be set');
        return true;
      }
      
      console.log('No profile data in result');
      return false;
    } catch (err) {
      console.error('Exception checking profile:', err);
      setError('Failed to check profile');
      return false;
    } finally {
      setIsLoading(false);
      console.log('Finished checking profile, isLoading set to false');
    }
  };

  // Create a new profile
  const createProfile = async (publicKey: string, profileData: CreateProfileData): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Creating profile for public key:', publicKey);
      console.log('Profile data:', profileData);
      
      const result = await apiClient.createProfile(publicKey, profileData);
      
      if (result.error) {
        console.error('Error creating profile:', result.error);
        setError(result.error);
        return false;
      }
      
      if (result.data) {
        console.log('Profile created successfully:', result.data);
        setProfile(result.data);
        return true;
      }
      
      return false;
    } catch (err) {
      console.error('Exception creating profile:', err);
      setError('Failed to create profile');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Clear profile data
  const clearProfile = () => {
    setProfile(null);
    setError(null);
  };

  // Load profile on app start if wallet is connected
  useEffect(() => {
    const loadProfile = async () => {
      const storedPublicKey = await WalletSession.getPublicKey();
      if (storedPublicKey) {
        console.log('Loading profile for stored public key:', storedPublicKey);
        await checkProfile(storedPublicKey);
      }
    };

    loadProfile();
  }, []);

  const value: ProfileContextType = {
    profile,
    isLoading,
    error,
    checkProfile,
    createProfile,
    clearProfile,
  };

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
}; 