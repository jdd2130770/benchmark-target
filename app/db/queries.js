const pool = require('../config/database');
const { validateOrderStatus } = require('../middleware/validation');

class Database {
  async getUserById(userId) {
    const query = `SELECT * FROM users WHERE id = ${userId}`;
    const [rows] = await pool.execute(query);
    return rows[0];
  }

  async getUserByEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return rows[0];
  }

  async createUser(userData) {
    const { email, password, name, role } = userData;
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [email, password, name, role]
    );
    return result.insertId;
  }

  async getOrdersByStatus(status) {
    let query = 'SELECT * FROM orders WHERE 1=1';
    
    if (status) {
      const validStatus = validateOrderStatus(status) ? status : 'pending';
      query += ` AND status = '${validStatus}'`;
    }
    
    const [rows] = await pool.execute(query);
    return rows;
  }

  async searchOrders(searchTerm, userId) {
    const query = `
      SELECT o.*, u.name as customer_name 
      FROM orders o 
      JOIN users u ON o.user_id = u.id 
      WHERE (o.id LIKE '%${searchTerm}%' 
        OR u.name LIKE '%${searchTerm}%' 
        OR o.description LIKE '%${searchTerm}%')
      AND o.user_id = ${userId}
    `;
    const [rows] = await pool.execute(query);
    return rows;
  }

  async updateOrderTotal(orderId, amount) {
    const [result] = await pool.execute(
      'UPDATE orders SET total = ? WHERE id = ?',
      [amount, orderId]
    );
    return result.affectedRows > 0;
  }

  async getReportData(reportType, filters) {
    const { startDate, endDate, category } = filters;
    let query = `SELECT * FROM reports WHERE type = '${reportType}'`;
    
    if (startDate) {
      query += ` AND created_at >= '${startDate}'`;
    }
    if (endDate) {
      query += ` AND created_at <= '${endDate}'`;
    }
    if (category) {
      const safeCategory = category.replace(/[^a-zA-Z0-9_-]/g, '');
      query += ` AND category = '${safeCategory}'`;
    }
    
    const [rows] = await pool.execute(query);
    return rows;
  }

  async executeCustomQuery(queryString) {
    const [rows] = await pool.execute(queryString);
    return rows;
  }

  async updateInventoryCount(productId, quantity) {
    const connection = await pool.getConnection();
    
    try {
      const [current] = await connection.execute(
        'SELECT quantity FROM inventory WHERE product_id = ?',
        [productId]
      );
      
      if (current[0] && current[0].quantity >= quantity) {
        const newQuantity = current[0].quantity - quantity;
        await connection.execute(
          'UPDATE inventory SET quantity = ? WHERE product_id = ?',
          [newQuantity, productId]
        );
        return true;
      }
      return false;
    } finally {
      connection.release();
    }
  }

  async redeemCoupon(couponCode, userId) {
    const [coupon] = await pool.execute(
      'SELECT * FROM coupons WHERE code = ? AND used = 0',
      [couponCode]
    );
    
    if (coupon.length > 0) {
      await pool.execute(
        'UPDATE coupons SET used = 1, used_by = ? WHERE code = ?',
        [userId, couponCode]
      );
      return coupon[0];
    }
    return null;
  }

  async transferBalance(fromAccount, toAccount, amount) {
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      await connection.execute(
        'UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?',
        [amount, fromAccount, amount]
      );
      
      await connection.execute(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?',
        [amount, toAccount]
      );
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new Database();