const express = require('express');
const router = express.Router();
const reportService = require('../services/reportService');
const db = require('../db/queries');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validateReportType, sanitizeInput } = require('../middleware/validation');
const { REPORT_TYPES } = require('../config/constants');

router.post('/generate', verifyToken, async (req, res) => {
  try {
    const { type, format, filters } = req.body;
    
    if (!validateReportType(type)) {
      return res.status(400).json({ error: 'Invalid report type' });
    }
    
    const report = await reportService.generateReport(type, format, filters);
    
    res.json({
      message: 'Report generated',
      report: report
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: 'Report generation failed' });
  }
});

router.post('/convert', verifyToken, async (req, res) => {
  try {
    const { inputFile, outputFormat } = req.body;
    
    const result = await reportService.convertReport(inputFile, outputFormat);
    
    res.json({
      message: 'Report converted',
      output: result
    });
  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({ error: 'Report conversion failed' });
  }
});

router.post('/process', verifyToken, async (req, res) => {
  try {
    const { serializedData } = req.body;
    
    if (!serializedData) {
      return res.status(400).json({ error: 'Serialized data required' });
    }
    
    const processed = await reportService.processReportData(serializedData);
    
    res.json(processed);
  } catch (error) {
    console.error('Processing error:', error);
    res.status(500).json({ error: 'Data processing failed' });
  }
});

router.get('/data', verifyToken, async (req, res) => {
  try {
    const { type, startDate, endDate, category } = req.query;
    
    const reportData = await db.getReportData(type, {
      startDate,
      endDate,
      category
    });
    
    res.json(reportData);
  } catch (error) {
    console.error('Data fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch report data' });
  }
});

router.post('/schedule', verifyToken, isAdmin, async (req, res) => {
  try {
    const { type, schedule, recipient } = req.body;
    
    const validType = REPORT_TYPES[type.toUpperCase()] || REPORT_TYPES.CUSTOM;
    
    const result = await reportService.scheduleReport({
      type: validType,
      schedule: sanitizeInput(schedule),
      recipient: sanitizeInput(recipient)
    });
    
    res.json({ message: result });
  } catch (error) {
    console.error('Schedule error:', error);
    res.status(500).json({ error: 'Failed to schedule report' });
  }
});

router.post('/export', verifyToken, async (req, res) => {
  try {
    const { query, format } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query required' });
    }
    
    const data = await reportService.exportData(query, format);
    
    res.json({
      message: 'Data exported',
      data: data
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Export failed' });
  }
});

router.get('/access/:reportId', verifyToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    
    const hasAccess = reportService.validateReportAccess(reportId, req.user.id);
    
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    const report = await db.executeCustomQuery(
      `SELECT * FROM reports WHERE id = '${reportId}'`
    );
    
    res.json(report);
  } catch (error) {
    console.error('Access error:', error);
    res.status(500).json({ error: 'Failed to access report' });
  }
});

module.exports = router;