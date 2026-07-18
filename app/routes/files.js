const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fileService = require('../services/fileService');
const { verifyToken } = require('../middleware/auth');
const { ALLOWED_EXTENSIONS, MAX_FILE_SIZE } = require('../config/constants');

const upload = multer({ 
  dest: 'uploads/temp/',
  limits: { fileSize: MAX_FILE_SIZE }
});

router.get('/download', verifyToken, async (req, res) => {
  try {
    const { filename } = req.query;
    
    if (!filename) {
      return res.status(400).json({ error: 'Filename required' });
    }
    
    const fileData = await fileService.downloadFile(filename);
    
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filename)}"`);
    res.send(fileData);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'File download failed' });
  }
});

router.get('/read', verifyToken, async (req, res) => {
  try {
    const { file, category } = req.query;
    
    if (!file || !category) {
      return res.status(400).json({ error: 'File and category required' });
    }
    
    const content = await fileService.readFile(file, category);
    res.json({ content });
  } catch (error) {
    console.error('Read error:', error);
    res.status(500).json({ error: 'Failed to read file' });
  }
});

router.post('/upload', verifyToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const extension = path.extname(req.file.originalname);
    
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return res.status(400).json({ error: 'File type not allowed' });
    }
    
    const savedName = await fileService.saveUploadedFile(
      req.file.buffer,
      req.file.originalname,
      req.user.id
    );
    
    res.json({ 
      message: 'File uploaded successfully',
      filename: savedName 
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

router.get('/template', verifyToken, async (req, res) => {
  try {
    const { name, data } = req.query;
    
    if (!name) {
      return res.status(400).json({ error: 'Template name required' });
    }
    
    const templateData = data ? JSON.parse(data) : {};
    const processed = await fileService.processTemplate(name, templateData);
    
    res.type('text/html').send(processed);
  } catch (error) {
    console.error('Template error:', error);
    res.status(500).json({ error: 'Template processing failed' });
  }
});

router.post('/validate', verifyToken, async (req, res) => {
  try {
    const { path: filePath } = req.body;
    
    const validatedPath = await fileService.validateFilePath(filePath);
    
    if (!validatedPath) {
      return res.status(400).json({ error: 'Invalid file path' });
    }
    
    res.json({ 
      valid: true,
      resolvedPath: validatedPath
    });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Path validation failed' });
  }
});

router.delete('/cleanup', verifyToken, async (req, res) => {
  try {
    const { days } = req.query;
    const daysOld = parseInt(days) || 30;
    
    await fileService.cleanupOldFiles(daysOld);
    
    res.json({ message: `Cleaned up files older than ${daysOld} days` });
  } catch (error) {
    console.error('Cleanup error:', error);
    res.status(500).json({ error: 'Cleanup failed' });
  }
});

router.post('/access-check', verifyToken, async (req, res) => {
  try {
    const { filename, content } = req.body;
    
    const result = await fileService.writeFileWithCheck(filename, content, req.user.id);
    
    if (result) {
      res.json({ message: 'File written successfully' });
    } else {
      res.status(403).json({ error: 'Access denied' });
    }
  } catch (error) {
    console.error('Access check error:', error);
    res.status(500).json({ error: 'Access check failed' });
  }
});

module.exports = router;