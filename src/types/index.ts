export interface CallState {
  isConnected: boolean;
  isRinging: boolean;
  isOnHold: boolean;
  isMuted: boolean;
  isSpeakerOn: boolean;
  duration: number;
  startTime?: Date;
}

export type PhoneNumberLabel = 'mobile' | 'direct' | 'office' | 'uncategorized';

export interface PhoneNumber {
  label: PhoneNumberLabel;
  number: string;
}

export interface OutboundCallerId {
  id: string;
  label: string;
  number: string;
}

export interface UserInfo {
  id?: string;
  clientId: string;
  displayName: string;
  company?: string;
  companyUrl?: string;
  email?: string;
  phoneNumbers: PhoneNumber[];
  phoneMobile?: string | null;
  phoneDirect?: string | null;
  phoneOffice?: string | null;
}

export interface TelnyxJWTResponse {
  id?: string;
  name?: string; // make it optional ✅
  clientId: string;
  company?: string;
  companyUrl?: string;
  email?: string;
  phoneMobile?: string | null;
  phoneDirect?: string | null;
  phoneOffice?: string | null;
  targetNumber?: string;
  telnyxJwt: string;
}





// Backend response interfaces
export interface ValidationResponse {
  success: boolean;
  user: UserInfo;
  message?: string;
}

export interface TelnyxJWTResponse {
  telnyxJwt: string;
  expiresAt: string;
}

export interface CallStats {
  duration: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  dropped: boolean;
}

export interface CallHistory {
  id: string;
  targetNumber: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  status: 'completed' | 'missed' | 'declined' | 'failed';
}

export type CallStatus = 'idle' | 'dialing' |'connecting' | 'connected' | 'ended' | 'error';

export type CallOutcome = 'answered' | 'voicemail' | 'declined' | 'no_answer';

export interface CallCompletedPayload {
  action: 'dial';
  outcome: CallOutcome;
  clientId: string;
  displayName: string;
  company?: string;
  phoneNumber: string;
  callerIdUsed: string;
  timestamp: string;
  duration: number;
  callId?: string;
}

export interface CallMetadata {
  targetNumber: string;
  callerNumber: string;
  clientId: string;
  displayName: string;
  company?: string;
  startTime: Date;
  wasAnswered: boolean;
  callId?: string;
}

export interface PendingCallConfirmation {
  metadata: CallMetadata;
  duration: number;
  timestamp: string;
}


