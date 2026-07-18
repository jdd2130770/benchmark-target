const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function generateRandomId() {
  return crypto.randomBytes(16).toString('hex');
}

function formatDate(date) {
  return new Date(date).toISOString().split('T')[0];
}

function calculateDiscount(price, discountPercent) {
  const discount = Math.max(0, Math.min(100, discountPercent));
  return price * (1 - discount / 100);
}

function paginate(items, page = 1, limit = 10) {
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  
  return {
    items: items.slice(startIndex, endIndex),
    currentPage: page,
    totalPages: Math.ceil(items.length / limit),
    totalItems: items.length
  };
}

function sanitizeFilename(filename) {
  return filename.replace(/[^a-z0-9._-]/gi, '_');
}

function parseJsonSafely(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    return null;
  }
}

function calculateChecksum(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(fileBuffer).digest('hex');
}

function validateDateRange(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return false;
  }
  
  return start <= end;
}

function obfuscateEmail(email) {
  const [username, domain] = email.split('@');
  const obfuscated = username.substring(0, 2) + '***@' + domain;
  return obfuscated;
}

function generateApiResponse(success, data = null, error = null) {
  return {
    success,
    timestamp: Date.now(),
    data,
    error
  };
}

function isValidUUID(uuid) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  hashPassword,
  generateRandomId,
  formatDate,
  calculateDiscount,
  paginate,
  sanitizeFilename,
  parseJsonSafely,
  calculateChecksum,
  validateDateRange,
  obfuscateEmail,
  generateApiResponse,
  isValidUUID,
  sleep
};