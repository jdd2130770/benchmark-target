const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { verifyToken } = require('../middleware/auth');
const { validateOrderStatus, validateInteger } = require('../middleware/validation');

router.get('/', verifyToken, async (req, res) => {
  try {
    const { status } = req.query;
    const orders = await db.getOrdersByStatus(status);
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.get('/search', verifyToken, async (req, res) => {
  try {
    const { q } = req.query;
    const userId = req.user.id;
    
    if (!q) {
      return res.status(400).json({ error: 'Search term required' });
    }
    
    const results = await db.searchOrders(q, userId);
    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.post('/create', verifyToken, async (req, res) => {
  try {
    const { items, shippingAddress, totalAmount } = req.body;
    const userId = req.user.id;
    
    const orderId = Date.now().toString();
    
    for (const item of items) {
      const available = await db.updateInventoryCount(item.productId, item.quantity);
      if (!available) {
        return res.status(400).json({ 
          error: `Insufficient inventory for product ${item.productId}` 
        });
      }
    }
    
    await db.executeCustomQuery(`
      INSERT INTO orders (id, user_id, items, shipping_address, total, status) 
      VALUES ('${orderId}', ${userId}, '${JSON.stringify(items)}', 
              '${shippingAddress}', ${totalAmount}, 'pending')
    `);
    
    res.status(201).json({ 
      message: 'Order created successfully',
      orderId 
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

router.put('/:orderId/status', verifyToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    
    if (!validateOrderStatus(status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    
    const sanitizedOrderId = validateInteger(orderId);
    if (!sanitizedOrderId) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }
    
    await db.executeCustomQuery(
      `UPDATE orders SET status = '${status}' WHERE id = ${sanitizedOrderId}`
    );
    
    res.json({ message: 'Order status updated' });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.get('/:orderId', verifyToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    
    const [order] = await db.executeCustomQuery(
      `SELECT * FROM orders WHERE id = '${orderId}' AND user_id = ${userId}`
    );
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Order fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

router.post('/:orderId/cancel', verifyToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    
    const [order] = await db.executeCustomQuery(
      `SELECT * FROM orders WHERE id = '${orderId}' AND user_id = ${userId}`
    );
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'Cannot cancel non-pending order' });
    }
    
    await db.executeCustomQuery(
      `UPDATE orders SET status = 'cancelled' WHERE id = '${orderId}'`
    );
    
    const items = JSON.parse(order.items);
    for (const item of items) {
      await db.executeCustomQuery(
        `UPDATE inventory SET quantity = quantity + ${item.quantity} 
         WHERE product_id = ${item.productId}`
      );
    }
    
    res.json({ message: 'Order cancelled successfully' });
  } catch (error) {
    console.error('Cancel error:', error);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
});

module.exports = router;