const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();
const logger = require('./config/logger');

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

// Логирование всех запросов
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.url} - ${req.ip}`);
    next();
});

// Rate limiting
// const limiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 1000
// });
// app.use('/api', limiter);

// Подключение к MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lingualearn')
    .then(() => {
        logger.info('✅ MongoDB подключена');
        console.log('✅ MongoDB подключена');
    })
    .catch(err => {
        logger.error('❌ Ошибка MongoDB:', err);
        console.error('❌ Ошибка MongoDB:', err);
    });

// ========== ПОДКЛЮЧАЕМ РОУТЫ ==========
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const wordRoutes = require('./routes/words');
const examRoutes = require('./routes/exam');
const vocabularyRoutes = require('./routes/vocabulary');
const adminRoutes = require('./routes/admin');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/words', wordRoutes);
app.use('/api/exam', examRoutes);
app.use('/api/vocabulary', vocabularyRoutes);
app.use('/api/admin', adminRoutes);

// Базовый роут для проверки локального API
if (process.env.NODE_ENV !== 'production') {
    app.get('/', (req, res) => {
        logger.info('Корневой роут вызван');
        res.send('🚀 LinguaLearn API работает!');
    });
}

// Тестовый роут
app.get('/api/test', (req, res) => {
    logger.debug('Тестовый роут вызван');
    res.json({ message: 'Сервер работает!' });
});

if (process.env.NODE_ENV === 'production') {
    const buildPath = path.join(__dirname, '../client/build');
    app.use(express.static(buildPath));
    app.get('*', (req, res) => {
        res.sendFile(path.join(buildPath, 'index.html'));
    });
}

// Обработка 404
app.use((req, res) => {
    logger.warn(`404 - ${req.method} ${req.url} - ${req.ip}`);
    res.status(404).json({ error: 'Не найдено' });
});

// Глобальный обработчик ошибок
app.use((err, req, res, next) => {
    logger.error(`Ошибка: ${err.message}`, { stack: err.stack, url: req.url, method: req.method, ip: req.ip });
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
app.listen(PORT, HOST, () => {
    logger.info(`🚀 Сервер на http://${HOST}:${PORT}`);
    console.log(`🚀 Сервер на http://${HOST}:${PORT}`);
});
