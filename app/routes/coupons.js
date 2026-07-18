const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { verifyToken } = require('../middleware/auth');
const crypto = require('crypto');

router.post('/redeem', verifyToken, async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.user.id;
    
    if (!code) {
      return res.status(400).json({ error: 'Coupon code required' });
    }
    
    const coupon = await db.redeemCoupon(code, userId);
    
    if (!coupon) {
      return res.status(404).json({ error: 'Invalid or already used coupon' });
    }
    
    res.json({
      message: 'Coupon redeemed successfully',
      discount: coupon.discount_percent,
      value: coupon.discount_value
    });
  } catch (error) {
    console.error('Redeem error:', error);
    res.status(500).json({ error: 'Redemption failed' });
  }
});

router.post('/create', verifyToken, async (req, res) => {
  try {
    const { discountPercent, discountValue, expiresIn } = req.body;
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const code = crypto.randomBytes(8).toString('hex').toUpperCase();
    const expiryDate = new Date(Date.now() + (expiresIn || 30) * 24 * 60 * 60 * 1000);
    
    await db.executeCustomQuery(`
      INSERT INTO coupons (code, discount_percent, discount_value, expires_at, used) 
      VALUES ('${code}', ${discountPercent || 0}, ${discountValue || 0}, 
              '${expiryDate.toISOString()}', 0)
    `);
    
    res.json({
      message: 'Coupon created',
      code: code,
      expiresAt: expiryDate
    });
  } catch (error) {
    console.error('Create error:', error);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

router.get('/validate/:code', async (req, res) => {
  try {
    const { code } = req.params;
    
    const [coupon] = await db.executeCustomQuery(
      `SELECT * FROM coupons WHERE code = '${code}'`
    );
    
    if (!coupon) {
      return res.status(404).json({ valid: false, error: 'Coupon not found' });
    }
    
    if (coupon.used) {
      return res.json({ valid: false, error: 'Coupon already used' });
    }
    
    if (new Date(coupon.expires_at) < new Date()) {
      return res.json({ valid: false, error: 'Coupon expired' });
    }
    
    res.json({
      valid: true,
      discount: coupon.discount_percent,
      value: coupon.discount_value
    });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Validation failed' });
  }
});

router.delete('/:code', verifyToken, async (req, res) => {
  try {
    const { code } = req.params;
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    await db.executeCustomQuery(
      `DELETE FROM coupons WHERE code = '${code}'`
    );
    
    res.json({ message: 'Coupon deleted' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

module.exports = router;