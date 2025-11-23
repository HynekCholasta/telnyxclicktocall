import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

// Mock the services to avoid actual API calls during testing
jest.mock('./services/telnyxService', () => ({
  __esModule: true,
  default: {
    initializeClient: jest.fn(),
    cleanup: jest.fn(),
    getCallState: jest.fn(() => ({
      isConnected: false,
      isRinging: false,
      isOnHold: false,
      isMuted: false,
      isSpeakerOn: false,
      duration: 0,
    })),
  },
}));

jest.mock('./services/apiService', () => ({
  __esModule: true,
  default: {
    validateToken: jest.fn(),
    getTelnyxJWT: jest.fn(),
    logCallEvent: jest.fn(),
  },
}));

// Mock URLSearchParams for testing
Object.defineProperty(window, 'location', {
  value: {
    search: '?token=test-token',
  },
  writable: true,
});

describe('App Component', () => {
  test('renders loading state initially', () => {
    render(<App />);
    expect(screen.getByText(/Initializing your call/i)).toBeInTheDocument();
  });

  test('renders error state when no token provided', () => {
    // Mock no token scenario
    Object.defineProperty(window, 'location', {
      value: { search: '' },
      writable: true,
    });

    render(<App />);
    expect(screen.getByText(/No token provided/i)).toBeInTheDocument();
  });
});
