const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Не авторизован' });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        console.error('Ошибка верификации токена:', error);
        return res.status(401).json({ error: 'Недействительный токен' });
    }
};

// Получить статистику
router.get('/stats', authenticate, async (req, res) => {
    console.log('📊 GET /stats - запрос получен, userId:', req.userId);
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        const statsData = {
            wordsLearned: user.stats?.wordsLearned || 0,
            currentStreak: user.stats?.currentStreak || 0,
            longestStreak: user.stats?.longestStreak || 0,
            level: user.stats?.level || 'A1',
            todayLearned: user.stats?.todayLearned || 0,
            dailyGoal: user.stats?.dailyGoal || 10
        };
        
        console.log('📊 Отправляем статистику:', statsData);
        res.json(statsData);
    } catch (error) {
        console.error('❌ Ошибка GET /stats:', error);
        res.status(500).json({ error: error.message });
    }
});

// Обновить статистику
router.post('/stats', authenticate, async (req, res) => {
    console.log('📥 POST /stats - запрос получен');
    console.log('📦 action:', req.body.action);
    console.log('👤 userId:', req.userId);
    
    try {
        const { action } = req.body;
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        // Инициализация stats если нет
        if (!user.stats) {
            user.stats = {
                wordsLearned: 0,
                currentStreak: 0,
                longestStreak: 0,
                lastStudyDate: null,
                level: 'A1',
                todayLearned: 0,
                dailyGoal: 10
            };
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const lastStudy = user.stats.lastStudyDate ? new Date(user.stats.lastStudyDate) : null;
        if (lastStudy) lastStudy.setHours(0, 0, 0, 0);

        // Streak логика
        if (!lastStudy) {
            user.stats.currentStreak = 1;
            console.log('🔥 Первое изучение, streak = 1');
        } else if (today.getTime() === lastStudy.getTime()) {
            console.log('📅 Уже сегодня учил, streak не меняется');
        } else if (today.getTime() - lastStudy.getTime() === 86400000) {
            user.stats.currentStreak += 1;
            console.log('📈 Учил вчера, streak увеличился до', user.stats.currentStreak);
        } else {
            user.stats.currentStreak = 1;
            console.log('⚠️ Пропустил день, streak сброшен до 1');
        }

        if (user.stats.currentStreak > user.stats.longestStreak) {
            user.stats.longestStreak = user.stats.currentStreak;
            console.log('🏆 Новый рекорд!', user.stats.longestStreak);
        }

        if (action === 'wordLearned') {
            user.stats.wordsLearned += 1;
            console.log('📚 Слов выучено:', user.stats.wordsLearned);
            
            if (lastStudy && today.getTime() === lastStudy.getTime()) {
                user.stats.todayLearned += 1;
            } else {
                user.stats.todayLearned = 1;
            }
            console.log('📅 Сегодня выучено:', user.stats.todayLearned);

            // Определяем уровень
            if (user.stats.wordsLearned >= 1000) user.stats.level = 'C1';
            else if (user.stats.wordsLearned >= 500) user.stats.level = 'B2';
            else if (user.stats.wordsLearned >= 250) user.stats.level = 'B1';
            else if (user.stats.wordsLearned >= 100) user.stats.level = 'A2';
            else user.stats.level = 'A1';
            console.log('🎯 Уровень:', user.stats.level);
        }

        user.stats.lastStudyDate = new Date();
        await user.save();

        const responseData = {
            wordsLearned: user.stats.wordsLearned,
            currentStreak: user.stats.currentStreak,
            longestStreak: user.stats.longestStreak,
            level: user.stats.level,
            todayLearned: user.stats.todayLearned,
            dailyGoal: user.stats.dailyGoal
        };
        
        console.log('✅ Статистика сохранена, отправляем ответ:', responseData);
        res.json(responseData);
    } catch (error) {
        console.error('❌ Ошибка POST /stats:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;

// Обновить язык изучения
router.post('/language', authenticate, async (req, res) => {
    try {
        const { language } = req.body;
        const user = await User.findById(req.userId);
        
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        user.learningLanguage = language;
        await user.save();
        
        res.json({ success: true, learningLanguage: user.learningLanguage });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Экспорт данных пользователя (бэкап)
router.get('/export', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        const exportData = {
            user: {
                name: user.name,
                email: user.email,
                nativeLanguage: user.nativeLanguage,
                learningLanguage: user.learningLanguage,
                createdAt: user.createdAt
            },
            stats: user.stats,
            vocabulary: user.vocabulary,
            exportDate: new Date()
        };
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename=lingualearn_backup_${user.name}_${Date.now()}.json`);
        res.json(exportData);
    } catch (error) {
        console.error('Ошибка экспорта:', error);
        res.status(500).json({ error: error.message });
    }
});
