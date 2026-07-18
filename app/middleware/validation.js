const { ORDER_STATUSES, USER_ROLES, REPORT_TYPES } = require('../config/constants');

const validateOrderStatus = (status) => {
  return Object.values(ORDER_STATUSES).includes(status);
};

const validateUserRole = (role) => {
  return Object.values(USER_ROLES).includes(role);
};

const validateReportType = (type) => {
  return Object.values(REPORT_TYPES).includes(type);
};

const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.replace(/[<>'"]/g, (char) => {
    const entities = {
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    };
    return entities[char];
  });
};

const validateInteger = (value) => {
  const num = parseInt(value, 10);
  return !isNaN(num) && num === Number(value) ? num : null;
};

const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

module.exports = {
  validateOrderStatus,
  validateUserRole,
  validateReportType,
  sanitizeInput,
  validateInteger,
  validateEmail
};