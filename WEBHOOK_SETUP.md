# Webhook Setup Guide - Call Tracking to Airtable

This guide explains how to set up the call tracking webhook that sends call data to Airtable via n8n.

## Overview

When a call completes, the app automatically sends a webhook with call outcome data. This allows you to:
- Track dial attempts per contact
- Record call outcomes (answered, voicemail, declined, no answer)
- Update "last contacted" timestamps
- Build call analytics and reporting

## Webhook Flow

```
User makes call → Call completes → App determines outcome → Webhook sent → n8n processes → Airtable updated
```

## Webhook Payload

The app sends this JSON payload to your webhook URL:

```json
{
  "action": "dial",
  "outcome": "answered",
  "clientId": "client_abc123",
  "displayName": "John Doe",
  "company": "Acme Corp",
  "phoneNumber": "+15551234567",
  "callerIdUsed": "+15559876543",
  "timestamp": "2025-11-09T14:30:00Z",
  "duration": 45,
  "callId": "call_xyz789"
}
```

### Payload Fields

| Field | Type | Description |
|-------|------|-------------|
| `action` | string | Always "dial" |
| `outcome` | string | "answered", "voicemail", "declined", or "no_answer" |
| `clientId` | string | Unique identifier for the user making the call |
| `displayName` | string | Name of the user making the call |
| `company` | string | Company name (optional) |
| `phoneNumber` | string | Phone number that was dialed |
| `callerIdUsed` | string | Outbound caller ID used for the call |
| `timestamp` | string | ISO 8601 timestamp when call started |
| `duration` | number | Call duration in seconds |
| `callId` | string | Telnyx call ID (optional) |

## Outcome Detection Logic

### Answered
- Call reached "answered" state
- Duration ≥ 10 seconds
- Automatically classified as real conversation

### Voicemail
- Call reached "answered" state
- Duration < 10 seconds
- **User confirms** via UI modal

### Declined
- Call never reached "answered" state
- Telnyx cause code: "CALL_REJECTED" or "USER_BUSY"
- Automatically classified

### No Answer
- Call never reached "answered" state
- Any other cause code
- Automatically classified

## User Confirmation Modal

For short calls (< 10 seconds), the app shows a modal:

```
┌─────────────────────────────────────┐
│   Quick Call Detected               │
│                                     │
│   This call lasted 8 seconds.       │
│   Was this a real conversation      │
│   or did it go to voicemail?        │
│                                     │
│   [Real Call]  [Voicemail]          │
└─────────────────────────────────────┘
```

The webhook is **only sent after** the user makes their selection.

## n8n Workflow Setup

### Step 1: Create Webhook Node

1. Add a **Webhook** node to your n8n workflow
2. Set HTTP Method to **POST**
3. Set Path to `/webhook/airtable-call-data`
4. Authentication: None (or add your preferred auth)
5. Copy the webhook URL

### Step 2: Add Airtable Node

