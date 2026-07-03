const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { wordsDB } = require('../data/wordsDB');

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

// Проверка доступности экзамена
router.get('/check-availability/:level', authenticate, async (req, res) => {
    const { level } = req.params;
    const user = await User.findById(req.userId);
    
    if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
    
    const requiredWords = {
        'A1': 0,
        'A2': 50,
        'B1': 150,
        'B2': 300,
        'C1': 500
    };
    
    const required = requiredWords[level] || 0;
    const isAvailable = user.stats.wordsLearned >= required;
    
    res.json({
        level: level,
        requiredWords: required,
        currentWords: user.stats.wordsLearned,
        isAvailable: isAvailable,
        message: isAvailable ? 'Доступно' : `Нужно выучить ещё ${required - user.stats.wordsLearned} слов`
    });
});

// Грамматика для КАЖДОГО языка отдельно
const grammarByLanguage = {
    english: [
        { question: 'I ___ to school every day.', options: ['go', 'goes', 'going', 'went'], correct: 'go' },
        { question: 'She ___ playing piano now.', options: ['am', 'is', 'are', 'be'], correct: 'is' },
        { question: 'They ___ already finished.', options: ['has', 'have', 'is', 'are'], correct: 'have' }
    ],
    spanish: [
        { question: 'Yo ___ a la escuela todos los días.', options: ['voy', 'vas', 'va', 'vamos'], correct: 'voy' },
        { question: 'Ella ___ tocando el piano.', options: ['estoy', 'estás', 'está', 'estamos'], correct: 'está' },
        { question: 'Ellos ya ___ terminado.', options: ['han', 'has', 'ha', 'hemos'], correct: 'han' }
    ],
    french: [
        { question: 'Je ___ à l\'école tous les jours.', options: ['vais', 'vas', 'va', 'allons'], correct: 'vais' },
        { question: 'Elle ___ jouer du piano.', options: ['est', 'sont', 'sommes', 'êtes'], correct: 'est' },
        { question: 'Ils ont déjà ___ leur devoir.', options: ['fini', 'finis', 'finie', 'finies'], correct: 'fini' }
    ],
    german: [
        { question: 'Ich ___ jeden Tag zur Schule.', options: ['gehe', 'gehst', 'geht', 'gehen'], correct: 'gehe' },
        { question: 'Sie ___ jetzt Klavier spielen.', options: ['ist', 'sind', 'bin', 'seid'], correct: 'ist' },
        { question: 'Sie haben schon ___ .', options: ['gemacht', 'machen', 'macht', 'mache'], correct: 'gemacht' }
    ],
    kazakh: [
        { question: 'Мен күн сайын мектепке ___', options: ['барамын', 'барасың', 'барады', 'барамыз'], correct: 'барамын' },
        { question: 'Ол қазір фортепианода ___', options: ['ойнайды', 'ойнаймын', 'ойнайсың', 'ойнаймыз'], correct: 'ойнайды' },
        { question: 'Олар үй тапсырмасын ___', options: ['жасады', 'жасадым', 'жасадың', 'жасадық'], correct: 'жасады' }
    ]
};

// Антонимы для КАЖДОГО языка отдельно
const antonymsByLanguage = {
    english: [
        { word: 'happy', options: ['sad', 'glad', 'angry', 'tired'], correct: 'sad' },
        { word: 'big', options: ['small', 'tiny', 'large', 'huge'], correct: 'small' },
        { word: 'fast', options: ['slow', 'quick', 'rapid', 'swift'], correct: 'slow' }
    ],
    spanish: [
        { word: 'feliz', options: ['triste', 'contento', 'alegre', 'emocionado'], correct: 'triste' },
        { word: 'grande', options: ['pequeño', 'enorme', 'gigante', 'inmenso'], correct: 'pequeño' },
        { word: 'rápido', options: ['lento', 'veloz', 'rápido', 'ligero'], correct: 'lento' }
    ],
    french: [
        { word: 'heureux', options: ['triste', 'joyeux', 'content', 'ravi'], correct: 'triste' },
        { word: 'grand', options: ['petit', 'énorme', 'immense', 'gigantesque'], correct: 'petit' },
        { word: 'rapide', options: ['lent', 'vite', 'rapide', 'prompt'], correct: 'lent' }
    ],
    german: [
        { word: 'glücklich', options: ['traurig', 'fröhlich', 'zufrieden', 'optimistisch'], correct: 'traurig' },
        { word: 'groß', options: ['klein', 'riesig', 'gewaltig', 'massiv'], correct: 'klein' },
        { word: 'schnell', options: ['langsam', 'flink', 'rasch', 'geschwind'], correct: 'langsam' }
    ],
    kazakh: [
        { word: 'бақытты', options: ['мұңды', 'қуанышты', 'шат', 'көңілді'], correct: 'мұңды' },
        { word: 'үлкен', options: ['кішкентай', 'зор', 'алып', 'кесек'], correct: 'кішкентай' },
        { word: 'жылдам', options: ['баяу', 'жүйрік', 'шапшаң', 'түйе'], correct: 'баяу' }
    ]
};

