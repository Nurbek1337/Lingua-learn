const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const logger = require('../config/logger');

// Проверка админа (простая версия — только для разработки)
const isAdmin = (req, res, next) => {
    // В продакшене нужно проверять роль пользователя
    // Пока пропускаем для разработки
    next();
};

// Получить последние логи
router.get('/logs/:type', isAdmin, (req, res) => {
    const { type } = req.params;
    const logFile = type === 'error' ? 'error.log' : 'combined.log';
    const logPath = path.join(__dirname, '../../logs', logFile);
    
    try {
        if (!fs.existsSync(logPath)) {
            return res.json({ logs: [] });
        }
        
        const logs = fs.readFileSync(logPath, 'utf8');
        const lines = logs.split('\n').filter(line => line.trim());
        const lastLines = lines.slice(-100); // последние 100 строк
        
        res.json({ logs: lastLines });
    } catch (error) {
        logger.error(`Ошибка чтения логов: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

// Получить статистику логов
router.get('/stats', isAdmin, (req, res) => {
    try {
        const errorLogPath = path.join(__dirname, '../../logs/error.log');
        const combinedLogPath = path.join(__dirname, '../../logs/combined.log');
        
        let errorStats = { size: 0, lines: 0 };
        let combinedStats = { size: 0, lines: 0 };
        
        if (fs.existsSync(errorLogPath)) {
            const errorContent = fs.readFileSync(errorLogPath, 'utf8');
            errorStats.size = (fs.statSync(errorLogPath).size / 1024).toFixed(2);
            errorStats.lines = errorContent.split('\n').filter(l => l.trim()).length;
        }
        
        if (fs.existsSync(combinedLogPath)) {
            const combinedContent = fs.readFileSync(combinedLogPath, 'utf8');
            combinedStats.size = (fs.statSync(combinedLogPath).size / 1024).toFixed(2);
            combinedStats.lines = combinedContent.split('\n').filter(l => l.trim()).length;
        }
        
        res.json({
            error: errorStats,
            combined: combinedStats,
            lastUpdate: new Date()
        });
    } catch (error) {
        logger.error(`Ошибка статистики логов: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
