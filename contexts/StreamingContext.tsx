import { useProfile } from '@/contexts/ProfileContext';
import { apiClient } from '@/utils/api';
import { streamSocketClient } from '@/utils/socketClient';
import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

// VideoSDK types (will be imported from SDK)
interface Meeting {
  join: () => void;
  leave: () => void;
  on: (event: string, callback: any) => void;
  off: (event: string, callback: any) => void;
  enableWebcam: () => void;
  disableWebcam: () => void;
  unmuteMic: () => void;
  muteMic: () => void;
  participants: Map<string, any>;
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

export interface VideoSDKTokens {
  roomId: string;
  creatorToken: string;
  viewerToken: string;
}

interface StreamingContextType {
  // Stream state
  currentStream: StreamData | null;
  activeStreams: StreamData[];
  isStreaming: boolean;
  isViewing: boolean;
  viewerCount: number;
  isLoading: boolean;
  error: string | null;

  // VideoSDK state
  meeting: Meeting | null;
  localParticipant: any;
  participants: any[];
  isWebcamOn: boolean;
  isMicOn: boolean;

  // Socket state
  isSocketConnected: boolean;

  // Stream actions
  startStream: (creatorPublicKey: string, title: string) => Promise<boolean>;
  endStream: (streamId: string, creatorPublicKey: string) => Promise<boolean>;
  joinStreamAsViewer: (streamId: string, userPublicKey: string) => Promise<boolean>;
  leaveStream: () => void;
  getActiveStreams: () => Promise<void>;

  // VideoSDK actions
  toggleWebcam: () => void;
  toggleMic: () => void;
  initializeVideoSDK: (roomId: string, token: string, isCreator: boolean) => Promise<boolean>;
  cleanupVideoSDK: () => void;

  // Socket actions
  connectSocket: () => void;
  disconnectSocket: () => void;

  // Utility
  clearError: () => void;

  // Stream end notification state
  streamEndNotification: {
    visible: boolean;
    streamTitle?: string;
    creatorName?: string;
    message?: string;
  } | null;
  
