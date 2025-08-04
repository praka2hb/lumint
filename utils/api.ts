import { getApiBaseUrl } from './config';

const API_BASE_URL = getApiBaseUrl();

export interface UserProfile {
  id: string;
  publicKey: string;
  username: string;
  category: string;
  bio: string;
  profilePicture?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProfileData {
  username: string;
  category: string;
  bio: string;
  profilePicture?: string;
}

export interface MediaUploadResponse {
  secure_url: string;
  public_id: string;
  asset_id: string;
  folder: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  created_at: string;
}

export interface StreamData {
  id: string;
  title: string;
  creatorPublicKey: string;
  creatorUsername: string;
  isActive: boolean;
  viewerCount: number;
  roomId: string;
  createdAt: string;
}

// Backend stream response interface (what we actually get from the API)
export interface BackendStreamResponse {
  _id: string;
  streamId: string;
  creatorPublicKey: string;
  title: string;
  status: 'live' | 'ended';
  viewerCount: number;
  totalTips: number;
  roomId: string;
  createdAt: string;
  updatedAt: string;
  creatorUsername?: string; // Optional field that backend might provide
}

export interface VideoSDKTokens {
  roomId: string;
  creatorToken: string;
  viewerToken: string;
}

export interface CreateStreamResponse {
  stream: StreamData;
  videoSdk: VideoSDKTokens;
}

export interface JoinStreamResponse {
  stream: StreamData;
  viewerToken: string;
}

// Backend response interfaces (what we actually receive)
export interface BackendCreateStreamResponse {
  stream: BackendStreamResponse;
  videoSdk: VideoSDKTokens;
}

export interface BackendJoinStreamResponse {
  stream: BackendStreamResponse;
  viewerToken: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Helper function to map backend stream response to frontend StreamData format
  private mapBackendStreamToFrontend(backendStream: BackendStreamResponse): StreamData {
    return {
      id: backendStream.streamId, // Map streamId to id
      title: backendStream.title,
      creatorPublicKey: backendStream.creatorPublicKey,
      creatorUsername: backendStream.creatorUsername || '', // Use backend username or empty string
      isActive: backendStream.status === 'live', // Map status to isActive boolean
      viewerCount: backendStream.viewerCount,
      roomId: backendStream.roomId,
      createdAt: backendStream.createdAt,
    };
  }

  // Helper function to enhance stream data with creator username if not provided
  private async enhanceStreamWithUsername(streamData: StreamData): Promise<StreamData> {
    if (streamData.creatorUsername) {
      return streamData; // Username already provided
    }

    try {
      const profileResponse = await this.getProfileByPublicKey(streamData.creatorPublicKey);
      if (profileResponse.data) {
        return {
          ...streamData,
          creatorUsername: profileResponse.data.username,
        };
      }
    } catch (error) {
      console.warn('Failed to fetch creator username:', error);
    }

    // Fallback to truncated public key if username fetch fails
    return {
      ...streamData,
      creatorUsername: streamData.creatorPublicKey.slice(0, 8) + '...',
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ data?: T; error?: string }> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          error: errorData.message || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const responseData = await response.json();
      
      // Handle nested response structure from backend
      // Backend returns: { data: actualData, message: string, success: boolean }
      if (responseData.success && responseData.data) {
        return { data: responseData.data };
      } else if (responseData.data) {
        // If no success field but has data, return data directly
        return { data: responseData.data };
      } else {
        // If response doesn't have nested structure, return as is
        return { data: responseData };
      }
    } catch (error) {
      console.error('API request failed:', error);
      return {
        error: error instanceof Error ? error.message : 'Network request failed',
      };
    }
  }

