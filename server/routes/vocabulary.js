const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Не авторизован' });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Недействительный токен' });
    }
};

// Получить словарь пользователя
router.get('/', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        // Сортируем по дате добавления (новые сверху)
        const vocabulary = user.vocabulary.sort((a, b) => b.learnedAt - a.learnedAt);
        res.json(vocabulary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Добавить слово в словарь
router.post('/add', authenticate, async (req, res) => {
    try {
        const { word, translation, example } = req.body;
        const user = await User.findById(req.userId);
        
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        // Проверяем, есть ли уже такое слово
        const existingWord = user.vocabulary.find(w => w.word === word);
        
        if (existingWord) {
            // Если слово уже есть, увеличиваем счётчик повторений
            existingWord.timesReviewed += 1;
        } else {
            // Добавляем новое слово
            user.vocabulary.push({
                word,
                translation,
                example: example || '',
                learnedAt: new Date()
            });
        }
        
        await user.save();
        res.json({ success: true, vocabulary: user.vocabulary });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Удалить слово из словаря
router.delete('/remove/:word', authenticate, async (req, res) => {
    try {
        const { word } = req.params;
        const user = await User.findById(req.userId);
        
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        user.vocabulary = user.vocabulary.filter(w => w.word !== word);
        await user.save();
        
        res.json({ success: true, vocabulary: user.vocabulary });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Получить статистику по словарю
router.get('/stats', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        const totalWords = user.vocabulary.length;
        const totalReviews = user.vocabulary.reduce((sum, w) => sum + w.timesReviewed, 0);
        
        res.json({
            totalWords,
            totalReviews,
            averageReviews: totalWords > 0 ? (totalReviews / totalWords).toFixed(1) : 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
