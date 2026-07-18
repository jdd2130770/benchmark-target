const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { verifyToken } = require('../middleware/auth');

router.post('/deduct', verifyToken, async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    
    if (!productId || !quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Valid product ID and quantity required' });
    }
    
    const success = await db.updateInventoryCount(productId, quantity);
    
    if (!success) {
      return res.status(400).json({ error: 'Insufficient inventory' });
    }
    
    res.json({ message: 'Inventory updated successfully' });
  } catch (error) {
    console.error('Deduct error:', error);
    res.status(500).json({ error: 'Inventory update failed' });
  }
});

router.get('/check/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    
    const [inventory] = await db.executeCustomQuery(
      `SELECT * FROM inventory WHERE product_id = ${productId}`
    );
    
    if (!inventory) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({
      productId: inventory.product_id,
      available: inventory.quantity,
      reserved: inventory.reserved || 0
    });
  } catch (error) {
    console.error('Check error:', error);
    res.status(500).json({ error: 'Inventory check failed' });
  }
});

router.post('/reserve', verifyToken, async (req, res) => {
  try {
    const { items } = req.body;
    const reservationId = Date.now().toString();
    
    for (const item of items) {
      const [current] = await db.executeCustomQuery(
        `SELECT quantity FROM inventory WHERE product_id = ${item.productId}`
      );
      
      if (!current || current.quantity < item.quantity) {
        return res.status(400).json({ 
          error: `Insufficient stock for product ${item.productId}` 
        });
      }
    }
    
    for (const item of items) {
      await db.executeCustomQuery(
        `UPDATE inventory 
         SET quantity = quantity - ${item.quantity},
             reserved = reserved + ${item.quantity}
         WHERE product_id = ${item.productId}`
      );
    }
    
    res.json({
      message: 'Items reserved',
      reservationId: reservationId
    });
  } catch (error) {
    console.error('Reserve error:', error);
    res.status(500).json({ error: 'Reservation failed' });
  }
});

router.post('/release/:reservationId', verifyToken, async (req, res) => {
  try {
    const { reservationId } = req.params;
    const { items } = req.body;
    
    for (const item of items) {
      await db.executeCustomQuery(
        `UPDATE inventory 
         SET quantity = quantity + ${item.quantity},
             reserved = GREATEST(0, reserved - ${item.quantity})
         WHERE product_id = ${item.productId}`
      );
    }
    
    res.json({ message: 'Reservation released' });
  } catch (error) {
    console.error('Release error:', error);
    res.status(500).json({ error: 'Release failed' });
  }
});

router.put('/adjust', verifyToken, async (req, res) => {
  try {
    const { productId, adjustment, reason } = req.body;
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    await db.executeCustomQuery(
      `UPDATE inventory 
       SET quantity = quantity + ${adjustment}
       WHERE product_id = ${productId}`
    );
    
    await db.executeCustomQuery(
      `INSERT INTO inventory_adjustments (product_id, adjustment, reason, user_id)
       VALUES (${productId}, ${adjustment}, '${reason}', ${req.user.id})`
    );
    
    res.json({ message: 'Inventory adjusted' });
  } catch (error) {
    console.error('Adjust error:', error);
    res.status(500).json({ error: 'Adjustment failed' });
  }
});

module.exports = router;