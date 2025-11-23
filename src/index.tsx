import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

export interface CallState {
  isConnected: boolean;
  isRinging: boolean;
  isOnHold: boolean;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isConnecting: boolean;
  duration: number;
  startTime?: Date;
}

const originalStringify = JSON.stringify;

JSON.stringify = function (value, replacer?, space?) {
  const seen = new WeakSet();
  return originalStringify(
    value,
    function (key, val) {
      if (typeof val === "object" && val !== null) {
        if (seen.has(val)) return; // remove circular
        seen.add(val);
      }
      if (val instanceof HTMLAudioElement) {
        return "[HTMLAudioElement]"; // prevent Fiber dump
      }
      if (typeof replacer === "function") {
        return replacer.call(this, key, val);
      }
      return val;
    },
    space
  );
};