// Контекстные вопросы для КАЖДОГО языка
const contextByLanguage = {
    english: [
        { sentence: 'I eat an ___ every morning.', blank: 'apple' },
        { sentence: 'My ___ likes to sleep.', blank: 'cat' },
        { sentence: 'The ___ is shining.', blank: 'sun' }
    ],
    spanish: [
        { sentence: 'Como una ___ cada mañana.', blank: 'manzana' },
        { sentence: 'Mi ___ duerme en el sofá.', blank: 'gato' },
        { sentence: 'El ___ brilla hoy.', blank: 'sol' }
    ],
    french: [
        { sentence: 'Je mange une ___ chaque matin.', blank: 'pomme' },
        { sentence: 'Mon ___ dort sur le canapé.', blank: 'chat' },
        { sentence: 'Le ___ brille aujourd\'hui.', blank: 'soleil' }
    ],
    german: [
        { sentence: 'Ich esse einen ___ jeden Morgen.', blank: 'Apfel' },
        { sentence: 'Meine ___ schläft auf dem Sofa.', blank: 'Katze' },
        { sentence: 'Die ___ scheint heute.', blank: 'Sonne' }
    ],
    kazakh: [
        { sentence: 'Мен таң сайын ___ жеймін.', blank: 'алма' },
        { sentence: 'Менің ___ диванда ұйықтайды.', blank: 'мысық' },
        { sentence: 'Бүгін ___ жарқырап тұр.', blank: 'күн' }
    ]
};

// Аудио вопросы для каждого языка
const audioByLanguage = {
    english: [
        { text: 'The weather is beautiful today.', correct: 'The weather is beautiful today.' },
        { text: 'I would like to order a pizza.', correct: 'I would like to order a pizza.' }
    ],
    spanish: [
        { text: 'El clima está hermoso hoy.', correct: 'El clima está hermoso hoy.' },
        { text: 'Me gustaría pedir una pizza.', correct: 'Me gustaría pedir una pizza.' }
    ],
    french: [
        { text: 'Le temps est magnifique aujourd\'hui.', correct: 'Le temps est magnifique aujourd\'hui.' },
        { text: 'Je voudrais commander une pizza.', correct: 'Je voudrais commander une pizza.' }
    ],
    german: [
        { text: 'Das Wetter ist heute wunderschön.', correct: 'Das Wetter ist heute wunderschön.' },
        { text: 'Ich möchte eine Pizza bestellen.', correct: 'Ich möchte eine Pizza bestellen.' }
    ],
    kazakh: [
        { text: 'Бүгін ауа райы тамаша.', correct: 'Бүгін ауа райы тамаша.' },
        { text: 'Мен пицца тапсырғым келеді.', correct: 'Мен пицца тапсырғым келеді.' }
    ]
};

