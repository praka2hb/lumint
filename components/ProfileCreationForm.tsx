import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { CreateProfileData, apiClient } from '@/utils/api';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { IconSymbol } from './ui/IconSymbol';

const { width: screenWidth } = Dimensions.get('window');

interface ProfileCreationFormProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProfileData) => Promise<boolean>;
  isLoading?: boolean;
}

const CATEGORIES = [
  { id: 'creator', label: 'Creator', icon: 'paintbrush', description: 'Content creators & influencers' },
  { id: 'collector', label: 'Collector', icon: 'square.grid.3x3', description: 'NFT & digital collectors' },
  { id: 'artist', label: 'Artist', icon: 'paintpalette', description: 'Digital & traditional artists' },
  { id: 'developer', label: 'Developer', icon: 'laptopcomputer', description: 'Web3 & app developers' },
  { id: 'other', label: 'Other', icon: 'ellipsis', description: 'Everything else' },
];

export const ProfileCreationForm: React.FC<ProfileCreationFormProps> = ({
  visible,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  
  const [formData, setFormData] = useState<CreateProfileData>({
    username: '',
    category: '',
    bio: '',
    profilePicture: undefined,
  });
  
  const [errors, setErrors] = useState<Partial<CreateProfileData>>({});
  const [imageLoading, setImageLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);

  const pickImage = async () => {
    try {
      setImageLoading(true);
      
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions to upload a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        // Remove base64: true since we'll use the URI directly
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        // Store the image URI for upload
        setSelectedImageUri(asset.uri);
        // Just mark that we have an image selected
        setFormData(prev => ({ ...prev, profilePicture: 'selected' }));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    } finally {
      setImageLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateProfileData> = {};

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }

    if (!formData.bio.trim()) {
      newErrors.bio = 'Bio is required';
    } else if (formData.bio.length < 10) {
      newErrors.bio = 'Bio must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    
    try {
      let profilePictureUrl = undefined;

      // Step 1: Upload profile picture if one was selected
      if (selectedImageUri) {
        console.log('Uploading profile picture...');
        const uploadResult = await apiClient.uploadMedia(selectedImageUri, 'profile');
        
        if (uploadResult.error) {
          Alert.alert('Upload Failed', `Failed to upload profile picture: ${uploadResult.error}`);
          return;
        }
        
        if (uploadResult.data?.secure_url) {
          profilePictureUrl = uploadResult.data.secure_url;
          console.log('Profile picture uploaded successfully:', profilePictureUrl);
        }
      }

      // Step 2: Create profile with the secure URL
      const profileData: CreateProfileData = {
        ...formData,
        profilePicture: profilePictureUrl,
      };

      console.log('Creating profile with data:', profileData);
      const success = await onSubmit(profileData);
      
      if (success) {
        // Reset form
        setFormData({
          username: '',
          category: '',
          bio: '',
          profilePicture: undefined,
        });
        setSelectedImageUri(null);
        setErrors({});
        onClose();
      }
    } catch (error) {
      console.error('Profile creation error:', error);
      Alert.alert('Error', 'Failed to create profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    Alert.alert(
      'Discard Changes?',
      'Are you sure you want to close without saving your profile?',
      [
        { text: 'Continue Editing', style: 'cancel' },
        { 
          text: 'Discard', 
          style: 'destructive',
          onPress: onClose 
        },
      ]
    );
  };

  const isFormLoading = isLoading || submitting;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <ThemedView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleClose} style={styles.headerButton}>
            <IconSymbol name="xmark" size={24} color={colors.text} />
          </TouchableOpacity>
          
          <ThemedText type="title" style={styles.headerTitle}>
            Create Profile
          </ThemedText>
          
          <TouchableOpacity 
            onPress={handleSubmit} 
            style={[
              styles.saveButton, 
              { 
                backgroundColor: colors.tint,
                opacity: isFormLoading ? 0.6 : 1 
              }
            ]}
            disabled={isFormLoading}
          >
            {isFormLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <ThemedText style={[styles.saveButtonText, { color: 'white' }]}>
                Save
              </ThemedText>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Picture Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Profile Picture
            </ThemedText>
            
            <View style={styles.imageSection}>
              <TouchableOpacity
                style={[
                  styles.imageContainer,
                  { 
                    backgroundColor: colors.cardBackground,
                    borderColor: colors.border 
                  }
                ]}
                onPress={pickImage}
                disabled={imageLoading}
              >
                {imageLoading ? (
                  <ActivityIndicator size="large" color={colors.tint} />
                ) : selectedImageUri ? (
                  <View style={styles.imagePreview}>
                    <View style={[styles.profileImage, { backgroundColor: colors.tint }]}>
                      <IconSymbol name="person.fill" size={40} color="white" />
                    </View>
                    <View style={[styles.editOverlay, { backgroundColor: colors.tint }]}>
                      <IconSymbol name="pencil" size={16} color="white" />
                    </View>
                  </View>
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <IconSymbol name="camera.fill" size={32} color={colors.icon} />
                    <ThemedText style={[styles.imagePlaceholderText, { color: colors.icon }]}>
                      Tap to add photo
                    </ThemedText>
                  </View>
                )}
              </TouchableOpacity>
              
              <ThemedText style={[styles.imageHint, { color: colors.icon }]}>
                Square photos work best • Max 5MB
              </ThemedText>
            </View>
          </View>

          {/* Username Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Username *
            </ThemedText>
            
            <View style={[
              styles.inputContainer,
              { 
                backgroundColor: colors.cardBackground,
                borderColor: errors.username ? '#FF6B6B' : colors.border 
              }
            ]}>
              <ThemedText style={[styles.usernamePrefix, { color: colors.icon }]}>@</ThemedText>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={formData.username}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, username: text.toLowerCase() }));
                  if (errors.username) setErrors(prev => ({ ...prev, username: undefined }));
                }}
                placeholder="your_username"
                placeholderTextColor={colors.icon}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={30}
              />
            </View>
            
            {errors.username && (
              <ThemedText style={styles.errorText}>{errors.username}</ThemedText>
            )}
            
            <ThemedText style={[styles.hint, { color: colors.icon }]}>
              3-30 characters • Letters, numbers, and underscores only
            </ThemedText>
          </View>

          {/* Category Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Category *
            </ThemedText>
            
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryItem,
                    {
                      backgroundColor: formData.category === category.id 
                        ? colors.tint 
                        : colors.cardBackground,
                      borderColor: formData.category === category.id 
                        ? colors.tint 
                        : colors.border,
                    }
                  ]}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, category: category.id }));
                    if (errors.category) setErrors(prev => ({ ...prev, category: undefined }));
                  }}
                >
                  <IconSymbol 
                    name={category.icon as any} 
                    size={24} 
                    color={formData.category === category.id ? 'white' : colors.tint} 
                  />
                  <ThemedText 
                    style={[
                      styles.categoryText,
                      { 
                        color: formData.category === category.id ? 'white' : colors.text,
                        fontSize: 14,
                        fontWeight: '600'
                      }
                    ]}
                  >
                    {category.label}
                  </ThemedText>
                  <ThemedText 
                    style={[
                      styles.categoryDescription,
                      { 
                        color: formData.category === category.id ? 'rgba(255,255,255,0.8)' : colors.icon,
                        fontSize: 11
                      }
                    ]}
                  >
                    {category.description}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
            
            {errors.category && (
              <ThemedText style={styles.errorText}>{errors.category}</ThemedText>
            )}
          </View>

          {/* Bio Section */}
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Bio *
            </ThemedText>
            
            <View style={[
              styles.bioContainer,
              { 
                backgroundColor: colors.cardBackground,
                borderColor: errors.bio ? '#FF6B6B' : colors.border 
              }
            ]}>
              <TextInput
                style={[styles.bioInput, { color: colors.text }]}
                value={formData.bio}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, bio: text }));
                  if (errors.bio) setErrors(prev => ({ ...prev, bio: undefined }));
                }}
                placeholder="Tell people about yourself and what you create..."
                placeholderTextColor={colors.icon}
                multiline
                numberOfLines={4}
                maxLength={500}
                textAlignVertical="top"
              />
              
              <View style={styles.bioFooter}>
                <ThemedText style={[styles.characterCount, { color: colors.icon }]}>
                  {formData.bio.length}/500
                </ThemedText>
              </View>
            </View>
            
            {errors.bio && (
              <ThemedText style={styles.errorText}>{errors.bio}</ThemedText>
            )}
          </View>

          <View style={styles.bottomSpacing} />
        </ScrollView>
      </ThemedView>
    </Modal>
  );
};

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
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  imageSection: {
    alignItems: 'center',
  },
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  imagePreview: {
    position: 'relative',
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    alignItems: 'center',
  },
  imagePlaceholderText: {
    marginTop: 8,
    fontSize: 14,
  },
  imageHint: {
    fontSize: 12,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
  },
  usernamePrefix: {
    fontSize: 18,
    fontWeight: '500',
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  categoryGrid: {
    gap: 16,
  },
  categoryItem: {
    width: '100%',
    minHeight: 80,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 6,
  },
  categoryText: {
    fontWeight: '600',
    textAlign: 'center',
  },
  categoryDescription: {
    textAlign: 'center',
    lineHeight: 14,
  },
  bioContainer: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 120,
  },
  bioInput: {
    fontSize: 16,
    lineHeight: 22,
    padding: 16,
    flex: 1,
    minHeight: 80,
  },
  bioFooter: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    alignItems: 'flex-end',
  },
  characterCount: {
    fontSize: 12,
  },
  hint: {
    fontSize: 12,
    marginTop: 8,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 12,
    marginTop: 8,
  },
  bottomSpacing: {
    height: 50,
  },
}); 