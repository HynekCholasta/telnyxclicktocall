# Outbound Caller ID Setup Guide

## Overview

This feature allows you to configure multiple outbound phone numbers and switch between them when making calls. This is useful when you want to call leads from different numbers if they don't pick up.

## Configuration

### Step 1: Update your `.env` file

Add your outbound caller IDs to the `.env` file using the following format:

```env
REACT_APP_OUTBOUND_CALLER_IDS=+15551234567|Main Office,+15559876543|Sales Line,+15556667777|Support
```

**Format:** `number|label,number|label,...`

- Each entry consists of a phone number and a label separated by `|`
- Multiple entries are separated by commas
- The label is what will be displayed in the dropdown (e.g., "Main Office", "Sales Line")
- The phone number should be in E.164 format (e.g., +15551234567)

### Step 2: Restart your development server

After updating the `.env` file, restart your development server:

```bash
npm start
```

### Step 3: Rebuild for production

If deploying to production, rebuild the application:

```bash
npm run build
```

## Usage

### Switching Caller IDs

1. Open the application
2. In the **Call Controls** panel, you'll see a dropdown labeled "Call From"
3. Select the phone number you want to use as your outbound caller ID
4. Make your call - the selected number will be used as the caller ID

### During a Call

- The caller ID dropdown is **disabled** during an active call or while dialing
- You can only change the caller ID when no call is active
- After a call ends, you can switch to a different number and redial

### Use Case: Multiple Attempts

If a lead doesn't pick up:
1. End the current call attempt
2. Switch to a different outbound number using the dropdown
3. Click the call button again to try from the new number

## Fallback Behavior

If `REACT_APP_OUTBOUND_CALLER_IDS` is not configured, the system will fall back to using `REACT_APP_TELNYX_PHONE_NUMBER` as a single default number.

## Example Configuration

```env
# Multiple outbound numbers for different purposes
REACT_APP_OUTBOUND_CALLER_IDS=+12025551234|Washington Office,+13105559876|Los Angeles Office,+14155556789|San Francisco Office

# Fallback (optional)
REACT_APP_TELNYX_PHONE_NUMBER=+12025551234
```

## Technical Details

- The selected caller ID is passed to Telnyx WebRTC's `newCall()` method as both `callerNumber` and `callerName`
- The caller ID selection persists across multiple calls within the same session
- The first number in the list is automatically selected on app initialization

## Troubleshooting

### Caller ID not showing up
- Ensure your `.env` file is properly formatted
- Restart the development server after making changes
- Check the browser console for any errors

### Wrong number displayed on recipient's phone
- Verify that the phone numbers in your `.env` are registered with Telnyx
- Ensure the numbers are in E.164 format (+country code + number)
- Check Telnyx dashboard to confirm the numbers are active and properly configured

### Dropdown is empty
- Check that `REACT_APP_OUTBOUND_CALLER_IDS` is set in your `.env` file
- Verify the format is correct (number|label,number|label)
- Ensure there are no extra spaces or invalid characters

## Support

For issues related to caller ID display on the recipient's end, contact Telnyx support to verify your number configuration and caller ID settings.
