// src/services/telnyxService.ts
import { CallState, CallStatus, CallMetadata, CallOutcome, CallCompletedPayload, PendingCallConfirmation } from "../types";
import { TelnyxRTC } from "@telnyx/webrtc";
import ApiService from "./apiService";
import { TelnyxRTCContext, useNotification } from "@telnyx/react-client";
import React, { useContext, useEffect } from "react";

class TelnyxService {
  private client: TelnyxRTC | null = null;
  private currentCall: any = null;
  private callState: CallState = {
    isConnected: false,
    isRinging: false,
    isOnHold: false,
    isMuted: false,
    isSpeakerOn: false,
    duration: 0,
  };
  private callStatus: CallStatus = "idle";
  private startTime: Date | null = null;
  private durationInterval: NodeJS.Timeout | null = null;

  // ✅ Call metadata tracking for webhook
  private currentCallMetadata: CallMetadata | null = null;
  private wasCallAnswered: boolean = false;
  private pendingCallData: PendingCallConfirmation | null = null;

  // ✅ Subscribers for call state updates
  private callStateSubscribers: ((state: CallState, status: CallStatus) => void)[] = [];
  private remoteStreamSubscribers: ((stream: MediaStream | null) => void)[] = [];
  private confirmationCallbacks: Array<(data: PendingCallConfirmation) => void> = [];

  subscribeToCallState(cb: (state: CallState, status: CallStatus) => void) {
    this.callStateSubscribers.push(cb);
  }

  subscribeToRemoteStream(cb: (stream: MediaStream | null) => void) {
    this.remoteStreamSubscribers.push(cb);
    return () => {
      this.remoteStreamSubscribers = this.remoteStreamSubscribers.filter(fn => fn !== cb);
    };
  }

  onNeedsConfirmation(callback: (data: PendingCallConfirmation) => void): () => void {
    this.confirmationCallbacks.push(callback);
    return () => {
      this.confirmationCallbacks = this.confirmationCallbacks.filter(cb => cb !== callback);
    };
  }

  private notifyNeedsConfirmation(data: PendingCallConfirmation): void {
    for (const cb of this.confirmationCallbacks) {
      cb(data);
    }
  }

  private notifySubscribers() {
    for (const cb of this.callStateSubscribers) {
      cb({ ...this.callState }, this.callStatus);
    }
  }

  private notifyRemoteStream(stream: MediaStream | null) {
    for (const cb of this.remoteStreamSubscribers) {
      cb(stream);
    }
  }

  getCallStatus(): CallStatus {
    return this.callStatus;
  }

  getCallState(): CallState {
    return { ...this.callState };
  }

  async initializeClient(jwt: string): Promise<void> {
    try {
      this.client = new TelnyxRTC({ login_token: jwt });
      (this.client as any).remoteElement = "remoteMedia";

      this.client
        .on("telnyx.ready", () => console.log("✅ Telnyx client ready"))
        .on("telnyx.error", (err: any) => console.error("❌ Telnyx error:", err))
        .on("telnyx.notification", (notification: any) => {
          if (notification.type === "callUpdate") {
            this.handleCallUpdate(notification.call);
          }
        });

      await this.client.connect();
    } catch (error) {
      console.error("❌ Failed to initialize Telnyx client:", error);
      throw error;
    }
  }

  async initializeFromUrlToken(): Promise<void> {
    try {
      ApiService.setTokenFromUrl();
      const rawToken = ApiService.getToken();
      if (!rawToken) throw new Error("No token found in URL");

      const { telnyxJwt } = await ApiService.validateTokenAndGetJWT(rawToken);
      await this.initializeClient(telnyxJwt);
    } catch (error) {
      console.error("❌ Failed to initialize from URL token:", error);
      throw error;
    }
  }

