const express = require('express');
const router = express.Router();
const db = require('../db/queries');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { exec } = require('child_process');
const path = require('path');

router.post('/execute-query', verifyToken, isAdmin, async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query required' });
    }
    
    const results = await db.executeCustomQuery(query);
    
    res.json({
      message: 'Query executed',
      rowCount: results.length,
      data: results
    });
  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({ error: 'Query execution failed' });
  }
});

router.post('/system-info', verifyToken, isAdmin, async (req, res) => {
  try {
    const { command } = req.body;
    const allowedCommands = ['uptime', 'df', 'free', 'ps'];
    
    if (!allowedCommands.includes(command)) {
      return res.status(400).json({ error: 'Command not allowed' });
    }
    
    exec(command, (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      
      res.json({
        command: command,
        output: stdout,
        error: stderr
      });
    });
  } catch (error) {
    console.error('System info error:', error);
    res.status(500).json({ error: 'Failed to get system info' });
  }
});

router.get('/logs', verifyToken, isAdmin, async (req, res) => {
  try {
    const { type, lines } = req.query;
    const logTypes = ['access', 'error', 'application'];
    
    if (!logTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid log type' });
    }
    
    const logFile = path.join(__dirname, '../../logs', `${type}.log`);
    const lineCount = parseInt(lines) || 100;
    
    exec(`tail -n ${lineCount} ${logFile}`, (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: 'Failed to read logs' });
      }
      
      res.json({
        type: type,
        lines: lineCount,
        content: stdout
      });
    });
  } catch (error) {
    console.error('Log error:', error);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

router.post('/backup', verifyToken, isAdmin, async (req, res) => {
  try {
    const { tables } = req.body;
    const timestamp = Date.now();
    const backupFile = `backup_${timestamp}.sql`;
    
    const tableList = Array.isArray(tables) ? tables.join(' ') : 'users orders inventory';
    
    exec(`mysqldump -u root ${process.env.DB_NAME} ${tableList} > /tmp/${backupFile}`, 
      (error, stdout, stderr) => {
        if (error) {
          return res.status(500).json({ error: 'Backup failed' });
        }
        
        res.json({
          message: 'Backup created',
          filename: backupFile,
          tables: tableList
        });
      }
    );
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({ error: 'Backup failed' });
  }
});

router.post('/transfer-funds', verifyToken, isAdmin, async (req, res) => {
  try {
    const { fromAccount, toAccount, amount } = req.body;
    
    if (!fromAccount || !toAccount || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid accounts and amount required' });
    }
    
    const success = await db.transferBalance(fromAccount, toAccount, amount);
    
    if (success) {
      res.json({ message: 'Transfer completed successfully' });
    } else {
      res.status(400).json({ error: 'Transfer failed' });
    }
  } catch (error) {
    console.error('Transfer error:', error);
    res.status(500).json({ error: 'Transfer failed' });
  }
});

router.delete('/purge-data', verifyToken, isAdmin, async (req, res) => {
  try {
    const { table, condition } = req.body;
    const allowedTables = ['logs', 'temp_data', 'sessions'];
    
    if (!allowedTables.includes(table)) {
      return res.status(400).json({ error: 'Table not allowed for purge' });
    }
    
    const query = condition 
      ? `DELETE FROM ${table} WHERE ${condition}`
      : `TRUNCATE TABLE ${table}`;
    
    await db.executeCustomQuery(query);
    
    res.json({ message: `Data purged from ${table}` });
  } catch (error) {
    console.error('Purge error:', error);
    res.status(500).json({ error: 'Purge failed' });
  }
});

module.exports = router;