  // Stream end notification actions
  showStreamEndNotification: (streamTitle: string, creatorName?: string, message?: string) => void;
  hideStreamEndNotification: () => void;
  handleStreamEnded: (streamId: string, message?: string) => void;
}

const StreamingContext = createContext<StreamingContextType | undefined>(undefined);

export const useStreaming = () => {
  const context = useContext(StreamingContext);
  if (context === undefined) {
    throw new Error('useStreaming must be used within a StreamingProvider');
  }
  return context;
};

interface StreamingProviderProps {
  children: ReactNode;
}

export const StreamingProvider: React.FC<StreamingProviderProps> = ({ children }) => {
  // Get profile context
  const { profile } = useProfile();
  
  // Stream state
  const [currentStream, setCurrentStream] = useState<StreamData | null>(null);
  const [activeStreams, setActiveStreams] = useState<StreamData[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isViewing, setIsViewing] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs to track current values for socket listeners (to avoid stale closures)
  const currentStreamRef = useRef<StreamData | null>(null);
  const isViewingRef = useRef<boolean>(false);

  // Update refs when state changes
  useEffect(() => {
    currentStreamRef.current = currentStream;
  }, [currentStream]);

  useEffect(() => {
    isViewingRef.current = isViewing;
  }, [isViewing]);

  // VideoSDK state
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [localParticipant, setLocalParticipant] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [isWebcamOn, setIsWebcamOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);

  // Socket state
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  // Stream end notification state
  const [streamEndNotification, setStreamEndNotification] = useState<{
    visible: boolean;
    streamTitle?: string;
    creatorName?: string;
    message?: string;
  } | null>(null);

  // Socket connection
  const connectSocket = async () => {
    try {
      // Clean up any existing listeners first
      streamSocketClient.off('connected');
      streamSocketClient.off('disconnected');
      streamSocketClient.off('viewer-count-update');
      streamSocketClient.off('stream-started');
      streamSocketClient.off('stream-ended');
      streamSocketClient.off('stream-error');
      streamSocketClient.off('viewer-joined');
      streamSocketClient.off('viewer-left');
      
      const connected = await streamSocketClient.connect();
      setIsSocketConnected(connected);

      // Set up event listeners
      streamSocketClient.on('connected', () => {
        console.log('🔗 StreamingContext: Socket connected event received');
        setIsSocketConnected(true);
      });

      streamSocketClient.on('disconnected', () => {
        console.log('🔌 StreamingContext: Socket disconnected event received');
        setIsSocketConnected(false);
      });

      streamSocketClient.on('viewer-count-update', (data: { streamId: string; viewerCount: number }) => {
        console.log('Viewer count update:', data);
        const currentStreamData = currentStreamRef.current;
        if (currentStreamData && currentStreamData.id === data.streamId) {
          setViewerCount(data.viewerCount);
        }
      });

      streamSocketClient.on('stream-started', async (data: { stream: any }) => {
        console.log('🎯 StreamingContext: New stream started event received:', data);
        console.log('📋 StreamingContext: Current activeStreams count:', activeStreams.length);
        
        // Enhance stream data with username if not provided
        let streamData = data.stream;
        if (!streamData.creatorUsername && streamData.creatorPublicKey) {
          try {
            const profileResponse = await apiClient.getProfileByPublicKey(streamData.creatorPublicKey);
            if (profileResponse.data) {
              streamData = {
                ...streamData,
                creatorUsername: profileResponse.data.username,
              };
            } else {
              // Fallback to truncated public key
              streamData = {
                ...streamData,
                creatorUsername: streamData.creatorPublicKey.slice(0, 8) + '...',
              };
            }
          } catch (error) {
            console.warn('Failed to fetch creator username for new stream:', error);
            // Fallback to truncated public key
            streamData = {
              ...streamData,
              creatorUsername: streamData.creatorPublicKey.slice(0, 8) + '...',
            };
          }
        }
        
        // Add new stream to activeStreams list for all users
        setActiveStreams(prevStreams => {
          // Check if stream already exists to avoid duplicates
          const existingStream = prevStreams.find(stream => stream.id === streamData.id);
          if (existingStream) {
            console.log('⚠️ StreamingContext: Stream already exists, skipping duplicate');
            return prevStreams;
          }
          
          console.log('✅ StreamingContext: Adding new stream to activeStreams list');
          console.log('📊 StreamingContext: New stream details:', streamData);
          
          // Add new stream to the beginning of the list
          const newStreams = [streamData, ...prevStreams];
          console.log('🔄 StreamingContext: Updated activeStreams count:', newStreams.length);
          return newStreams;
        });
      });

      streamSocketClient.on('stream-ended', (data: { streamId: string; message?: string }) => {
        console.log('⏹️ StreamingContext: Stream ended event received:', data);
        
        // Remove ended stream from activeStreams list
        setActiveStreams(prevStreams => 
          prevStreams.filter(stream => stream.id !== data.streamId)
        );
        
        // Get current stream data from ref to avoid stale closure
        const currentStreamData = currentStreamRef.current;
        const isCurrentlyViewing = isViewingRef.current;
        
        console.log('🔍 StreamingContext: Checking if user was watching ended stream...');
        console.log('📺 Current stream:', currentStreamData?.id);
        console.log('👀 Is viewing:', isCurrentlyViewing);
        console.log('🛑 Ended stream ID:', data.streamId);
        
        // If current user was watching this stream, show notification and handle cleanup
        if (currentStreamData && currentStreamData.id === data.streamId && isCurrentlyViewing) {
          console.log('🎯 StreamingContext: Current user was watching ended stream - showing notification');
          
          // Show notification to viewer
          showStreamEndNotification(
            currentStreamData.title,
            currentStreamData.creatorUsername || currentStreamData.creatorPublicKey?.slice(0, 8) + '...',
            data.message || 'User has ended the stream'
          );
          
          // Auto-leave after a delay to let user see notification
          setTimeout(() => {
            console.log('🚪 StreamingContext: Auto-leaving stream after notification delay');
            leaveStream();
          }, 3000); // 3 second delay
        } else {
          console.log('ℹ️ StreamingContext: User was not watching this stream, no notification needed');
        }
      });

      streamSocketClient.on('stream-error', (data: { streamId: string; error: string }) => {
        console.error('🚨 StreamingContext: Stream error:', data);
        setError(data.error);
      });

      streamSocketClient.on('viewer-joined', (data: { streamId: string; viewerPublicKey: string; userName?: string }) => {
        console.log('👋 StreamingContext: Viewer joined:', data);
        // Could be used to update UI with new viewer info if needed
      });

      streamSocketClient.on('viewer-left', (data: { streamId: string; viewerPublicKey: string }) => {
        console.log('👋 StreamingContext: Viewer left:', data);
        // Could be used to update UI when viewer leaves if needed
      });

    } catch (err) {
      console.error('Socket connection failed:', err);
      setError('Failed to connect to real-time updates');
    }
  };

  const disconnectSocket = () => {
    // Clean up all event listeners before disconnecting
    streamSocketClient.off('connected');
    streamSocketClient.off('disconnected');
    streamSocketClient.off('viewer-count-update');
    streamSocketClient.off('stream-started');
    streamSocketClient.off('stream-ended');
    streamSocketClient.off('stream-error');
    streamSocketClient.off('viewer-joined');
    streamSocketClient.off('viewer-left');
    
    streamSocketClient.cleanup();
    setIsSocketConnected(false);
  };

  // VideoSDK integration functions (placeholder - will be implemented with actual SDK)
  const initializeVideoSDK = async (roomId: string, token: string, isCreator: boolean): Promise<boolean> => {
    try {
      // This will be implemented with actual VideoSDK
      console.log('Initializing VideoSDK:', { roomId, isCreator });
      
      // Mock implementation - replace with actual VideoSDK initialization
      const mockMeeting = {
        join: () => console.log('Joining meeting'),
        leave: () => console.log('Leaving meeting'),
        on: (event: string, callback: any) => console.log('Event listener added:', event),
        off: (event: string, callback: any) => console.log('Event listener removed:', event),
        enableWebcam: () => setIsWebcamOn(true),
        disableWebcam: () => setIsWebcamOn(false),
        unmuteMic: () => setIsMicOn(true),
        muteMic: () => setIsMicOn(false),
        participants: new Map(),
      };

      setMeeting(mockMeeting);
      return true;
    } catch (err) {
      console.error('VideoSDK initialization failed:', err);
      setError('Failed to initialize video call');
      return false;
    }
  };

  const cleanupVideoSDK = () => {
    if (meeting) {
      meeting.leave();
      setMeeting(null);
      setLocalParticipant(null);
      setParticipants([]);
    }
  };

  const toggleWebcam = () => {
    if (meeting) {
      if (isWebcamOn) {
        meeting.disableWebcam();
      } else {
        meeting.enableWebcam();
      }
    }
  };

  const toggleMic = () => {
    if (meeting) {
      if (isMicOn) {
        meeting.muteMic();
      } else {
        meeting.unmuteMic();
      }
    }
  };

  // Stream management functions (will integrate with API)
  const startStream = async (creatorPublicKey: string, title: string): Promise<boolean> => {
    console.log('🚀 StreamingContext: Starting stream process...');
    console.log('👤 Creator:', creatorPublicKey);
    console.log('📺 Title:', title);
    console.log('🔌 Socket connected:', streamSocketClient.isConnected());
    
    setIsLoading(true);
    setError(null);

    try {
      // Call the REAL backend API to create stream
      console.log('📞 StreamingContext: Calling backend API to create stream...');
      const response = await apiClient.startStream(creatorPublicKey, title);
      console.log('📋 StreamingContext: Backend response:', response);

      if (!response.data) {
        throw new Error(response.error || 'Failed to create stream on backend');
      }

      const streamData = response.data.stream;
      const tokens = response.data.videoSdk;
      
      console.log('✅ StreamingContext: Stream created on backend:', streamData);
      console.log('🎫 StreamingContext: VideoSDK tokens received:', tokens);

      // Initialize VideoSDK with real tokens
      console.log('🎥 StreamingContext: Initializing VideoSDK with real tokens...');
      const videoInitialized = await initializeVideoSDK(tokens.roomId, tokens.creatorToken, true);
      if (!videoInitialized) {
        throw new Error('Failed to initialize video streaming');
      }
      console.log('✅ StreamingContext: VideoSDK initialized successfully');

      // Add stream to activeStreams list immediately for the creator
      console.log('📊 StreamingContext: Adding stream to local activeStreams list');
      setActiveStreams(prevStreams => {
        const newStreams = [streamData, ...prevStreams];
        console.log('🔄 StreamingContext: Local activeStreams updated, count:', newStreams.length);
        return newStreams;
      });

      // Connect to socket room - backend will handle broadcasting
      if (streamSocketClient.isConnected()) {
        console.log('🏠 StreamingContext: Joining socket room...');
        const creatorUsername = profile?.username || streamData.creatorUsername;
        streamSocketClient.joinStream(streamData.id, creatorPublicKey, true, creatorUsername);
        console.log('✅ StreamingContext: Joined socket room - backend will handle broadcasting');
      } else {
        console.error('❌ StreamingContext: Socket not connected! Cannot join room');
        console.error('🔗 StreamingContext: Socket connection status:', streamSocketClient.isConnected());
      }

      setCurrentStream(streamData);
      setIsStreaming(true);
      setViewerCount(0);

      console.log('🎉 StreamingContext: Stream started successfully!');
      console.log('📊 StreamingContext: Final state - isStreaming:', true);
      console.log('📺 StreamingContext: Current stream:', streamData.id);

      return true;
    } catch (err) {
      console.error('💥 StreamingContext: Failed to start stream:', err);
      setError(err instanceof Error ? err.message : 'Failed to start stream');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const endStream = async (streamId: string, creatorPublicKey: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('🛑 StreamingContext: Ending stream on backend...');
      console.log('📺 Stream ID:', streamId);
      console.log('👤 Creator:', creatorPublicKey);
      
      // Call the REAL backend API to end stream
      const response = await apiClient.endStream(streamId, creatorPublicKey);
      console.log('📋 StreamingContext: End stream response:', response);
      
      if (!response.data) {
        throw new Error(response.error || 'Failed to end stream on backend');
      }
      
      console.log('✅ StreamingContext: Stream ended on backend successfully');
      
      // Cleanup VideoSDK
      cleanupVideoSDK();

      // Remove stream from activeStreams list immediately
      setActiveStreams(prevStreams => 
        prevStreams.filter(stream => stream.id !== streamId)
      );

      // Leave socket room - backend will handle broadcasting
      if (streamSocketClient.isConnected()) {
        console.log('🏠 StreamingContext: Leaving socket room...');
        streamSocketClient.leaveStream(creatorPublicKey);
        console.log('✅ StreamingContext: Left socket room - backend will handle broadcasting');
      }

      setCurrentStream(null);
      setIsStreaming(false);
      setViewerCount(0);

      console.log('🎉 StreamingContext: Stream ended successfully!');
      return true;
    } catch (err) {
      console.error('💥 StreamingContext: Failed to end stream:', err);
      setError(err instanceof Error ? err.message : 'Failed to end stream');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const joinStreamAsViewer = async (streamId: string, userPublicKey: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('👥 StreamingContext: Joining stream as viewer...');
      console.log('📺 Stream ID:', streamId);
      console.log('👤 User:', userPublicKey);
      
      // Call the REAL backend API to join stream
      const response = await apiClient.joinStream(streamId, userPublicKey);
      console.log('📋 StreamingContext: Join stream response:', response);
      
      if (!response.data) {
        throw new Error(response.error || 'Failed to join stream on backend');
      }

      const streamData = response.data.stream;
      const viewerToken = response.data.viewerToken;
      
      console.log('✅ StreamingContext: Joined stream on backend:', streamData);
      console.log('🎫 StreamingContext: Viewer token received:', viewerToken);

      // Initialize VideoSDK as viewer with real token
      console.log('🎥 StreamingContext: Initializing VideoSDK as viewer...');
      const videoInitialized = await initializeVideoSDK(streamData.roomId, viewerToken, false);
      if (!videoInitialized) {
        throw new Error('Failed to initialize video streaming as viewer');
      }
      console.log('✅ StreamingContext: VideoSDK initialized as viewer');

      // Connect to socket room
      if (streamSocketClient.isConnected()) {
        console.log('🏠 StreamingContext: Joining socket room as viewer...');
        const viewerUsername = profile?.username;
        streamSocketClient.joinStream(streamId, userPublicKey, false, viewerUsername);
        console.log('✅ StreamingContext: Joined socket room as viewer');
      } else {
        console.error('❌ StreamingContext: Socket not connected! Cannot join room');
      }

      setCurrentStream(streamData);
      setIsViewing(true);

      console.log('🎉 StreamingContext: Successfully joined stream as viewer!');
      console.log('📊 StreamingContext: Final state - isViewing:', true);

      return true;
    } catch (err) {
      console.error('💥 StreamingContext: Failed to join stream:', err);
      setError(err instanceof Error ? err.message : 'Failed to join stream');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const leaveStream = () => {
    // Cleanup VideoSDK
    cleanupVideoSDK();

    // Leave socket room
    if (streamSocketClient.isConnected() && currentStream) {
      streamSocketClient.leaveStream();
    }

    setCurrentStream(null);
    setIsStreaming(false);
    setIsViewing(false);
    setViewerCount(0);
  };

  const getActiveStreams = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('📞 StreamingContext: Fetching active streams from backend...');
      
      const response = await apiClient.getActiveStreams();
      console.log('📋 StreamingContext: Backend streams response:', response);
      
      if (!response.data) {
        throw new Error(response.error || 'Failed to fetch active streams');
      }

      console.log('✅ StreamingContext: Active streams loaded:', response.data);
      setActiveStreams(response.data);
    } catch (err) {
      console.error('💥 StreamingContext: Failed to fetch active streams:', err);
      setError(err instanceof Error ? err.message : 'Failed to load streams');
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  // Stream end notification actions
  const showStreamEndNotification = (streamTitle: string, creatorName?: string, message?: string) => {
    setStreamEndNotification({
      visible: true,
      streamTitle,
      creatorName,
      message: message || 'The stream has ended',
    });
  };

  const hideStreamEndNotification = () => {
    setStreamEndNotification(null);
  };

  const handleStreamEnded = (streamId: string, message?: string) => {
    console.log('🎯 StreamingContext: handleStreamEnded called for streamId:', streamId);
    // This function is primarily for the backend to call when a stream ends.
    // The frontend will receive the 'stream-ended' event and show the notification.
    // For now, we'll just log it.
    console.log('📺 StreamingContext: Stream ended message:', message || 'Stream ended');
    
    // Use ref to get current stream data to avoid stale closure
    const currentStreamData = currentStreamRef.current;
    
    // If the current stream was the one that ended, show the notification
    if (currentStreamData && currentStreamData.id === streamId) {
      showStreamEndNotification(
        currentStreamData.title,
        currentStreamData.creatorUsername || currentStreamData.creatorPublicKey?.slice(0, 8) + '...',
        message || 'User has ended the stream'
      );
    }
  };

  // Initialize socket connection on mount
  useEffect(() => {
    connectSocket();
    
    return () => {
      disconnectSocket();
    };
  }, []);

  // Load active streams on mount
  useEffect(() => {
    getActiveStreams();
  }, []);

  // Auto-end stream when app goes to background or closes
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      console.log('📱 StreamingContext: App state changed to:', nextAppState);
      
      // If app goes to background or inactive and user is streaming, end the stream
      if ((nextAppState === 'background' || nextAppState === 'inactive') && isStreaming && currentStream && profile) {
        console.log('⚠️ StreamingContext: App going to background while streaming - auto-ending stream');
        console.log('📺 StreamingContext: Ending stream:', currentStream.id);
        
        try {
          // Auto-end the stream to prevent zombie streams
          await endStream(currentStream.id, profile.publicKey);
          console.log('✅ StreamingContext: Stream auto-ended successfully');
        } catch (error) {
          console.error('❌ StreamingContext: Failed to auto-end stream:', error);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, [isStreaming, currentStream, profile]); // Dependencies to watch for changes

  const value: StreamingContextType = {
    // Stream state
    currentStream,
    activeStreams,
    isStreaming,
    isViewing,
    viewerCount,
    isLoading,
    error,

    // VideoSDK state
    meeting,
    localParticipant,
    participants,
    isWebcamOn,
    isMicOn,

    // Socket state
    isSocketConnected,

    // Stream actions
    startStream,
    endStream,
    joinStreamAsViewer,
    leaveStream,
    getActiveStreams,

    // VideoSDK actions
    toggleWebcam,
    toggleMic,
    initializeVideoSDK,
    cleanupVideoSDK,

    // Socket actions
    connectSocket,
    disconnectSocket,

    // Utility
    clearError,

    // Stream end notification state
    streamEndNotification,
    showStreamEndNotification,
    hideStreamEndNotification,
    handleStreamEnded,
  };

  return (
    <StreamingContext.Provider value={value}>
      {children}
    </StreamingContext.Provider>
  );
}; 