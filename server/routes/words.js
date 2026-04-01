const express = require('express');
const router = express.Router();
const { wordsDB } = require('../data/wordsDB');

// Получить слова для урока на выбранном языке
router.get('/lesson/:language/:count', async (req, res) => {
    const language = req.params.language;
    const count = Math.min(parseInt(req.params.count) || 10, 30);
    
    // Проверяем, есть ли такой язык
    if (!wordsDB[language]) {
        return res.status(400).json({ error: `Язык "${language}" не поддерживается` });
    }
    
    // Берём слова из базы для этого языка
    const langWords = [...wordsDB[language]];
    
    // Перемешиваем
    const shuffled = langWords.sort(() => 0.5 - Math.random());
    const lessonWords = shuffled.slice(0, count);
    
    res.json(lessonWords);
});

// Получить список доступных языков
router.get('/languages', (req, res) => {
    const languages = [
        { code: 'english', name: 'English', flag: '🇬🇧' },
        { code: 'spanish', name: 'Español', flag: '🇪🇸' },
        { code: 'french', name: 'Français', flag: '🇫🇷' },
        { code: 'german', name: 'Deutsch', flag: '🇩🇪' },
        { code: 'kazakh', name: 'Қазақша', flag: '🇰🇿' }
    ];
    res.json(languages);
});

module.exports = router;
