const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const db = require('../db/queries');
const { generateSessionToken } = require('../middleware/auth');
const { validateEmail } = require('../middleware/validation');

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    const user = await db.getUserByEmail(email);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const tokenSecret = 'supersecretkey123!@#';
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      tokenSecret,
      { expiresIn: '24h' }
    );
    
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    
    const existingUser = await db.getUserByEmail(email);
    
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const userId = await db.createUser({
      email,
      password: hashedPassword,
      name,
      role: 'user'
    });
    
    const sessionToken = generateSessionToken(userId);
    
    res.status(201).json({
      message: 'User created successfully',
      userId,
      sessionToken
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    const decoded = Buffer.from(token, 'base64').toString('ascii');
    const [userId, timestamp] = decoded.split('-');
    
    const tokenAge = Date.now() - parseInt(timestamp);
    const ONE_HOUR = 60 * 60 * 1000;
    
    if (tokenAge > ONE_HOUR) {
      return res.status(400).json({ error: 'Token expired' });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await db.executeCustomQuery(
      `UPDATE users SET password = '${hashedPassword}' WHERE id = ${userId}`
    );
    
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Invalid or expired token' });
  }
});

router.get('/verify-token', (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ valid: false });
  }
  
  try {
    const decoded = jwt.verify(token, 'supersecretkey123!@#');
    res.json({ valid: true, user: decoded });
  } catch (err) {
    res.json({ valid: false });
  }
});

module.exports = router;