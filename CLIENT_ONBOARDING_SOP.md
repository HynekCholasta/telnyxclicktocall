# Client Onboarding SOP - Click-to-Call Application

## Overview
This Standard Operating Procedure (SOP) outlines the complete process for onboarding a new client to the Click-to-Call application, including Telnyx setup, n8n backend configuration, and Netlify deployment.

---

## Prerequisites Checklist

Before starting the onboarding process, ensure you have:

- [ ] Client's phone numbers (in E.164 format: +1234567890)
- [ ] Access to Telnyx account
- [ ] Access to n8n instance
- [ ] Access to Netlify account
- [ ] Node.js 16+ installed locally
- [ ] Git repository access

---

## Phase 1: Telnyx Setup

### 1.1 Create Telnyx Profile for Client

1. **Log into Telnyx Portal**
   - Navigate to [https://portal.telnyx.com](https://portal.telnyx.com)
   - Log in with your credentials

2. **Set Up New Profile**
   - Create a new profile/sub-account for the client (if using multi-tenant setup)
   - Or use existing profile and purchase new numbers

3. **Purchase Phone Numbers**
   - Navigate to **Numbers** → **Buy Numbers**
   - Search for and purchase the required phone numbers
   - Ensure numbers support **Voice** capabilities
   - Note down all purchased numbers in E.164 format

4. **Configure SIP Connection**
   - Navigate to **Voice** → **SIP Connections**
   - Create a new SIP Connection or use existing one
   - Enable **WebRTC** on the SIP connection
   - **Important**: Copy the `connection_id` - you'll need this for n8n configuration
   - Format: `connection_id` looks like `1234567890`

5. **Assign Numbers to SIP Connection**
   - Go to **Numbers** → **My Numbers**
   - Select each purchased number
   - Assign to the SIP Connection created above
   - Verify all numbers are properly assigned

### 1.2 Generate Telnyx API Credentials

1. Navigate to **API Keys** in Telnyx Portal
2. Create a new API key (or use existing)
3. **Important**: Copy and securely store:
   - API Key (v2)
   - API Secret (if applicable)

---

## Phase 2: n8n Backend Configuration

### 2.1 Locate the Workflow

1. **Log into n8n instance**
   - Navigate to your n8n workspace

2. **Find the Workflow**
   - Locate the workflow named: **"Token Validator + Telnyx JWT"**
   - Open the workflow for editing

### 2.2 Configure Telnyx Connection

1. **Locate HTTP Request Node**
   - Find the node labeled **"HTTP Request"** in the workflow
   - This node handles Telnyx JWT token generation

2. **Update Connection ID**
   - In the HTTP Request node settings
   - Find the field for `connection_id`
   - Replace with the SIP Connection ID from Telnyx (from Phase 1, Step 1.1.4)
   - Example: `1234567890`

3. **Verify API Credentials**
   - Ensure Telnyx API credentials are properly configured in n8n
   - Check that the credentials are active and have proper permissions

### 2.3 Test Webhook Endpoints

1. **Activate the Workflow**
   - Click **Activate** to enable the workflow

2. **Note Webhook URLs**
   - Copy the following webhook URLs (they should be in format):
     - Token Validation: `https://your-n8n-instance.com/webhook/validate-token`
     - Telnyx JWT: `https://your-n8n-instance.com/webhook/get-webrtc-token`

3. **Test Endpoints** (Optional)
   - Use Postman or curl to test webhook responses
   - Ensure they return proper responses

---

## Phase 3: Frontend Configuration

### 3.1 Clone and Setup Repository

1. **Clone the repository** (if not already done)
   ```bash
   git clone <repository-url>
   cd click-to-call-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

### 3.2 Configure Environment Variables

1. **Create `.env` file**
   - Copy the example file:
     ```bash
     cp env.example .env
     ```

2. **Update `.env` with Client Information**
   
   Open `.env` and configure the following:

   ```env
   # n8n Backend Configuration
   REACT_APP_N8N_BASE_URL=https://your-n8n-instance.com
   
   # Token validation endpoint
   REACT_APP_TELNYX_LOGIN_TOKEN_URL=https://your-n8n-instance.com/webhook/validate-token
   
   # Client's Outbound Caller IDs
   # Format: +1234567890|Label Name,+0987654321|Another Label
   REACT_APP_OUTBOUND_CALLER_IDS=+15551234567|Main Office,+15559876543|Sales Line
   
   # Fallback single number (optional)
   REACT_APP_TELNYX_PHONE_NUMBER=+15551234567
   ```

3. **Configure Multiple Caller IDs**
   - Use the format: `number|label,number|label`
   - Each phone number should be in E.164 format (+country code + number)
   - Labels should be descriptive (e.g., "Main Office", "Sales Line", "Support")
   - Separate multiple entries with commas
   - Example:
     ```
     REACT_APP_OUTBOUND_CALLER_IDS=+12025551234|Washington Office,+13105559876|LA Office,+14155556789|SF Office
     ```

### 3.3 Test Locally

1. **Start development server**
   ```bash
   npm start
   ```

2. **Verify Configuration**
   - Application should open at `http://localhost:3000`
   - Check browser console for any errors
   - Verify caller ID dropdown shows all configured numbers

---

## Phase 4: Build and Deployment to Netlify

### 4.1 Build the Application

1. **Create production build**
   ```bash
   npm run build
   ```

2. **Verify build output**
   - Check that `build/` directory is created
   - Verify no build errors in console
   - Build should complete successfully

### 4.2 Deploy to Netlify

#### Option A: Manual Deployment (Drag & Drop)

1. **Log into Netlify**
   - Navigate to [https://app.netlify.com](https://app.netlify.com)
   - Log in with your credentials

2. **Create New Site**
   - Click **"Add new site"** → **"Deploy manually"**
   - Or go to **Sites** → **"Add new site"**

3. **Upload Build Folder**
   - Drag and drop the entire `build/` folder into Netlify
   - Wait for upload and deployment to complete
   - Netlify will automatically process and deploy the files

4. **Note the Site URL**
   - Copy the generated URL (e.g., `https://random-name-123.netlify.app`)
   - This is your application URL

#### Option B: Netlify CLI Deployment

1. **Install Netlify CLI** (if not already installed)
   ```bash
   npm install -g netlify-cli
   ```

2. **Login to Netlify**
   ```bash
   netlify login
   ```

3. **Deploy the build**
   ```bash
   netlify deploy --prod --dir=build
   ```

4. **Follow prompts**
   - Select or create a new site
   - Confirm deployment
   - Note the production URL

### 4.3 Configure Custom Domain (Optional)

1. **In Netlify Dashboard**
   - Go to **Site settings** → **Domain management**
   - Click **"Add custom domain"**
   - Enter client's custom domain
   - Follow DNS configuration instructions

2. **Enable HTTPS**
   - Netlify automatically provisions SSL certificate
   - Verify HTTPS is enabled (should be automatic)

### 4.4 Configure Environment Variables in Netlify

**Important**: If you need to change environment variables after deployment:

1. Go to **Site settings** → **Environment variables**
2. Add the same variables from your `.env` file:
   - `REACT_APP_N8N_BASE_URL`
   - `REACT_APP_TELNYX_LOGIN_TOKEN_URL`
   - `REACT_APP_OUTBOUND_CALLER_IDS`
   - `REACT_APP_TELNYX_PHONE_NUMBER`
3. **Trigger Redeploy** after adding variables:
   - Go to **Deploys** → **Trigger deploy** → **Deploy site**

---

## Phase 5: Testing & Quality Assurance

### 5.1 Functional Testing

1. **Access the Application**
   - Open the Netlify URL in a browser
   - Verify the page loads without errors

2. **Test Call Functionality**
   - Enter a test phone number
   - Select a caller ID from the dropdown
   - Click the call button
   - **Verify stable connection** is established
   - Test call quality and audio clarity

3. **Test Call Controls**
   - Test **Mute** button (mute/unmute)
   - Test **Speaker** button (if applicable)
   - Test **Hold** button (hold/resume)
   - Test **End Call** button

4. **Test Multiple Caller IDs**
   - End the call
   - Switch to a different caller ID in the dropdown
   - Make another test call
   - Verify the correct caller ID is displayed on recipient's phone

### 5.2 Connection Stability Test

1. **Make a test call to a known number**
2. **Check for**:
   - Clear audio quality (no crackling or dropouts)
   - Stable connection (no disconnections)
   - Low latency (minimal delay)
   - Proper call duration tracking

3. **Test on Multiple Devices**
   - Desktop browser (Chrome, Firefox, Safari)
   - Mobile browser (iOS Safari, Android Chrome)
   - Verify responsive design works properly

### 5.3 Error Handling Test

1. **Test invalid phone numbers**
   - Verify proper error messages
2. **Test with no microphone permission**
   - Verify permission request appears
3. **Test network interruption** (optional)
   - Verify graceful error handling

---

## Phase 6: Client Handoff

### 6.1 Prepare Documentation

1. **Create Client Access Document** with:
   - Netlify site URL
   - Login credentials (if applicable)
   - List of configured caller IDs
   - Support contact information

2. **Provide User Guide**
   - How to access the application
   - How to make calls
   - How to switch between caller IDs
   - Troubleshooting common issues

### 6.2 Client Training

1. **Schedule training session** with client
2. **Demonstrate**:
   - How to access the application
   - How to make calls
   - How to use call controls
   - How to switch caller IDs
3. **Answer questions** and address concerns

### 6.3 Post-Deployment Monitoring

1. **Monitor for first 24-48 hours**
   - Check for any errors or issues
   - Monitor call quality and stability
   - Be available for immediate support

2. **Schedule follow-up**
   - Check in after 1 week
   - Gather feedback
   - Address any issues or feature requests

---

## Alternative Deployment: AWS S3 (Optional)

If client prefers AWS S3 hosting instead of Netlify:

### AWS S3 Deployment Steps

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Create S3 bucket**
   - Log into AWS Console
   - Navigate to S3
   - Create new bucket with unique name
   - Enable **Static website hosting**
   - Set index document to `index.html`
   - Set error document to `index.html`

3. **Configure bucket policy**
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "PublicReadGetObject",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::your-bucket-name/*"
       }
     ]
   }
   ```

4. **Upload build files**
   ```bash
   aws s3 sync build/ s3://your-bucket-name --delete
   ```

5. **Optional: CloudFront CDN**
   - Create CloudFront distribution
   - Set origin to S3 bucket
   - Enable HTTPS
   - Configure custom domain (if needed)

6. **Note the URL**
   - S3 website URL: `http://your-bucket-name.s3-website-region.amazonaws.com`
   - Or CloudFront URL: `https://d123456.cloudfront.net`

---

## Troubleshooting Guide

### Issue: Calls not connecting

**Solutions:**
- Verify SIP connection is active in Telnyx
- Check that numbers are assigned to correct SIP connection
- Verify `connection_id` is correct in n8n workflow
- Check browser console for WebRTC errors
- Ensure microphone permissions are granted

### Issue: Wrong caller ID displayed

**Solutions:**
- Verify numbers are in E.164 format in `.env`
- Check that numbers are registered and active in Telnyx
- Verify numbers are assigned to the SIP connection
- Rebuild and redeploy application after `.env` changes

### Issue: Token validation fails

**Solutions:**
- Verify n8n workflow is active
- Check webhook URLs are correct in `.env`
- Test webhook endpoints directly
- Verify n8n credentials are valid

### Issue: Build fails

**Solutions:**
- Run `npm install` to ensure all dependencies are installed
- Check for syntax errors in code
- Verify `.env` file is properly formatted
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`

### Issue: Application not loading on Netlify

**Solutions:**
- Check Netlify deploy logs for errors
- Verify `build/` folder was uploaded correctly
- Check browser console for errors
- Ensure environment variables are set in Netlify (if needed)

---

## Maintenance & Updates

### Regular Maintenance Tasks

1. **Monthly**:
   - Review call logs and analytics
   - Check for any errors or issues
   - Verify all numbers are active in Telnyx

2. **Quarterly**:
   - Update dependencies: `npm update`
   - Review and optimize costs
   - Gather client feedback

3. **As Needed**:
   - Add/remove caller IDs
   - Update branding or styling
   - Deploy new features or fixes

### Updating Caller IDs

1. Update `.env` file with new numbers
2. Rebuild application: `npm run build`
3. Redeploy to Netlify (drag & drop `build/` folder or use CLI)
4. Test new numbers

---

## Support & Escalation

### Level 1: Common Issues
- Refer to Troubleshooting Guide above
- Check browser console for errors
- Verify configuration settings

### Level 2: Technical Issues
- Check n8n workflow logs
- Review Telnyx portal for connection issues
- Verify API credentials and permissions

### Level 3: Critical Issues
- Contact Telnyx support for carrier-level issues
- Escalate to development team for code issues
- Check for service outages or maintenance

---

## Appendix

### A. Required Information Checklist

Before starting onboarding, collect:

- [ ] Client name and contact information
- [ ] Phone numbers to configure (with labels)
- [ ] Preferred deployment domain (if custom)
- [ ] Any branding requirements
- [ ] Expected call volume
- [ ] Go-live date

### B. Useful Links

- **Telnyx Portal**: https://portal.telnyx.com
- **Telnyx Documentation**: https://developers.telnyx.com
- **Netlify Dashboard**: https://app.netlify.com
- **n8n Documentation**: https://docs.n8n.io
- **Project Repository**: [Insert your repo URL]

### C. Contact Information

- **Technical Support**: [Your email]
- **Emergency Contact**: [Your phone]
- **Telnyx Support**: support@telnyx.com
- **Netlify Support**: support@netlify.com

---

## Document Version

- **Version**: 1.0
- **Last Updated**: November 2025
- **Author**: [Your Name]
- **Next Review Date**: [Date]

---

**End of SOP**
