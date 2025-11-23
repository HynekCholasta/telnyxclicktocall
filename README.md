# Click to Call - React Frontend

A modern, responsive React application for professional WebRTC calling powered by Telnyx. This frontend is designed to work seamlessly with an n8n backend for token management and call orchestration.

## 🚀 Features

- **Modern React 18** with TypeScript
- **Telnyx WebRTC Integration** for high-quality voice calls
- **Multiple Outbound Caller IDs** - Switch between different phone numbers for outbound calls
- **Responsive Design** with Tailwind CSS
- **Real-time Call Controls** (mute, speaker, hold, resume)
- **Token-based Authentication** via URL parameters
- **Error Handling** with graceful fallbacks
- **Call Duration Tracking** and statistics
- **Mobile-First Design** for all devices

## 🏗️ Architecture

```
Frontend (React) → n8n Backend → Telnyx API → WebRTC Call
     ↓
  S3 Static Hosting (AWS)
```

- **Frontend**: React app hosted on AWS S3
- **Backend**: n8n workflows for token management
- **Communication**: Telnyx WebRTC for voice calls
- **Security**: JWT tokens with short expiry

## 📋 Prerequisites

- Node.js 16+ and npm
- Telnyx account and API credentials
- n8n instance (self-hosted or cloud)
- AWS S3 bucket for hosting

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd click-to-call-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   REACT_APP_N8N_BASE_URL=https://your-workspace.n8n.cloud
   REACT_APP_TELNYX_LOGIN_TOKEN_URL=https://your-workspace.n8n.cloud/webhook/validate-token
   
   # Configure multiple outbound caller IDs (optional)
   REACT_APP_OUTBOUND_CALLER_IDS=+15551234567|Main Office,+15559876543|Sales Line
   
   # Or use a single fallback number
   REACT_APP_TELNYX_PHONE_NUMBER=+15551234567
   
   # Airtable Call Data Webhook (Required for call tracking)
   REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK=https://your-n8n-instance.com/webhook/airtable-call-data
   ```
   
   See `OUTBOUND_CALLER_ID_SETUP.md` for detailed configuration instructions.

4. **Start development server**
   ```bash
   npm start
   ```

## 🏗️ Build for Production

```bash
npm run build
```

The build output will be in the `build/` directory, ready for deployment to AWS S3.

## 🚀 Deployment to AWS S3

### Option 1: Manual Upload

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Create S3 bucket**
   - Enable static website hosting
   - Set bucket policy for public read access
   - Configure CORS if needed

3. **Upload build files**
   ```bash
   aws s3 sync build/ s3://your-bucket-name --delete
   ```

### Option 2: AWS CLI with CloudFront

1. **Deploy to S3**
   ```bash
   aws s3 sync build/ s3://your-bucket-name --delete
   ```

2. **Create CloudFront distribution**
   - Origin: S3 bucket
   - Enable HTTPS
   - Set default root object to `index.html`

3. **Update environment variable**
   ```env
   REACT_APP_N8N_BASE_URL=https://your-cloudfront-domain.com
   ```

## 🔧 Configuration

### n8n Backend Setup

The frontend expects these n8n webhook endpoints:

1. **Token Validation** (`/webhook/validate-token`)
   - Validates incoming tokens
   - Returns user information

2. **Telnyx JWT Generation** (`/webhook/get-webrtc-token`)
   - Generates Telnyx WebRTC JWT
   - Returns token for call initialization

3. **Airtable Call Data Webhook** (`/webhook/airtable-call-data`)
   - Receives call completion data
   - Updates Airtable with call outcomes
   - **Required** for call tracking functionality

### Call Tracking & Webhooks

The app automatically sends a webhook when each call completes with the following data:

```json
{
  "action": "dial",
  "outcome": "answered" | "voicemail" | "declined" | "no_answer",
  "clientId": "user_123",
  "displayName": "John Doe",
  "company": "Acme Corp",
  "phoneNumber": "+15551234567",
  "callerIdUsed": "+15559876543",
  "timestamp": "2025-11-09T14:30:00Z",
  "duration": 45,
  "callId": "call_xyz789"
}
```

**Outcome Detection Logic:**
- **answered**: Call lasted ≥10 seconds (real conversation)
- **voicemail**: Call lasted <10 seconds (user confirms via UI)
- **declined**: Call rejected by recipient
- **no_answer**: Call rang but wasn't picked up

**User Confirmation:**
For calls under 10 seconds, the app shows a modal asking the user to confirm if it was a real call or voicemail. This ensures accurate tracking.

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_N8N_BASE_URL` | n8n instance URL | `https://your-workspace.n8n.cloud` |

## 📱 Usage

### URL Structure

The application expects a token parameter in the URL:

```
https://your-s3-site.com/?token=<jwt-token>
```

### Call Flow

1. **User opens URL** with token parameter
2. **Frontend validates token** with n8n backend
3. **Gets Telnyx JWT** for WebRTC calls
4. **Initializes Telnyx client** with JWT
5. **User clicks call button** to start call
6. **Call controls** become available (mute, speaker, hold)
7. **Call ends** and statistics are logged

## 🎨 Customization

### Styling

The application uses Tailwind CSS with custom components:

- **Colors**: Primary, success, danger color schemes
- **Components**: Cards, buttons, inputs with consistent styling
- **Responsive**: Mobile-first design with breakpoint adjustments

### Components

- `CallControls`: Main call interface
- `UserInfo`: User and target number display
- `ErrorBoundary`: Error handling and recovery
- `LoadingSpinner`: Loading states

### Adding Features

1. **New Call Controls**: Extend `CallControls` component
2. **Additional UI**: Add components to `src/components/`
3. **API Integration**: Extend `apiService.ts`
4. **Styling**: Modify `tailwind.config.js` and `src/index.css`

## 🔒 Security Considerations

- **Token Expiry**: JWT tokens have short lifetimes
- **HTTPS Only**: Production deployment requires HTTPS
- **CORS Configuration**: Proper CORS setup in n8n
- **Input Validation**: All user inputs are validated

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch
```

## 📊 Performance

- **Bundle Size**: Optimized with React 18 features
- **Lazy Loading**: Components load on demand
- **Caching**: Static assets cached for performance
- **CDN**: CloudFront distribution for global access

## 🐛 Troubleshooting

### Common Issues

1. **Token Validation Fails**
   - Check n8n webhook configuration
   - Verify token format and expiry

2. **Telnyx Client Not Initializing**
   - Check JWT token validity
   - Verify Telnyx API credentials

3. **Call Controls Not Working**
   - Check WebRTC permissions
   - Verify microphone access

### Debug Mode

Enable debug logging in browser console:

```javascript
localStorage.setItem('debug', 'true');
```

## 📈 Monitoring

### Call Analytics

The application logs call events to n8n:

- Call start/end times
- Duration tracking
- Error logging
- User interaction events

### Performance Metrics

- Page load times
- Call connection latency
- Error rates
- User engagement

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:

- **Documentation**: Check this README
- **Issues**: Create GitHub issue
- **Email**: [your-email@domain.com]

## 🔄 Updates

### Version History

- **v1.0.0**: Initial release with basic calling functionality
- **v1.1.0**: Added call controls and error handling
- **v1.2.0**: Enhanced UI and mobile responsiveness

### Upcoming Features

- [ ] Call recording integration
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Custom branding options
- [ ] Integration with CRM systems

---

Built with ❤️ using React, TypeScript, and Tailwind CSS
