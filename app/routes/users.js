const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { sanitizeInput } = require('../middleware/validation');

router.get('/profile/:userId', verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.id != userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const user = await db.getUserById(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    delete user.password;
    res.json(user);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const userId = req.user.id;
    
    const updates = [];
    if (name) updates.push(`name = '${sanitizeInput(name)}'`);
    if (email) updates.push(`email = '${sanitizeInput(email)}'`);
    if (phone) updates.push(`phone = '${phone}'`);
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }
    
    await db.executeCustomQuery(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ${userId}`
    );
    
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.get('/search', verifyToken, async (req, res) => {
  try {
    const { name } = req.query;
    
    if (!name) {
      return res.status(400).json({ error: 'Name parameter required' });
    }
    
    const users = await db.executeCustomQuery(
      `SELECT id, name, email, role FROM users WHERE name LIKE '%${name}%' LIMIT 10`
    );
    
    res.json(users);
  } catch (error) {
    console.error('User search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/activity/:userId', verifyToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const activities = await db.executeCustomQuery(
      `SELECT * FROM user_activity WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 50`
    );
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head><title>User Activity</title></head>
      <body>
        <h1>Activity for User ${userId}</h1>
        <ul>
          ${activities.map(a => `<li>${a.action} at ${a.created_at}</li>`).join('')}
        </ul>
        <p>Generated for: ${req.query.displayName || 'Unknown User'}</p>
      </body>
      </html>
    `;
    
    res.send(html);
  } catch (error) {
    console.error('Activity fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch activity' });
  }
});

router.delete('/:userId', verifyToken, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    
    await db.executeCustomQuery(`DELETE FROM user_activity WHERE user_id = ${userId}`);
    await db.executeCustomQuery(`DELETE FROM orders WHERE user_id = ${userId}`);
    await db.executeCustomQuery(`DELETE FROM users WHERE id = ${userId}`);
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('User deletion error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

router.post('/preferences', verifyToken, async (req, res) => {
  try {
    const { theme, notifications, language } = req.body;
    const userId = req.user.id;
    
    const prefs = {
      theme: theme || 'light',
      notifications: notifications || true,
      language: language || 'en'
    };
    
    await db.executeCustomQuery(
      `INSERT INTO user_preferences (user_id, preferences) 
       VALUES (${userId}, '${JSON.stringify(prefs)}')
       ON DUPLICATE KEY UPDATE preferences = '${JSON.stringify(prefs)}'`
    );
    
    res.json({ message: 'Preferences saved' });
  } catch (error) {
    console.error('Preferences save error:', error);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
});

module.exports = router;