1. Add an **Airtable** node after the webhook
2. Operation: **Update** (or **Create** if record doesn't exist)
3. Map fields from webhook payload:

```javascript
// Example field mappings
{
  "Phone Number": "{{ $json.phoneNumber }}",
  "Client ID": "{{ $json.clientId }}",
  "Last Outcome": "{{ $json.outcome }}",
  "Last Contacted": "{{ $json.timestamp }}",
  "Last Caller ID": "{{ $json.callerIdUsed }}",
  "Last Duration": "{{ $json.duration }}"
}
```

### Step 3: Increment Dial Count

Add a **Code** node to increment the dial count:

```javascript
// Get current dial count from Airtable
const currentCount = $input.first().json.dialCount || 0;

// Increment by 1
const newCount = currentCount + 1;

return {
  json: {
    dialCount: newCount
  }
};
```

### Step 4: Conditional Logic (Optional)

Add an **IF** node to handle different outcomes:

```javascript
// Example: Send notification if call was declined
if ($json.outcome === 'declined') {
  // Trigger notification workflow
  // Or update a "needs follow-up" field
}
```

## Airtable Schema

Recommended Airtable table structure:

| Field Name | Field Type | Description |
|------------|------------|-------------|
| Phone Number | Phone | Primary key |
| Client ID | Single line text | User who made the call |
| Display Name | Single line text | User's name |
| Company | Single line text | User's company |
| Dial Count | Number | Total number of dial attempts |
| Last Outcome | Single select | answered, voicemail, declined, no_answer |
| Last Contacted | Date | Timestamp of last call |
| Last Caller ID | Phone | Outbound caller ID used |
| Last Duration | Number | Duration in seconds |
| First Contacted | Date | Timestamp of first call |
| Notes | Long text | Additional notes |

### Single Select Options for "Last Outcome"

- answered (Green)
- voicemail (Blue)
- declined (Red)
- no_answer (Yellow)

## Environment Variable Setup

Add this to your `.env` file:

```env
REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK=https://your-n8n-instance.com/webhook/airtable-call-data
```

**Important:** Restart your dev server after adding the environment variable!

```bash
npm start
```

## Testing the Webhook

### 1. Test with a Real Call

1. Make a call from the app
2. Let it ring and hang up (should be "no_answer")
3. Check n8n execution logs
4. Verify Airtable was updated

### 2. Test with Different Outcomes

- **Answered**: Talk for 15+ seconds
- **Voicemail**: Answer and hang up in < 10 seconds, select "Voicemail"
- **Declined**: Have someone decline the call
- **No Answer**: Let it ring without answering

### 3. Check Webhook Logs

In your browser console, you should see:

```
✅ Webhook sent successfully: {action: "dial", outcome: "answered", ...}
```

Or if webhook fails:

```
❌ Failed to send webhook: Error: Webhook failed: 404
```

## Troubleshooting

### Webhook Not Sending

**Check:**
1. Is `REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK` set in `.env`?
2. Did you restart the dev server after adding it?
3. Check browser console for errors

**Solution:**
```bash
# Verify environment variable is loaded
console.log(process.env.REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK)
```

### Webhook Sending But n8n Not Receiving

**Check:**
1. Is the webhook URL correct?
2. Is n8n workflow activated?
3. Check n8n execution logs for errors

**Solution:**
Test the webhook manually with curl:

```bash
curl -X POST https://your-n8n-instance.com/webhook/airtable-call-data \
  -H "Content-Type: application/json" \
  -d '{
    "action": "dial",
    "outcome": "answered",
    "clientId": "test_123",
    "phoneNumber": "+15551234567",
    "callerIdUsed": "+15559876543",
    "timestamp": "2025-11-09T14:30:00Z",
    "duration": 45
  }'
```

### Airtable Not Updating

**Check:**
1. Are field names in n8n matching Airtable exactly?
2. Is the Airtable base and table correct?
3. Does the Airtable API key have write permissions?

**Solution:**
Check n8n node output to see what data is being sent to Airtable.

### Confirmation Modal Not Showing

**Check:**
1. Is the call duration < 10 seconds?
2. Did the call reach "answered" state?
3. Check browser console for errors

**Solution:**
The modal only shows for calls that were answered but lasted < 10 seconds.

## Advanced Configuration

### Custom Duration Threshold

To change the 10-second threshold for voicemail detection, modify `telnyxService.ts`:

```typescript
// Line ~251
if (duration < 10) {  // Change this value
  // Short call - need user confirmation
```

### Skip Confirmation Modal

If you want to auto-classify short calls as voicemail without user confirmation:

```typescript
// In handleCallCompletion method
if (duration < 10) {
  outcome = 'voicemail';  // Auto-classify
  // Remove the confirmation logic
}
```

### Add Retry Logic

To retry failed webhooks, modify `apiService.ts`:

```typescript
async sendCallCompletedWebhook(payload: CallCompletedPayload): Promise<void> {
  const maxRetries = 3;
  let attempt = 0;
  
  while (attempt < maxRetries) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      
      if (response.ok) return; // Success
      
    } catch (error) {
      attempt++;
      if (attempt >= maxRetries) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}
```

## Security Considerations

### Webhook Authentication

Add authentication to your n8n webhook:

1. **Header Auth**:
```typescript
const response = await fetch(webhookUrl, {
  method: 'POST',
  headers: { 
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_SECRET_TOKEN'
  },
  body: JSON.stringify(payload),
});
```

2. **Query Parameter**:
```env
REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK=https://your-n8n.com/webhook/airtable-call-data?token=SECRET
```

### Data Privacy

- Webhook data includes phone numbers and user information
- Use HTTPS for all webhook URLs
- Consider encrypting sensitive fields
- Implement proper access controls in Airtable

## Analytics & Reporting

With call data in Airtable, you can build:

### Dial Success Rate
```
Answered Calls / Total Calls × 100
```

### Average Call Duration
```
SUM(Duration) / COUNT(Calls where outcome = 'answered')
```

### Contact Frequency
```
COUNT(Calls) grouped by Phone Number
```

### Outcome Distribution
```
COUNT(Calls) grouped by Outcome
```

## Next Steps

1. ✅ Set up the webhook in n8n
2. ✅ Configure Airtable table
3. ✅ Add environment variable
4. ✅ Test with real calls
5. ✅ Build analytics dashboard
6. ✅ Set up notifications for important outcomes

---

**Need Help?**
- Check n8n execution logs
- Review browser console for errors
- Test webhook with curl
- Verify Airtable permissions
