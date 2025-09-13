import type { TranscriptMessage } from '../types/mer';

export interface WebSocketMessage {
  type: 'transcript' | 'status_update' | 'ai_summary' | 'call_started' | 'interaction_created' | 'interaction_updated' | 'pong';
  data: any;
}

export interface TranscriptData {
  contact_id: string;
  interaction_number: string;
  participant_role: string;
  speaker: string;
  content: string;
  message: string;
  timestamp: number;
  timestamp_str: string;
  is_partial: boolean;
  confidence: number;
}

export interface StatusUpdateData {
  interaction_number: string;
  status: string;
  call_ended?: boolean;
  duration?: number;
  transcript_count?: number;
}

export interface AISummaryData {
  interaction_number: string;
  contact_id: string;
  ai_summary: {
    MERSummary?: string;
    KeyMedicalDetails?: string[];
    FollowUpQuestions?: string[];
    SuspiciousInputs?: string[];
  };
  transcript_length: number;
  timestamp?: string;
}

export interface CallStartedData {
  event_type: 'call_started';
  interaction_number: string;
  contact_id: string;
  timestamp?: string;
}

export class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000; // Start with 1 second
  private pingInterval: NodeJS.Timeout | null = null;
  private listeners: { [key: string]: ((data: any) => void)[] } = {};

  constructor(
    private interactionNumber: string,
    private baseUrl: string = 'ws://localhost:8000'
  ) {
    this.connect();
  }

  private connect() {
    try {
      const wsUrl = `${this.baseUrl}/ws/interactions/${this.interactionNumber}/`;
      console.log('Connecting to WebSocket:', wsUrl);
      
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('WebSocket connected for interaction:', this.interactionNumber);
        this.reconnectAttempts = 0;
        this.reconnectInterval = 1000;
        this.startPing();
        this.emit('connected', { interactionNumber: this.interactionNumber });
      };
      
      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };
      
      this.ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        this.stopPing();
        this.emit('disconnected', { code: event.code, reason: event.reason });
        
        // Attempt to reconnect if not intentionally closed
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };
      
      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
      };
      
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      this.scheduleReconnect();
    }
  }

  private handleMessage(message: WebSocketMessage) {
    switch (message.type) {
      case 'transcript':
        this.handleTranscriptMessage(message.data);
        break;
      case 'status_update':
        this.handleStatusUpdate(message.data);
        break;
      case 'ai_summary':
        this.handleAISummaryUpdate(message.data);
        break;
      case 'call_started':
        this.handleCallStarted(message.data);
        break;
      case 'interaction_created':
        this.emit('interaction_created', message.data);
        break;
      case 'interaction_updated':
        this.emit('interaction_updated', message.data);
        break;
      case 'pong':
        // Handle pong response
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }

  private handleTranscriptMessage(data: TranscriptData) {
    // Convert to frontend TranscriptMessage format
    const transcriptMessage: TranscriptMessage = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: data.timestamp_str || new Date().toLocaleTimeString(),
      speaker: this.mapSpeaker(data.speaker || data.participant_role),
      message: data.message || data.content,
      confidence: data.confidence
    };
    
    this.emit('transcript', transcriptMessage);
  }

  private handleStatusUpdate(data: StatusUpdateData) {
    this.emit('status_update', data);
  }

  private handleAISummaryUpdate(data: AISummaryData) {
    console.log('Received AI summary update:', data);
    this.emit('ai_summary', data);
  }

  private handleCallStarted(data: CallStartedData) {
    console.log('Received call started event:', data);
    this.emit('call_started', data);
  }

  private mapSpeaker(speaker: string): 'Doctor' | 'Patient' | 'System' {
    switch (speaker?.toUpperCase()) {
      case 'AGENT':
      case 'DOCTOR':
        return 'Doctor';
      case 'CUSTOMER':
      case 'PATIENT':
        return 'Patient';
      default:
        return 'System';
    }
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      this.connect();
    }, delay);
  }

  private startPing() {
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          type: 'ping',
          timestamp: Date.now()
        }));
      }
    }, 30000); // Ping every 30 seconds
  }

  private stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public on(event: string, callback: (data: any) => void) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  public off(event: string, callback: (data: any) => void) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  private emit(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in WebSocket event callback:', error);
        }
      });
    }
  }

  public disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.stopPing();
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

/**
 * Global WebSocket Service for listening to system-wide events (e.g., call started webhooks)
 * Used primarily on the homepage to listen for new call events
 */
export class GlobalWebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000;
  private pingInterval: NodeJS.Timeout | null = null;
  private listeners: { [key: string]: ((data: any) => void)[] } = {};

  constructor(private baseUrl: string = 'ws://localhost:8000') {
    this.connect();
  }

  private connect() {
    try {
      const wsUrl = `${this.baseUrl}/ws/interactions/`;
      console.log('Connecting to Global WebSocket:', wsUrl);
      
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('Global WebSocket connected');
        this.reconnectAttempts = 0;
        this.reconnectInterval = 1000;
        this.startPing();
        this.emit('connected', {});
      };
      
      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse Global WebSocket message:', error);
        }
      };
      
      this.ws.onclose = (event) => {
        console.log('Global WebSocket closed:', event.code, event.reason);
        this.stopPing();
        this.emit('disconnected', { code: event.code, reason: event.reason });
        
        // Attempt to reconnect if not intentionally closed
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };
      
      this.ws.onerror = (error) => {
        console.error('Global WebSocket error:', error);
        this.emit('error', error);
      };
      
    } catch (error) {
      console.error('Failed to create Global WebSocket connection:', error);
      this.scheduleReconnect();
    }
  }

  private handleMessage(message: WebSocketMessage) {
    switch (message.type) {
      case 'call_started':
        console.log('Global WebSocket received call started:', message.data);
        this.emit('call_started', message.data);
        break;
      case 'interaction_created':
        this.emit('interaction_created', message.data);
        break;
      case 'interaction_updated':
        this.emit('interaction_updated', message.data);
        break;
      case 'transcript':
        this.emit('transcript', message.data);
        break;
      case 'pong':
        // Handle pong response
        break;
      default:
        console.log('Unknown global message type:', message.type);
    }
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max global reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect global WebSocket in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      this.connect();
    }, delay);
  }

  private startPing() {
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          type: 'ping',
          timestamp: Date.now()
        }));
      }
    }, 30000); // Ping every 30 seconds
  }

  private stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public on(event: string, callback: (data: any) => void) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  public off(event: string, callback: (data: any) => void) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  private emit(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in Global WebSocket event callback:', error);
        }
      });
    }
  }

  public disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.stopPing();
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

export default WebSocketService;
