const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

// Rate limiting - временно отключен для теста
// const limiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 1000
// });
// app.use('/api', limiter);

// Подключение к MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lingualearn')
    .then(() => console.log('✅ MongoDB подключена'))
    .catch(err => console.error('❌ Ошибка MongoDB:', err));

// ========== ПОДКЛЮЧАЕМ РОУТЫ ==========
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const wordRoutes = require('./routes/words');
const vocabularyRoutes = require('./routes/vocabulary');
const examRoutes = require('./routes/exam');

app.use('/api/exam', examRoutes);
app.use('/api/vocabulary', vocabularyRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/words', wordRoutes);

// Базовый роут для проверки
app.get('/', (req, res) => {
    res.send('🚀 LinguaLearn API работает!');
});

// Тестовый роут
app.get('/api/test', (req, res) => {
    console.log('🔥 Запрос на /api/test получен!');
    res.json({ message: 'Сервер работает!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер на http://localhost:${PORT}`);
});