function getRandomItems(arr, count) {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

// Получить вопросы для экзамена
router.get('/questions/:language/:level', async (req, res) => {
    const { language, level } = req.params;
    
    if (!wordsDB[language]) {
        return res.status(400).json({ error: 'Язык не поддерживается' });
    }
    
    const langWords = [...wordsDB[language]];
    const questions = [];
    
    // A1: 5 вопросов (только перевод)
    if (level === 'A1') {
        const selectedWords = getRandomItems(langWords, 5);
        selectedWords.forEach((word) => {
            const otherWords = langWords.filter(w => w.word !== word.word);
            const otherTranslations = otherWords.map(w => w.translation);
            const uniqueTranslations = [...new Set(otherTranslations)];
            const randomTranslations = uniqueTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
            
            let options = [word.translation, ...randomTranslations];
            while (options.length < 4) options.push('???');
            options = options.sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: word.word,
                type: 'translation',
                question: `Что означает слово "${word.word}"?`,
                options: options,
                correctAnswer: word.translation
            });
        });
    }
    
    // A2: 8 вопросов (5 переводов + 3 антонима)
    if (level === 'A2') {
        // 5 переводов
        const selectedWords = getRandomItems(langWords, 5);
        selectedWords.forEach((word) => {
            const otherWords = langWords.filter(w => w.word !== word.word);
            const otherTranslations = otherWords.map(w => w.translation);
            const uniqueTranslations = [...new Set(otherTranslations)];
            const randomTranslations = uniqueTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
            
            let options = [word.translation, ...randomTranslations];
            while (options.length < 4) options.push('???');
            options = options.sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: word.word,
                type: 'translation',
                question: `Что означает слово "${word.word}"?`,
                options: options,
                correctAnswer: word.translation
            });
        });
        
        // 3 антонима
        const antList = antonymsByLanguage[language] || antonymsByLanguage.english;
        const selectedAnts = getRandomItems(antList, 3);
        selectedAnts.forEach((ant) => {
            questions.push({
                id: questions.length + 1,
                word: ant.word,
                type: 'antonym',
                question: `Выбери антоним слова "${ant.word}"`,
                options: ant.options,
                correctAnswer: ant.correct
            });
        });
    }
    
    // B1: 12 вопросов (4 перевода + 3 антонима + 3 контекста + 2 грамматики)
    if (level === 'B1') {
        // 4 перевода
        const selectedWords = getRandomItems(langWords, 4);
        selectedWords.forEach((word) => {
            const otherWords = langWords.filter(w => w.word !== word.word);
            const otherTranslations = otherWords.map(w => w.translation);
            const uniqueTranslations = [...new Set(otherTranslations)];
            const randomTranslations = uniqueTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
            
            let options = [word.translation, ...randomTranslations];
            while (options.length < 4) options.push('???');
            options = options.sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: word.word,
                type: 'translation',
                question: `Что означает слово "${word.word}"?`,
                options: options,
                correctAnswer: word.translation
            });
        });
        
        // 3 антонима
        const antList = antonymsByLanguage[language] || antonymsByLanguage.english;
        const selectedAnts = getRandomItems(antList, 3);
        selectedAnts.forEach((ant) => {
            questions.push({
                id: questions.length + 1,
                word: ant.word,
                type: 'antonym',
                question: `Выбери антоним слова "${ant.word}"`,
                options: ant.options,
                correctAnswer: ant.correct
            });
        });
        
        // 3 контекста
        const context = contextByLanguage[language] || contextByLanguage.english;
        const selectedContext = getRandomItems(context, 3);
        selectedContext.forEach((c) => {
            const otherWords = langWords.filter(w => w.word !== c.blank).slice(0, 3).map(w => w.word);
            const options = [c.blank, ...otherWords].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'context',
                question: `Вставь пропущенное слово: "${c.sentence}"`,
                options: options,
                correctAnswer: c.blank
            });
        });
        
        // 2 грамматики
        const grammar = grammarByLanguage[language] || grammarByLanguage.english;
        const selectedGrammar = getRandomItems(grammar, 2);
        selectedGrammar.forEach((g) => {
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'grammar',
                question: g.question,
                options: g.options,
                correctAnswer: g.correct
            });
        });
    }
    
    // B2: 15 вопросов (3 перевода + 2 антонима + 2 контекста + 3 грамматики + 5 аудио)
    if (level === 'B2') {
        // 3 перевода
        const selectedWords = getRandomItems(langWords, 3);
        selectedWords.forEach((word) => {
            const otherWords = langWords.filter(w => w.word !== word.word);
            const otherTranslations = otherWords.map(w => w.translation);
            const uniqueTranslations = [...new Set(otherTranslations)];
            const randomTranslations = uniqueTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
            
            let options = [word.translation, ...randomTranslations];
            while (options.length < 4) options.push('???');
            options = options.sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: word.word,
                type: 'translation',
                question: `Что означает слово "${word.word}"?`,
                options: options,
                correctAnswer: word.translation
            });
        });
        
        // 2 антонима
        const antList = antonymsByLanguage[language] || antonymsByLanguage.english;
        const selectedAnts = getRandomItems(antList, 2);
        selectedAnts.forEach((ant) => {
            questions.push({
                id: questions.length + 1,
                word: ant.word,
                type: 'antonym',
                question: `Выбери антоним слова "${ant.word}"`,
                options: ant.options,
                correctAnswer: ant.correct
            });
        });
        
        // 2 контекста
        const context = contextByLanguage[language] || contextByLanguage.english;
        const selectedContext = getRandomItems(context, 2);
        selectedContext.forEach((c) => {
            const otherWords = langWords.filter(w => w.word !== c.blank).slice(0, 3).map(w => w.word);
            const options = [c.blank, ...otherWords].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'context',
                question: `Вставь пропущенное слово: "${c.sentence}"`,
                options: options,
                correctAnswer: c.blank
            });
        });
        
        // 3 грамматики
        const grammar = grammarByLanguage[language] || grammarByLanguage.english;
        const selectedGrammar = getRandomItems(grammar, 3);
        selectedGrammar.forEach((g) => {
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'grammar',
                question: g.question,
                options: g.options,
                correctAnswer: g.correct
            });
        });
        
        // 5 аудио
        const audio = audioByLanguage[language] || audioByLanguage.english;
        const selectedAudio = getRandomItems(audio, 5);
        selectedAudio.forEach((a) => {
            const wrongOptions = audio.filter(aa => aa.text !== a.text).slice(0, 3).map(aa => aa.text);
            const options = [a.text, ...wrongOptions].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'audio',
                question: `Прослушай аудио и выбери правильный вариант:`,
                audioText: a.text,
                options: options,
                correctAnswer: a.text
            });
        });
    }
    
    // C1: 20 вопросов (2 перевода + 2 антонима + 2 контекста + 3 грамматики + 6 аудио + 5 диктантов)
    if (level === 'C1') {
        // 2 перевода
        const selectedWords = getRandomItems(langWords, 2);
        selectedWords.forEach((word) => {
            const otherWords = langWords.filter(w => w.word !== word.word);
            const otherTranslations = otherWords.map(w => w.translation);
            const uniqueTranslations = [...new Set(otherTranslations)];
            const randomTranslations = uniqueTranslations.sort(() => 0.5 - Math.random()).slice(0, 3);
            
            let options = [word.translation, ...randomTranslations];
            while (options.length < 4) options.push('???');
            options = options.sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: word.word,
                type: 'translation',
                question: `Что означает слово "${word.word}"?`,
                options: options,
                correctAnswer: word.translation
            });
        });
        
        // 2 антонима
        const antList = antonymsByLanguage[language] || antonymsByLanguage.english;
        const selectedAnts = getRandomItems(antList, 2);
        selectedAnts.forEach((ant) => {
            questions.push({
                id: questions.length + 1,
                word: ant.word,
                type: 'antonym',
                question: `Выбери антоним слова "${ant.word}"`,
                options: ant.options,
                correctAnswer: ant.correct
            });
        });
        
        // 2 контекста
        const context = contextByLanguage[language] || contextByLanguage.english;
        const selectedContext = getRandomItems(context, 2);
        selectedContext.forEach((c) => {
            const otherWords = langWords.filter(w => w.word !== c.blank).slice(0, 3).map(w => w.word);
            const options = [c.blank, ...otherWords].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'context',
                question: `Вставь пропущенное слово: "${c.sentence}"`,
                options: options,
                correctAnswer: c.blank
            });
        });
        
        // 3 грамматики
        const grammar = grammarByLanguage[language] || grammarByLanguage.english;
        const selectedGrammar = getRandomItems(grammar, 3);
        selectedGrammar.forEach((g) => {
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'grammar',
                question: g.question,
                options: g.options,
                correctAnswer: g.correct
            });
        });
        
        // 6 аудио
        const audio = audioByLanguage[language] || audioByLanguage.english;
        const selectedAudio = getRandomItems(audio, 6);
        selectedAudio.forEach((a) => {
            const wrongOptions = audio.filter(aa => aa.text !== a.text).slice(0, 3).map(aa => aa.text);
            const options = [a.text, ...wrongOptions].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'audio',
                question: `Прослушай аудио и выбери правильный вариант:`,
                audioText: a.text,
                options: options,
                correctAnswer: a.text
            });
        });
        
        // 5 диктантов
        const dictationList = audioByLanguage[language] || audioByLanguage.english;
        const selectedDictation = getRandomItems(dictationList, 5);
        selectedDictation.forEach((d) => {
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'dictation',
                question: `Прослушай аудио и напиши, что ты услышал:`,
                audioText: d.text,
                correctAnswer: d.text
            });
        });
    }
    
    // Перемешиваем все вопросы
    const finalQuestions = questions.sort(() => 0.5 - Math.random());
    
    res.json({
        language,
        level: level,
        questions: finalQuestions,
        totalQuestions: finalQuestions.length
    });
});

