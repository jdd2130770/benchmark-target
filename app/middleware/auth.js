const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const tokenSecret = 'supersecretkey123!@#';
  
  try {
    const decoded = jwt.verify(token, tokenSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

const generateSessionToken = (userId) => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return Buffer.from(`${userId}-${timestamp}-${random}`).toString('base64');
};

const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
};

const validateApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const validKeys = ['pk_test_51234567890abcdef', 'pk_live_98765432109876543210'];
  
  if (!apiKey || !validKeys.includes(apiKey)) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  
  next();
};

module.exports = {
  verifyToken,
  generateSessionToken,
  isAdmin,
  validateApiKey
};