  private handleCallUpdate(call: any) {
    this.currentCall = call;

    // Notify remote stream subscribers if available
    if (call.remoteStream) {
      this.notifyRemoteStream(call.remoteStream);
    } else {
      this.notifyRemoteStream(null);
    }

    switch (call.state) {
      case "ringing":
        this.callState.isRinging = true;
        this.callStatus = "connecting";
        break;
      case "active":
      case "answered":
        this.callState.isConnected = true;
        this.callState.isRinging = false;
        this.callStatus = "connected";
        this.wasCallAnswered = true; // ✅ Track that call was answered
        if (this.currentCallMetadata) {
          this.currentCallMetadata.wasAnswered = true;
        }
        this.startDurationTimer();
        break;
      case "hangup":
      case "destroy":
        // Stop the timer first - this will calculate and update callState.duration with final value
        this.stopDurationTimer();
        
        // Use the callState.duration that's already being tracked by the timer
        // This is the same value displayed in call controls
        const finalDuration = this.callState.duration;
        
        this.callState.isConnected = false;
        this.callState.isRinging = false;
        this.callStatus = "ended";
        
        // ✅ Determine outcome and send webhook (use callState.duration directly)
        this.handleCallCompletion(call, finalDuration);
        
        this.resetCallState();
        this.notifyRemoteStream(null);
        break;
      default:
        break;
    }

    // ✅ Notify subscribers for any change
    this.notifySubscribers();
  }

  async startCall(
    targetNumber: string, 
    callerNumber?: string,
    userInfo?: { clientId: string; displayName: string; company?: string }
  ): Promise<void> {
    if (!this.client) throw new Error("Telnyx client not initialized");

    this.callStatus = "dialing";
    this.wasCallAnswered = false; // ✅ Reset flag
    
    const outboundNumber = callerNumber || process.env.REACT_APP_TELNYX_PHONE_NUMBER;

    // ✅ Store call metadata for webhook
    this.currentCallMetadata = {
      targetNumber,
      callerNumber: outboundNumber || '',
      clientId: userInfo?.clientId || '',
      displayName: userInfo?.displayName || '',
      company: userInfo?.company,
      startTime: new Date(),
      wasAnswered: false,
    };

    this.notifySubscribers();

    this.currentCall = this.client.newCall({
      destinationNumber: targetNumber,
      callerName: outboundNumber,
      callerNumber: outboundNumber,
      audio: true,
      video: false,
    });
    
    // ✅ Store call ID if available
    if (this.currentCall?.id) {
      this.currentCallMetadata.callId = this.currentCall.id;
    }
  }

  async answerCall(): Promise<void> {
    if (this.currentCall) await this.currentCall.answer();
  }

  async endCall(): Promise<void> {
    if (this.currentCall) {
      await this.currentCall.hangup();
      this.currentCall = null;
    }
    this.callState.isConnected = false;
    this.callState.isRinging = false;
    this.callStatus = "ended";
    this.stopDurationTimer();
    this.resetCallState();
    this.notifySubscribers();
    this.notifyRemoteStream(null);
  }

  async toggleMute(): Promise<void> {
    if (this.currentCall && this.callState.isConnected) {
      if (this.callState.isMuted) this.currentCall.unmuteAudio();
      else this.currentCall.muteAudio();
      this.callState.isMuted = !this.callState.isMuted;
      this.notifySubscribers();
    }
  }

  async holdCall(): Promise<void> {
    if (this.currentCall && this.callState.isConnected) {
      this.currentCall.hold();
      this.callState.isOnHold = true;
      this.notifySubscribers();
    }
  }

  async resumeCall(): Promise<void> {
    if (this.currentCall && this.callState.isConnected) {
      this.currentCall.unhold?.();
      this.callState.isOnHold = false;
      this.notifySubscribers();
    }
  }

