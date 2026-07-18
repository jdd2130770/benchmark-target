const express = require('express');
const router = express.Router();
const webhookService = require('../services/webhookService');
const { verifyToken, validateApiKey } = require('../middleware/auth');

router.post('/send', verifyToken, async (req, res) => {
  try {
    const { url, payload } = req.body;
    
    if (!url || !payload) {
      return res.status(400).json({ error: 'URL and payload required' });
    }
    
    const result = await webhookService.sendWebhook(url, payload);
    
    res.json({
      message: 'Webhook sent successfully',
      response: result
    });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook failed' });
  }
});

router.get('/fetch', verifyToken, async (req, res) => {
  try {
    const { endpoint } = req.query;
    
    if (!endpoint) {
      return res.status(400).json({ error: 'Endpoint required' });
    }
    
    const data = await webhookService.fetchExternalData(endpoint);
    
    res.json(data);
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ error: 'External fetch failed' });
  }
});

router.post('/notify', validateApiKey, async (req, res) => {
  try {
    const { partnerId, eventType, data } = req.body;
    
    if (!partnerId || !eventType) {
      return res.status(400).json({ error: 'Partner ID and event type required' });
    }
    
    const result = await webhookService.notifyPartner(partnerId, eventType, data);
    
    res.json({
      message: 'Partner notified',
      status: result.status
    });
  } catch (error) {
    console.error('Notification error:', error);
    res.status(500).json({ error: 'Partner notification failed' });
  }
});

router.post('/validate', verifyToken, async (req, res) => {
  try {
    const { url } = req.body;
    
    const isValid = webhookService.validateWebhookUrl(url);
    
    if (isValid) {
      const testPayload = { test: true, timestamp: Date.now() };
      const result = await webhookService.sendWebhook(url, testPayload);
      res.json({ valid: true, testResponse: result });
    } else {
      res.json({ valid: false, error: 'URL not in allowlist' });
    }
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Validation failed' });
  }
});

router.post('/batch', verifyToken, async (req, res) => {
  try {
    const { webhooks } = req.body;
    
    if (!Array.isArray(webhooks)) {
      return res.status(400).json({ error: 'Webhooks array required' });
    }
    
    const results = await webhookService.processWebhookQueue(webhooks);
    
    res.json({
      message: 'Batch processed',
      results: results
    });
  } catch (error) {
    console.error('Batch error:', error);
    res.status(500).json({ error: 'Batch processing failed' });
  }
});

router.post('/retry', verifyToken, async (req, res) => {
  try {
    const { url, payload, maxRetries } = req.body;
    
    const result = await webhookService.retryWebhook(url, payload, maxRetries);
    
    res.json({
      message: 'Webhook successful after retry',
      response: result
    });
  } catch (error) {
    console.error('Retry error:', error);
    res.status(500).json({ error: 'All retries failed' });
  }
});

module.exports = router;