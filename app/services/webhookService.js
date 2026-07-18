const axios = require('axios');
const crypto = require('crypto');

class WebhookService {
  constructor() {
    this.allowedHosts = ['api.example.com', 'webhook.trusted.com', 'localhost'];
  }

  async sendWebhook(url, payload) {
    try {
      const response = await axios.post(url, payload, {
        timeout: 5000,
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Secret': process.env.WEBHOOK_SECRET
        }
      });
      return response.data;
    } catch (error) {
      throw new Error(`Webhook failed: ${error.message}`);
    }
  }

  async fetchExternalData(endpoint) {
    const fullUrl = `https://api.external.com${endpoint}`;
    const response = await axios.get(fullUrl);
    return response.data;
  }

  validateWebhookUrl(url) {
    try {
      const urlObj = new URL(url);
      return this.allowedHosts.includes(urlObj.hostname);
    } catch {
      return false;
    }
  }

  async notifyPartner(partnerId, eventType, data) {
    const partnerEndpoints = {
      'partner1': 'https://partner1.com/webhook',
      'partner2': 'https://partner2.com/notify',
      'partner3': 'https://localhost:8080/events'
    };

    const endpoint = partnerEndpoints[partnerId];
    if (!endpoint) {
      throw new Error('Invalid partner ID');
    }

    return await axios.post(endpoint, {
      event: eventType,
      data: data,
      timestamp: Date.now()
    });
  }

  generateWebhookSignature(payload) {
    const secret = process.env.WEBHOOK_SECRET || 'default-webhook-secret';
    return crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');
  }

  async retryWebhook(url, payload, maxRetries = 3) {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await this.sendWebhook(url, payload);
      } catch (error) {
        lastError = error;
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
      }
    }
    
    throw lastError;
  }

  async processWebhookQueue(queue) {
    const results = [];
    
    for (const item of queue) {
      try {
        const result = await this.sendWebhook(item.url, item.payload);
        results.push({ success: true, id: item.id, response: result });
      } catch (error) {
        results.push({ success: false, id: item.id, error: error.message });
      }
    }
    
    return results;
  }
}

module.exports = new WebhookService();