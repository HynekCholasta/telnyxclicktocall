import { TelnyxJWTResponse, UserInfo, CallCompletedPayload } from '../types';

class ApiService {
  private baseUrl: string;
  private token: string | null = null;

  constructor() {
    this.baseUrl = process.env.REACT_APP_TELNYX_LOGIN_TOKEN_URL || "";
    if (!this.baseUrl) {
      console.error(
        "❌ Missing env variable: REACT_APP_TELNYX_LOGIN_TOKEN_URL. Did you define it in .env and restart the dev server?"
      );
    } else {
      console.log("✅ ApiService using baseUrl:", this.baseUrl);
    }
  }

  setTokenFromUrl(): void {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token');
    if (t) {
      this.token = t;
    }
  }

  getToken(): string | null {
    return this.token;
  }




  /**
   * Validate token with n8n backend and fetch Telnyx JWT
   * Returns: UserInfo & TelnyxJWTResponse
   */
  async validateTokenAndGetJWT(token: string): Promise<UserInfo & TelnyxJWTResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        throw new Error(`Token validation failed: ${response.status}`);
      }

      const data = await response.json();

      // Enhanced phone numbers builder with uncategorized support
      const buildPhoneNumbers = (item: any): { label: "mobile" | "direct" | "office" | "uncategorized"; number: string }[] => {
        const numbers: { label: "mobile" | "direct" | "office" | "uncategorized"; number: string }[] = [];
        
        // Add categorized phone numbers
        if (item.phoneMobile) numbers.push({ label: 'mobile', number: item.phoneMobile });
        if (item.phoneDirect) numbers.push({ label: 'direct', number: item.phoneDirect });
        if (item.phoneOffice) numbers.push({ label: 'office', number: item.phoneOffice });
        
        // Add uncategorized phone numbers from targetNumber field
        if (item.targetNumber && typeof item.targetNumber === 'string') {
          const targetNumbers = item.targetNumber.split(',').map((num: string) => num.trim()).filter(Boolean);
          targetNumbers.forEach((num: string) => {
            // Only add if not already in categorized numbers
            const alreadyExists = numbers.some(existing => existing.number === num);
            if (!alreadyExists) {
              numbers.push({ label: 'uncategorized', number: num });
            }
          });
        }
        
        return numbers;
      };

      const processItem = (item: any): UserInfo & TelnyxJWTResponse => {
        // Enhanced display name extraction from multiple possible fields
        const displayName = item.name || item['name'] || item.displayName || item['Display Name'] || '';
        
        const result: UserInfo & TelnyxJWTResponse = {
          id: item.id || undefined,
          clientId: item.clientId,
          displayName: displayName,
          company: item.company || undefined,
          companyUrl: item.companyUrl || undefined,
          email: item.email || undefined,
          phoneMobile: item.phoneMobile ?? null,
          phoneDirect: item.phoneDirect ?? null,
          phoneOffice: item.phoneOffice ?? null,
          phoneNumbers: buildPhoneNumbers(item),
          telnyxJwt: item['JWT token'],
          expiresAt: new Date(Date.now() + 3600000).toISOString(),
        };
        return result;
      };
      

      if (Array.isArray(data) && data.length > 0) {
        return processItem(data[0]);
      } else if (data.clientId && data['JWT token']) {
        return processItem(data);
      } else {
        throw new Error('Invalid response format from API');
      }
    } catch (error) {
      console.error('Error validating token or fetching Telnyx JWT:', error);
      throw error;
    }
  }

  async getCallHistory(clientId: string): Promise<any[]> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'getCallHistory',
          clientId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to get call history: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to fetch call history:', error);
      return [];
    }
  }

  /**
   * Send call completed webhook to Airtable/n8n
   * Uses REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK environment variable
   */
  async sendCallCompletedWebhook(payload: CallCompletedPayload): Promise<void> {
    const webhookUrl = process.env.REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK;
    
    if (!webhookUrl) {
      console.warn('⚠️ REACT_APP_AIRTABLE_CALL_DATA_WEBHOOK not configured, skipping webhook');
      return;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status} ${response.statusText}`);
      }

      console.log('✅ Call data webhook sent successfully');
    } catch (error) {
      console.error('❌ Failed to send call data webhook:', error);
      throw error;
    }
  }
}

export default new ApiService();
