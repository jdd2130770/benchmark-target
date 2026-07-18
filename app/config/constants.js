module.exports = {
  ORDER_STATUSES: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled'
  },
  USER_ROLES: {
    ADMIN: 'admin',
    USER: 'user',
    MODERATOR: 'moderator'
  },
  REPORT_TYPES: {
    SALES: 'sales',
    INVENTORY: 'inventory',
    USERS: 'users',
    CUSTOM: 'custom'
  },
  FILE_CATEGORIES: {
    INVOICE: 'invoice',
    RECEIPT: 'receipt',
    REPORT: 'report',
    ATTACHMENT: 'attachment'
  },
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  ALLOWED_EXTENSIONS: ['.pdf', '.txt', '.csv', '.json', '.xml'],
  PAGINATION_LIMIT: 50,
  RATE_LIMIT_WINDOW: 15 * 60 * 1000,
  RATE_LIMIT_MAX: 100
};