  // Upload media (file upload with FormData)
  async uploadMedia(imageUri: string, type: string = 'profile'): Promise<{ data?: MediaUploadResponse; error?: string }> {
    try {
      console.log('Uploading with field name: media');
      
      // Create FormData for file upload
      const formData = new FormData();
      
      // For React Native, we need to create a file object
      const fileExtension = imageUri.includes('.jpg') || imageUri.includes('.jpeg') ? 'jpg' : 'png';
      const fileName = `profile-image.${fileExtension}`;
      
      // Use 'media' field name as confirmed by backend
      formData.append('media', {
        uri: imageUri,
        type: `image/${fileExtension}`,
        name: fileName,
      } as any);
      
      formData.append('type', type);

      console.log('Image URI:', imageUri);
      console.log('Type:', type);
      console.log('File name:', fileName);

      const url = `${this.baseUrl}/media/upload`;
      const uploadResponse = await fetch(url, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type header - let React Native set it with boundary
      });

      console.log('Upload response status:', uploadResponse.status);

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        console.error('Upload response error:', errorText);
        try {
          const errorData = JSON.parse(errorText);
          return {
            error: errorData.message || `HTTP ${uploadResponse.status}: ${uploadResponse.statusText}`,
          };
        } catch {
          return {
            error: `HTTP ${uploadResponse.status}: ${uploadResponse.statusText}`,
          };
        }
      }

      const result = await uploadResponse.json();
      console.log('Upload success:', result);
      
