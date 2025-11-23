import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Phone, AlertCircle } from 'lucide-react';
import ErrorBoundary from './components/ErrorBoundary';
import CallControls from './components/CallControls';
import UserInfo from './components/UserInfo';
import LoadingSpinner from './components/LoadingSpinner';
import LoginPage from './components/LoginPage';
import CallScript from './components/CallScript';
import telnyxService from './services/telnyxService';
import apiService from './services/apiService';
import { CallState, CallStatus, PhoneNumber, UserInfo as UserInfoType, OutboundCallerId, PendingCallConfirmation } from './types';
import './App.css';
import { TelnyxRTCProvider } from '@telnyx/react-client';

const App: React.FC = () => {
  const [userInfo, setUserInfo] = useState<UserInfoType | null>(null);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);
  const [credential, setCredential] = useState<{ login_token: string; expires_at?: string } | null>(null);
  const [outboundCallerIds, setOutboundCallerIds] = useState<OutboundCallerId[]>([]);
  const [selectedCallerId, setSelectedCallerId] = useState<string | null>(null);
  const [callState, setCallState] = useState<CallState>({
    isConnected: false,
    isRinging: false,
    isOnHold: false,
    isMuted: false,
    isSpeakerOn: false,
    duration: 0,
  });
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [pendingCallData, setPendingCallData] = useState<PendingCallConfirmation | null>(null);

  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      setHasToken(true);
      setTimeout(() => initializeApp(token), 500);
    }
  }, []);

  const initializeApp = async (token: string) => {
    if (isInitializing) return;

    try {
      setIsInitializing(true);
      setIsLoading(true);
      setError(null);

      const data = await apiService.validateTokenAndGetJWT(token);

      // Set user info safely
      setUserInfo({
        id: data.id,
        clientId: data.clientId,
        displayName: data.displayName || data.name || '', // Use displayName from API service
        company: data.company,
        companyUrl: data.companyUrl,
        email: data.email,
        phoneMobile: data.phoneMobile ?? null,
        phoneDirect: data.phoneDirect ?? null,
        phoneOffice: data.phoneOffice ?? null,
        phoneNumbers: data.phoneNumbers, // Use the phoneNumbers array from apiService
      });

      // Use first phone number as selected
      const firstNumber = data.phoneNumbers.length > 0 ? data.phoneNumbers[0].number : null;
      setSelectedNumber(firstNumber);

      // Initialize outbound caller IDs from environment variable
      const callerIdsEnv = process.env.REACT_APP_OUTBOUND_CALLER_IDS;
      if (callerIdsEnv) {
        const callerIds = callerIdsEnv.split(',').map((entry, index) => {
          const parts = entry.trim().split('|');
          return {
            id: `caller-${index}`,
            label: parts[1] || `Number ${index + 1}`,
            number: parts[0]
          };
        });
        setOutboundCallerIds(callerIds);
        setSelectedCallerId(callerIds[0]?.number || null);
      } else {
        // Fallback to single number from env
        const defaultNumber = process.env.REACT_APP_TELNYX_PHONE_NUMBER;
        if (defaultNumber) {
          setOutboundCallerIds([{
            id: 'caller-0',
            label: 'Default Number',
            number: defaultNumber
          }]);
          setSelectedCallerId(defaultNumber);
        }
      }

      // Store JWT separately
      setCredential({ login_token: data.telnyxJwt });
      
      await telnyxService.initializeClient(data.telnyxJwt);

      setIsLoading(false);
    } catch (err) {
      console.error('Failed to initialize app:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize application');
      setIsLoading(false);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleLogin = (token: string) => {
    const newUrl = `${window.location.origin}${window.location.pathname}?token=${token}`;
    window.history.pushState({}, '', newUrl);
    setHasToken(true);
    initializeApp(token);
  };

  useEffect(() => {
    if (!hasToken) return;
    telnyxService.subscribeToCallState((state, status) => {
      setCallState(state);
      setCallStatus(status);
      
      // Reset isConnecting when call connects or ends
      if (status === 'connected' || status === 'ended' || status === 'error') {
        setIsConnecting(false);
      }
    });

    // Subscribe to confirmation requests
    const unsubscribeConfirmation = telnyxService.onNeedsConfirmation((data) => {
      setPendingCallData(data);
      setNeedsConfirmation(true);
    });

    return () => {
      unsubscribeConfirmation();
    };
  }, [hasToken]);

  useEffect(() => {
    if (!credential) return;
    const audioEl = remoteAudioRef.current;
    if (!audioEl) return;

    const unsubscribe = telnyxService.subscribeToRemoteStream((stream: MediaStream | null) => {
      if (stream) {
        audioEl.srcObject = stream;
        audioEl.volume = 1.0;
        audioEl.muted = false;
        audioEl.play().catch(err => {
          console.error('Audio playback failed:', err);
          // Try to enable audio on user interaction
          document.addEventListener('click', () => {
            audioEl.play().catch(e => console.error('Retry audio failed:', e));
          }, { once: true });
        });
      } else {
        audioEl.srcObject = null;
      }
    });

    return () => {
      unsubscribe?.();
      if (audioEl) audioEl.srcObject = null;
    };
  }, [credential]);

  const handleStartCall = useCallback(async () => {
    if (!selectedNumber || isConnecting || callState.isConnected) return;
    try {
      // Request microphone permissions first
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      setIsConnecting(true);
      setCallStatus('dialing');
      setError(null);

      console.log('Starting call to:', selectedNumber, 'from:', selectedCallerId);
      await telnyxService.startCall(
        selectedNumber, 
        selectedCallerId || undefined,
        userInfo ? {
          clientId: userInfo.clientId,
          displayName: userInfo.displayName,
          company: userInfo.company
        } : undefined
      );
      // Don't set isConnecting to false here - let the call state handle it
    } catch (err) {
      console.error('Failed to start call:', err);
      if (err instanceof Error && err.name === 'NotAllowedError') {
        setError('Microphone permission denied. Please allow microphone access and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to start call');
      }
      setCallStatus('error');
      setIsConnecting(false);
    }
  }, [selectedNumber, selectedCallerId, isConnecting, callState.isConnected]);

  const handleEndCall = useCallback(async () => {
    try {
      setIsConnecting(false); // Stop dialing immediately
      await telnyxService.endCall();
      setCallStatus('ended');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to end call');
    }
  }, []);

  const handleToggleMute = useCallback(async () => {
    try {
      await telnyxService.toggleMute();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to toggle mute');
    }
  }, []);

  const handleToggleSpeaker = useCallback(async () => {
    try {
      // speaker logic
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to toggle speaker');
    }
  }, []);

  const handleToggleHold = useCallback(async () => {
    try {
      if (callState.isOnHold) await telnyxService.resumeCall();
      else await telnyxService.holdCall();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to toggle hold');
    }
  }, [callState.isOnHold]);

  const handleRedial = useCallback(() => {
    setError(null);
    setCallStatus('idle');
    handleStartCall();
  }, [handleStartCall]);

  const handleRetry = useCallback(async () => {
    if (isInitializing) return;
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      telnyxService.cleanup();
      setError(null);
      setUserInfo(null);
      setSelectedNumber(null);
      setCallState({
        isConnected: false,
        isRinging: false,
        isOnHold: false,
        isMuted: false,
        isSpeakerOn: false,
        duration: 0,
      });
      setCallStatus('idle');
      await initializeApp(token);
    }
  }, [isInitializing]);

  const handleBackToLogin = useCallback(() => {
    setHasToken(false);
    setError(null);
    setUserInfo(null);
    setSelectedNumber(null);
    setCredential(null);
    setIsInitializing(false);
    setCallState({
      isConnected: false,
      isRinging: false,
      isOnHold: false,
      isMuted: false,
      isSpeakerOn: false,
      duration: 0,
    });
    setCallStatus('idle');
  }, []);

  const handleConfirmOutcome = useCallback(async (outcome: 'answered' | 'voicemail') => {
    await telnyxService.confirmCallOutcome(outcome);
    setNeedsConfirmation(false);
    setPendingCallData(null);
  }, []);

  // Format seconds into mm:ss or seconds string for display
  const formatDuration = useCallback((seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) return `${mins}:${secs.toString().padStart(2, '0')} (mm:ss)`;
    return `${secs} s`;
  }, []);

  useEffect(() => {
    return () => {
      if (hasToken) telnyxService.cleanup();
    };
  }, [hasToken]);

  if (!hasToken) return <LoginPage onLogin={handleLogin} />;
  if (isLoading) return <LoadingSpinner size="lg" text="Initializing your call..." />;
  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="card max-w-md text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Unable to Initialize</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="space-y-3">
            <button
              onClick={handleRetry}
              disabled={isInitializing}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isInitializing ? 'Retrying...' : 'Try Again'}
            </button>
            <button onClick={handleBackToLogin} className="btn-secondary w-full">
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );

  if (!credential) return <LoadingSpinner size="lg" text="Preparing call environment..." />;

  return (
    <ErrorBoundary>
      <TelnyxRTCProvider credential={credential}>
        <audio ref={remoteAudioRef} autoPlay playsInline />
        <div className="min-h-screen bg-gray-50 py-8 px-8">
          <div className="max-w-6xl mx-auto h-full flex flex-col">
            <div className="text-center mb-5">
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-1">
                Click to Call
              </h1>
              <p className="text-gray-600 text-base sm:text-lg">
                Kyra WebRTC calling solution
              </p>
            </div>

            <CallScript />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 flex-1 min-h-0">
              <div className="order-2 lg:order-1">
                {userInfo && (
                  <UserInfo
                    userInfo={userInfo}
                    selectedNumber={selectedNumber}
                    onNumberSelect={setSelectedNumber}
                  />
                )}
              </div>

              <div className="order-1 lg:order-2">
                <CallControls
                  targetNumber={selectedNumber || ''}
                  callState={callState}
                  callStatus={callStatus}
                  isConnecting={isConnecting}
                  outboundCallerIds={outboundCallerIds}
                  selectedCallerId={selectedCallerId}
                  onCallerIdSelect={setSelectedCallerId}
                  onStartCall={handleStartCall}
                  onEndCall={handleEndCall}
                  onToggleMute={handleToggleMute}
                  onToggleHold={handleToggleHold}
                  onToggleSpeaker={handleToggleSpeaker}
                  onRedial={handleRedial}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Confirmation Modal */}
        {needsConfirmation && pendingCallData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Quick Call Detected</h3>
              <p className="text-gray-600 mb-2">
                This call lasted less than 15 seconds.
              </p>
              <p className="text-gray-600 mb-6">
                Was this a real conversation or did it go to voicemail?
              </p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => handleConfirmOutcome('answered')}
                  className="flex-1 px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors duration-200"
                >
                  Real Call
                </button>
                
                <button 
                  onClick={() => handleConfirmOutcome('voicemail')}
                  className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors duration-200"
                >
                  Voicemail
                </button>
              </div>
            </div>
          </div>
        )}
      </TelnyxRTCProvider>
    </ErrorBoundary>
  );
};

export default App;
