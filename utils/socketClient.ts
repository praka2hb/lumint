import io, { Socket } from 'socket.io-client';
import { getSocketBaseUrl } from './config';

// Socket event types
export interface StreamSocketEvents {
  // Client to server events
  'join-stream': (data: { streamId: string; userPublicKey: string; isCreator?: boolean; userName?: string }) => void;
  'leave-stream': (data: { streamId: string; userPublicKey?: string }) => void;
  'stream-heartbeat': (data: { streamId: string; creatorPublicKey: string }) => void;

  // Server to client events
  'viewer-count-update': (data: { streamId: string; viewerCount: number }) => void;
  'stream-started': (data: { stream: any }) => void;
  'stream-ended': (data: { streamId: string; reason?: string }) => void;
  'stream-error': (data: { streamId: string; error: string }) => void;
  'viewer-joined': (data: { streamId: string; viewerPublicKey: string; userName?: string }) => void;
  'viewer-left': (data: { streamId: string; viewerPublicKey: string }) => void;
}

export class StreamSocketClient {
  private socket: Socket | null = null;
  private baseUrl: string;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private currentStreamId: string | null = null;
  private eventListeners: Map<string, Function[]> = new Map();

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || getSocketBaseUrl();
  }

  // Connect to Socket.IO server
  connect(): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        console.log('🔍 StreamSocket: Attempting to connect to:', this.baseUrl);
        
        this.socket = io(this.baseUrl, {
          transports: ['websocket', 'polling'],
          timeout: 20000,
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          forceNew: true, // Force new connection
        });

        // Connection events
        this.socket.on('connect', () => {
          console.log('✅ StreamSocket: Successfully connected to backend!');
          console.log('🆔 Socket ID:', this.socket?.id);
          this.reconnectAttempts = 0;
          this.triggerEvent('connected', { connected: true });
          resolve(true);
        });

        this.socket.on('disconnect', (reason: string) => {
          console.log('❌ StreamSocket: Disconnected from server:', reason);
          this.triggerEvent('disconnected', { connected: false, reason });
        });

        this.socket.on('connect_error', (error: any) => {
          console.error('🚨 StreamSocket: Connection error:', error);
          console.error('🔗 StreamSocket: Trying to connect to:', this.baseUrl);
          this.reconnectAttempts++;
          
          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('⛔ StreamSocket: Max reconnection attempts reached');
            this.triggerEvent('connection_failed', { error: 'Max reconnection attempts reached' });
            resolve(false);
          }
        });

        // Stream-specific events with debugging
        this.socket.on('viewer-count-update', (data: { streamId: string; viewerCount: number }) => {
          console.log('👥 StreamSocket: Viewer count update received:', data);
          this.triggerEvent('viewer-count-update', data);
        });

        this.socket.on('stream-started', (data: { stream: any }) => {
          console.log('🔴 StreamSocket: NEW STREAM STARTED EVENT RECEIVED:', data);
          console.log('📡 Broadcasting to React context...');
          this.triggerEvent('stream-started', data);
        });

        this.socket.on('stream-ended', (data: { streamId: string; reason?: string }) => {
          console.log('⏹️ StreamSocket: Stream ended event received:', data);
          this.triggerEvent('stream-ended', data);
        });

        this.socket.on('stream-error', (data: { streamId: string; error: string }) => {
          console.error('🚨 StreamSocket: Stream error:', data);
          this.triggerEvent('stream-error', data);
        });

        this.socket.on('viewer-joined', (data: { streamId: string; viewerPublicKey: string; userName?: string }) => {
          console.log('👋 StreamSocket: Viewer joined:', data);
          this.triggerEvent('viewer-joined', data);
        });

        this.socket.on('viewer-left', (data: { streamId: string; viewerPublicKey: string }) => {
          console.log('👋 StreamSocket: Viewer left:', data);
          this.triggerEvent('viewer-left', data);
        });

        // Set connection timeout
        setTimeout(() => {
          if (!this.socket?.connected) {
            console.error('⏰ StreamSocket: Connection timeout after 10 seconds');
            console.error('🔧 StreamSocket: Make sure your backend server is running at:', this.baseUrl);
            console.error('💡 StreamSocket: Check if Socket.IO is enabled on your backend');
            resolve(false);
          }
        }, 10000);

      } catch (error) {
        console.error('💥 StreamSocket: Unexpected connection error:', error);
        resolve(false);
      }
    });
  }

  // Disconnect from server
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.currentStreamId = null;
      this.reconnectAttempts = 0;
      console.log('StreamSocket: Disconnected');
    }
  }

  // Check if connected
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Join a stream room
  joinStream(streamId: string, userPublicKey: string, isCreator: boolean = false, userName?: string): void {
    if (!this.socket?.connected) {
      console.error('StreamSocket: Cannot join stream - not connected');
      return;
    }

    this.currentStreamId = streamId;
    
    this.socket.emit('join-stream', {
      streamId,
      userPublicKey,
      isCreator,
      userName,
    });

    console.log('StreamSocket: Joined stream room:', { streamId, isCreator });
  }

  // Leave current stream room
  leaveStream(userPublicKey?: string): void {
    if (!this.socket?.connected || !this.currentStreamId) {
      console.error('StreamSocket: Cannot leave stream - not connected or no active stream');
      return;
    }

    this.socket.emit('leave-stream', {
      streamId: this.currentStreamId,
      userPublicKey,
    });

    console.log('StreamSocket: Left stream room:', this.currentStreamId);
    this.currentStreamId = null;
  }

  // Send heartbeat for active stream (for creators)
  sendHeartbeat(streamId: string, creatorPublicKey: string): void {
    if (this.socket?.connected) {
      this.socket.emit('stream-heartbeat', { streamId, creatorPublicKey });
    }
  }

  // Emit events to server
  emit(event: string, data: any): void {
    if (this.socket?.connected) {
      console.log(`📤 StreamSocket: Emitting '${event}' to backend:`, data);
      console.log(`🔗 StreamSocket: Connected to:`, this.baseUrl);
      this.socket.emit(event, data);
      console.log(`✅ StreamSocket: Event '${event}' sent successfully`);
    } else {
      console.warn(`⚠️ StreamSocket: Cannot emit '${event}' - not connected to backend`);
      console.warn(`🔗 StreamSocket: Expected connection:`, this.baseUrl);
      console.warn(`📊 StreamSocket: Current connection status:`, this.socket?.connected);
    }
  }

  // Event listener management
  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)?.push(callback);
  }

  off(event: string, callback?: Function): void {
    if (!callback) {
      // Remove all listeners for this event
      this.eventListeners.delete(event);
      return;
    }

    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  // Trigger event listeners
  private triggerEvent(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`StreamSocket: Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Get current stream ID
  getCurrentStreamId(): string | null {
    return this.currentStreamId;
  }

  // Cleanup method
  cleanup(): void {
    this.leaveStream();
    this.eventListeners.clear();
    this.disconnect();
  }
}

// Create singleton instance
export const streamSocketClient = new StreamSocketClient(); 