      // Handle nested response structure from backend
      if (result.success && result.data) {
        return { data: result.data };
      } else if (result.data) {
        return { data: result.data };
      } else {
        return { data: result };
      }
    } catch (error) {
      console.error('Media upload failed:', error);
      return {
        error: error instanceof Error ? error.message : 'Media upload failed',
      };
    }
  }

  // Get user profile by public key
  async getProfileByPublicKey(publicKey: string): Promise<{ data?: UserProfile; error?: string }> {
    return this.request<UserProfile>(`/profile/publickey/${publicKey}`);
  }

  // Create new user profile (updated endpoint)
  async createProfile(
    publicKey: string,
    profileData: CreateProfileData
  ): Promise<{ data?: UserProfile; error?: string }> {
    return this.request<UserProfile>('/profile/create', {
      method: 'POST',
      body: JSON.stringify({
        username: profileData.username,
        profilePicture: profileData.profilePicture,
        bio: profileData.bio,
        category: profileData.category,
        publicKey,
      }),
    });
  }

  // Update user profile
  async updateProfile(
    publicKey: string,
    profileData: Partial<CreateProfileData>
  ): Promise<{ data?: UserProfile; error?: string }> {
    return this.request<UserProfile>(`/profile/publickey/${publicKey}`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // STREAMING API METHODS

  // Start a new live stream
  async startStream(
    creatorPublicKey: string,
    title: string
  ): Promise<{ data?: CreateStreamResponse; error?: string }> {
    const backendResponse = await this.request<BackendCreateStreamResponse>('/streams/start', {
      method: 'POST',
      body: JSON.stringify({
        creatorPublicKey,
        title,
      }),
    });

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    // Map backend response to frontend format and enhance with username
    const mappedStream = this.mapBackendStreamToFrontend(backendResponse.data.stream);
    const enhancedStream = await this.enhanceStreamWithUsername(mappedStream);
    
    const mappedResponse: CreateStreamResponse = {
      stream: enhancedStream,
      videoSdk: backendResponse.data.videoSdk,
    };

    return { data: mappedResponse };
  }

  // End an active stream
  async endStream(
    streamId: string,
    creatorPublicKey: string
  ): Promise<{ data?: { success: boolean }; error?: string }> {
    return this.request<{ success: boolean }>(`/streams/${streamId}/end`, {
      method: 'POST',
      body: JSON.stringify({
        creatorPublicKey,
      }),
    });
  }

  // Join a stream as a viewer
  async joinStream(
    streamId: string,
    userPublicKey: string
  ): Promise<{ data?: JoinStreamResponse; error?: string }> {
    const backendResponse = await this.request<BackendJoinStreamResponse>(`/streams/${streamId}/join`, {
      method: 'POST',
      body: JSON.stringify({
        userPublicKey,
      }),
    });

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    // Map backend response to frontend format and enhance with username
    const mappedStream = this.mapBackendStreamToFrontend(backendResponse.data.stream);
    const enhancedStream = await this.enhanceStreamWithUsername(mappedStream);
    
    const mappedResponse: JoinStreamResponse = {
      stream: enhancedStream,
      viewerToken: backendResponse.data.viewerToken,
    };

    return { data: mappedResponse };
  }

  // Get all active streams
  async getActiveStreams(): Promise<{ data?: StreamData[]; error?: string }> {
    const backendResponse = await this.request<BackendStreamResponse[]>('/streams/active');

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    // Map all streams from backend format to frontend format and enhance with usernames
    const mappedStreams = backendResponse.data.map(stream => 
      this.mapBackendStreamToFrontend(stream)
    );

    // Enhance all streams with usernames in parallel
    const enhancedStreams = await Promise.all(
      mappedStreams.map(stream => this.enhanceStreamWithUsername(stream))
    );

    return { data: enhancedStreams };
  }

  // Get stream details by ID
  async getStreamById(streamId: string): Promise<{ data?: StreamData; error?: string }> {
    const backendResponse = await this.request<BackendStreamResponse>(`/streams/${streamId}`);

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    // Map backend response to frontend format and enhance with username
    const mappedStream = this.mapBackendStreamToFrontend(backendResponse.data);
    const enhancedStream = await this.enhanceStreamWithUsername(mappedStream);

    return { data: enhancedStream };
  }

  // Get streams by creator
  async getStreamsByCreator(
    creatorPublicKey: string
  ): Promise<{ data?: StreamData[]; error?: string }> {
    const backendResponse = await this.request<BackendStreamResponse[]>(`/streams/creator/${creatorPublicKey}`);

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    // Map all streams from backend format to frontend format and enhance with usernames
    const mappedStreams = backendResponse.data.map(stream => 
      this.mapBackendStreamToFrontend(stream)
    );

    // Enhance all streams with usernames in parallel
    const enhancedStreams = await Promise.all(
      mappedStreams.map(stream => this.enhanceStreamWithUsername(stream))
    );

    return { data: enhancedStreams };
  }

  // Update stream title or settings
  async updateStream(
    streamId: string,
    creatorPublicKey: string,
    updates: { title?: string }
  ): Promise<{ data?: StreamData; error?: string }> {
    const backendResponse = await this.request<BackendStreamResponse>(`/streams/${streamId}`, {
      method: 'PUT',
      body: JSON.stringify({
        creatorPublicKey,
        ...updates,
      }),
    });

    if (backendResponse.error) {
      return { error: backendResponse.error };
    }

    if (!backendResponse.data) {
      return { error: 'No data received from backend' };
    }

    return { data: this.mapBackendStreamToFrontend(backendResponse.data) };
  }

  // Leave a stream (for cleanup/analytics)
  async leaveStream(
    streamId: string,
    userPublicKey: string
  ): Promise<{ data?: { success: boolean }; error?: string }> {
    return this.request<{ success: boolean }>(`/streams/${streamId}/leave`, {
      method: 'POST',
      body: JSON.stringify({
        userPublicKey,
      }),
    });
  }

  // Get viewer count for a stream
  async getViewerCount(streamId: string): Promise<{ data?: { viewerCount: number }; error?: string }> {
    return this.request<{ viewerCount: number }>(`/streams/${streamId}/viewers`);
  }

  // Report stream issues
  async reportStream(
    streamId: string,
    reporterPublicKey: string,
    reason: string
  ): Promise<{ data?: { success: boolean }; error?: string }> {
    return this.request<{ success: boolean }>(`/streams/${streamId}/report`, {
      method: 'POST',
      body: JSON.stringify({
        reporterPublicKey,
        reason,
      }),
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL); 