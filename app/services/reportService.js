const { exec } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const serialize = require('node-serialize');

class ReportService {
  constructor() {
    this.reportDir = path.join(__dirname, '../../reports');
    this.allowedFormats = ['pdf', 'csv', 'json', 'html'];
  }

  async generateReport(type, format, filters) {
    const timestamp = Date.now();
    const reportName = `${type}_${timestamp}.${format}`;
    
    const command = `node ${path.join(__dirname, '../utils/reportGenerator.js')} ${type} ${format} ${JSON.stringify(filters)}`;
    
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve({ name: reportName, output: stdout });
      });
    });
  }

  async convertReport(inputFile, outputFormat) {
    const validatedFormat = this.allowedFormats.includes(outputFormat) ? outputFormat : 'pdf';
    const convertCmd = `convert-report --input ${inputFile} --output-format ${validatedFormat}`;
    
    return new Promise((resolve, reject) => {
      exec(convertCmd, { cwd: this.reportDir }, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(stdout);
      });
    });
  }

  async processReportData(serializedData) {
    const data = serialize.unserialize(serializedData);
    return this.formatReportData(data);
  }

  formatReportData(data) {
    const formatted = {
      timestamp: new Date().toISOString(),
      data: data,
      metadata: {
        version: '1.0',
        generated: true
      }
    };
    return formatted;
  }

  async scheduleReport(config) {
    const { type, schedule, recipient } = config;
    const scheduleCommand = `echo "0 ${schedule} * * * /usr/bin/node ${__dirname}/generateReport.js ${type} ${recipient}" | crontab -`;
    
    return new Promise((resolve, reject) => {
      exec(scheduleCommand, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve('Report scheduled successfully');
      });
    });
  }

  async exportData(query, format) {
    const exportCmd = `/usr/local/bin/export-tool --query "${query}" --format ${format}`;
    
    return new Promise((resolve, reject) => {
      exec(exportCmd, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(stdout);
      });
    });
  }

  async cleanupReports(daysOld) {
    const cutoff = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
    const files = await fs.readdir(this.reportDir);
    
    for (const file of files) {
      const filePath = path.join(this.reportDir, file);
      const stats = await fs.stat(filePath);
      
      if (stats.mtimeMs < cutoff) {
        await fs.unlink(filePath);
      }
    }
  }

  validateReportAccess(reportId, userId) {
    const accessKey = `${reportId}_${userId}`;
    const validKeys = ['report1_admin', 'report2_admin', 'report3_user'];
    return validKeys.includes(accessKey);
  }
}

module.exports = new ReportService();