// Проверить результаты экзамена
router.post('/check', authenticate, async (req, res) => {
    try {
        const { answers, language, level } = req.body;
        const user = await User.findById(req.userId);
        
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        
        let correctCount = 0;
        const results = [];
        
        for (const answer of answers) {
            const isCorrect = answer.userAnswer === answer.correctAnswer;
            if (isCorrect) correctCount++;
            results.push({
                questionId: answer.id,
                word: answer.word || 'question',
                userAnswer: answer.userAnswer,
                correctAnswer: answer.correctAnswer,
                isCorrect
            });
        }
        
        const percentage = (correctCount / answers.length) * 100;
        
        let newLevel = level;
        let levelChanged = false;
        
        if (percentage >= 75) {
            if (level === 'A1') newLevel = 'A2';
            else if (level === 'A2') newLevel = 'B1';
            else if (level === 'B1') newLevel = 'B2';
            else if (level === 'B2') newLevel = 'C1';
            levelChanged = (newLevel !== level);
        } else if (percentage < 40) {
            if (level === 'A2') newLevel = 'A1';
            else if (level === 'B1') newLevel = 'A2';
            else if (level === 'B2') newLevel = 'B1';
            else if (level === 'C1') newLevel = 'B2';
            levelChanged = (newLevel !== level);
        }
        
        if (levelChanged) {
            user.stats.level = newLevel;
            await user.save();
        }
        
        let message = '';
        if (percentage >= 75) {
            if (levelChanged) {
                message = `🎉 Отлично! ${Math.round(percentage)}% правильных. Твой уровень повышен до ${newLevel}!`;
            } else {
                message = `🎉 Отлично! ${Math.round(percentage)}% правильных. Ты отлично знаешь уровень ${newLevel}!`;
            }
        } else if (percentage >= 55) {
            message = `👍 Хорошо! ${Math.round(percentage)}% правильных. Ещё немного до следующего уровня!`;
        } else if (percentage >= 40) {
            message = `📚 ${Math.round(percentage)}% правильных. Повтори материал и попробуй снова.`;
        } else {
            if (levelChanged) {
                message = `💪 ${Math.round(percentage)}% правильных. Рекомендуем начать с уровня ${newLevel}.`;
            } else {
                message = `💪 ${Math.round(percentage)}% правильных. Нужно больше практики!`;
            }
        }
        
        res.json({
            score: correctCount,
            total: answers.length,
            percentage: percentage,
            level: level,
            newLevel: newLevel,
            levelChanged: levelChanged,
            results: results,
            message: message
        });
    } catch (error) {
        console.error('Ошибка проверки экзамена:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;