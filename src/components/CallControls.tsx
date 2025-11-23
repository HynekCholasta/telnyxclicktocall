import React from "react";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { CallState, CallStatus, OutboundCallerId } from "../types";
import apiService from "../services/apiService";

interface CallControlsProps {
  callState: CallState;
  callStatus: CallStatus;
  targetNumber: string;
  outboundCallerIds: OutboundCallerId[];
  selectedCallerId: string | null;
  onCallerIdSelect: (callerId: string) => void;
  onStartCall: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleHold: () => void;
  onRedial: () => void;
  isConnecting: boolean;
}

const CallControls: React.FC<CallControlsProps> = ({
  callState,
  callStatus,
  targetNumber,
  outboundCallerIds,
  selectedCallerId,
  onCallerIdSelect,
  onStartCall,
  onEndCall,
  onToggleMute,
  onToggleSpeaker,
  onToggleHold,
  onRedial,
  isConnecting,
}) => {
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const getStatusColor = () => {
    switch (callStatus) {
      case "connected":
        return "text-green-500";
      case "dialing":
      case "connecting":
        return "text-blue-500";
      case "error":
        return "text-red-500";
      default:
        return "text-gray-500";
    }
  };

  const getStatusText = () => {
    switch (callStatus) {
      case "idle":
        return "Ready to call";
      case "dialing":
        return "Dialing";
      case "connecting":
        return "Connecting...";
      case "connected":
        return "Connected";
      case "ended":
        return "Call ended";
      case "error":
        return "Call failed";
      default:
        return "Ready";
    }
  };

  const isCallActive =
    callStatus === "dialing" ||
    callStatus === "connecting" ||
    callStatus === "connected";


  return (
    <div className="bg-white rounded-lg shadow-md p-3 h-full flex flex-col max-w-sm mx-auto">
      {/* Outbound Caller ID Selector */}
      {outboundCallerIds.length > 0 && (
        <div className="mb-3">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Call From
          </label>
          <select
            value={selectedCallerId || ''}
            onChange={(e) => onCallerIdSelect(e.target.value)}
            disabled={callState.isConnected || isConnecting}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            {outboundCallerIds.map((callerId) => (
              <option key={callerId.id} value={callerId.number}>
                {callerId.label} - {callerId.number}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="text-center mb-4">
        {targetNumber && (
          <div className="mb-2">
            <div className="flex items-center justify-center mb-1">
              <div className={`w-3 h-3 rounded-full ${getStatusColor()}`}></div>
              <span className="text-xs font-medium text-gray-600 mx-2">
                {getStatusText()}
              </span>
              {isConnecting && (
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.6s'}}></div>
                </div>
              )}
            </div>
            <div className="text-lg font-bold text-gray-900">
              {targetNumber}
            </div>
          </div>
        )}
        
        
        {callState.isConnected && callState.duration > 0 && (
          <div className="text-sm text-gray-600">
            {formatDuration(callState.duration)}
          </div>
        )}
      </div>

      <div className="flex justify-center mb-3 flex-1 items-center">
        {callState.isConnected ? (
          <button
            onClick={onEndCall}
            className="w-14 h-14 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors duration-200 shadow-lg"
          >
            <PhoneOff className="w-7 h-7 text-white" />
          </button>
        ) : (
          <button
            onClick={isConnecting ? onEndCall : onStartCall}
            disabled={!targetNumber && !isConnecting}
            className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-colors duration-200 shadow-lg ${
              isConnecting 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed'
            }`}
            title={isConnecting ? "Stop Dialing" : "Start Call"}
          >
            {isConnecting ? (
              <>
                <PhoneOff className="w-7 h-7 text-white" />
                <div className="absolute inset-0 w-14 h-14 border-3 border-red-300 rounded-full animate-spin border-t-transparent"></div>
                <div className="absolute -inset-1 w-16 h-16 border-2 border-red-200 rounded-full animate-ping opacity-30"></div>
              </>
            ) : (
              <Phone className="w-7 h-7 text-white" />
            )}
          </button>
        )}
      </div>

      {callState.isConnected && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onToggleMute}
            className={`p-2 rounded-lg flex flex-col items-center space-y-1 transition-colors duration-200 ${
              callState.isMuted
                ? 'bg-red-100 text-red-700 border border-red-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
            }`}
          >
            {callState.isMuted ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
            <span className="text-xs">{callState.isMuted ? 'Unmute' : 'Mute'}</span>
          </button>


          <button
            onClick={onToggleHold}
            className={`p-2 rounded-lg flex flex-col items-center space-y-1 transition-colors duration-200 ${
              callState.isOnHold
                ? 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
            }`}
          >
            <Pause className="w-4 h-4" />
            <span className="text-xs">{callState.isOnHold ? 'Resume' : 'Hold'}</span>
          </button>
        </div>
      )}

      {!callState.isConnected && targetNumber && (
        <div className="mt-2">
          <button
            onClick={onRedial}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center justify-center space-x-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Redial</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default CallControls;