  // ✅ Handle call completion and determine outcome
  private async handleCallCompletion(call: any, providedDuration?: number): Promise<void> {
    if (!this.currentCallMetadata) return;

    // Use the provided duration (which is callState.duration from the timer)
    // This is the same value that's displayed in call controls
    const duration = providedDuration !== undefined ? providedDuration : this.callState.duration;
    
    let outcome: CallOutcome;

    // Determine outcome based on call state
    if (this.wasCallAnswered) {
      // Call was answered
      console.log('📞 Call was answered, duration:', duration, 'seconds', {
        startTime: this.startTime,
        metadataStartTime: this.currentCallMetadata?.startTime,
        callStateDuration: this.callState.duration
      });
      if (duration < 15) {
        // Short call - need user confirmation
        console.log('📞 Short call detected, requesting confirmation with duration:', duration);
        this.pendingCallData = {
          metadata: this.currentCallMetadata,
          duration,
          timestamp: new Date().toISOString(),
        };
        
        // Notify subscribers that confirmation is needed
        this.notifyNeedsConfirmation(this.pendingCallData);
        
        // DON'T send webhook yet, DON'T clear metadata yet
        return; // Exit early
      } else {
        // Long call - auto-confirm as answered
        outcome = 'answered';
      }
    } else {
      // Call was never answered
      const cause = call.cause || call.causeCode || '';
      
      if (cause === 'CALL_REJECTED' || cause === 'USER_BUSY') {
        outcome = 'declined';
      } else {
        outcome = 'no_answer';
      }
    }

    // Send webhook for auto-confirmed outcomes
    await this.sendWebhookForOutcome(outcome);
    
    // Clear metadata
    this.currentCallMetadata = null;
    this.wasCallAnswered = false;
  }

  // ✅ User confirms the outcome for short calls
  public async confirmCallOutcome(outcome: 'answered' | 'voicemail'): Promise<void> {
    if (!this.pendingCallData) return;
    
    // Send webhook with user's choice
    await this.sendWebhookForOutcome(outcome, this.pendingCallData);
    
    // Clear pending data
    this.pendingCallData = null;
    this.currentCallMetadata = null;
    this.wasCallAnswered = false;
  }

  // ✅ Helper to send webhook
  private async sendWebhookForOutcome(
    outcome: CallOutcome, 
    pendingData?: PendingCallConfirmation
  ): Promise<void> {
    const metadata = pendingData?.metadata || this.currentCallMetadata;
    const duration = pendingData?.duration ?? this.callState.duration;
    const timestamp = pendingData?.timestamp || new Date().toISOString();
    
    if (!metadata) return;

    const payload: CallCompletedPayload = {
      action: 'dial',
      outcome,
      clientId: metadata.clientId,
      displayName: metadata.displayName,
      company: metadata.company,
      phoneNumber: metadata.targetNumber,
      callerIdUsed: metadata.callerNumber,
      timestamp,
      duration,
      callId: metadata.callId,
    };

    try {
      await ApiService.sendCallCompletedWebhook(payload);
      console.log('✅ Webhook sent successfully:', payload);
    } catch (error) {
      console.error('❌ Failed to send webhook:', error);
      // Don't throw - just log and continue
    }
  }

  cleanup(): void {
    if (this.currentCall) {
      try { this.currentCall.hangup(); } catch {}
      this.currentCall = null;
    }
    if (this.client) {
      try { this.client.disconnect(); } catch {}
      this.client = null;
    }
    this.stopDurationTimer();
    this.resetCallState();
    this.callStatus = "idle";
    this.notifySubscribers();
    this.notifyRemoteStream(null);
  }

  private startDurationTimer(): void {
    this.stopDurationTimer();
    this.startTime = new Date();
    this.durationInterval = setInterval(() => {
      if (this.startTime && this.callState.isConnected) {
        this.callState.duration = Math.floor(
          (Date.now() - this.startTime.getTime()) / 1000
        );
        this.notifySubscribers();
      }
    }, 1000);
  }

  private stopDurationTimer(): void {
    // Calculate final duration before stopping the timer
    if (this.startTime) {
      this.callState.duration = Math.floor(
        (Date.now() - this.startTime.getTime()) / 1000
      );
    }
    
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
      this.durationInterval = null;
    }
  }

  private resetCallState(): void {
    this.callState = {
      isConnected: false,
      isRinging: false,
      isOnHold: false,
      isMuted: false,
      isSpeakerOn: false,
      duration: 0,
    };
    this.startTime = null;
    // Only clear if not waiting for confirmation
    if (!this.pendingCallData) {
      this.currentCallMetadata = null;
      this.wasCallAnswered = false;
    }
  }
}

// Export singleton
const telnyxService = new TelnyxService();
export default telnyxService;

/** React Hook wrapper */
export function useTelnyxReactService() {
  const client = useContext(TelnyxRTCContext);
  const notification = useNotification();

  useEffect(() => {
    if (!notification?.call) return;
    console.log("🔔 React hook notification:", notification.call.state);
  }, [notification]);

  return { client, notification };
}
