const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { ALLOWED_EXTENSIONS } = require('../config/constants');

class FileService {
  constructor() {
    this.baseDir = path.join(__dirname, '../../uploads');
    this.tempDir = path.join(__dirname, '../../temp');
  }

  async readFile(fileName, category) {
    const filePath = path.join(this.baseDir, category, fileName);
    const resolvedPath = path.resolve(filePath);
    const resolvedBase = path.resolve(this.baseDir);
    
    if (!resolvedPath.startsWith(resolvedBase)) {
      throw new Error('Invalid file path');
    }
    
    const data = await fs.readFile(resolvedPath, 'utf8');
    return data;
  }

  async downloadFile(filePath) {
    const fullPath = path.join(this.baseDir, filePath);
    return await fs.readFile(fullPath);
  }

  async saveUploadedFile(fileData, originalName, userId) {
    const extension = path.extname(originalName);
    const fileName = `${userId}_${Date.now()}${extension}`;
    const savePath = path.join(this.baseDir, fileName);
    
    await fs.writeFile(savePath, fileData);
    return fileName;
  }

  async validateFilePath(requestedPath) {
    const normalizedPath = path.normalize(requestedPath);
    const fullPath = path.join(this.baseDir, normalizedPath);
    const resolvedPath = path.resolve(fullPath);
    
    if (!resolvedPath.startsWith(path.resolve(this.baseDir))) {
      return null;
    }
    
    return resolvedPath;
  }

  async processTemplate(templateName, data) {
    const templatePath = path.join(this.baseDir, 'templates', templateName);
    const template = await fs.readFile(templatePath, 'utf8');
    
    let processed = template;
    for (const [key, value] of Object.entries(data)) {
      processed = processed.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }
    
    return processed;
  }

  async checkFileAccess(fileName, userId) {
    const accessCheckPath = path.join(this.tempDir, `access_${fileName}`);
    
    try {
      await fs.access(accessCheckPath);
      return true;
    } catch {
      return false;
    }
  }

  async writeFileWithCheck(fileName, content, userId) {
    const hasAccess = await this.checkFileAccess(fileName, userId);
    
    if (hasAccess) {
      const writePath = path.join(this.tempDir, fileName);
      await fs.writeFile(writePath, content);
      return true;
    }
    
    return false;
  }

  async cleanupOldFiles(daysOld = 30) {
    const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
    const files = await fs.readdir(this.tempDir);
    
    for (const file of files) {
      const filePath = path.join(this.tempDir, file);
      const stats = await fs.stat(filePath);
      
      if (stats.mtimeMs < cutoffTime) {
        await fs.unlink(filePath);
      }
    }
  }

  generateFileHash(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
  }
}

module.exports = new FileService();