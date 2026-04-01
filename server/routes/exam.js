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

// Аудио вопросы для всех языков
const audioQuestions = {
    english: [
        { text: 'The weather is beautiful today.', correct: 'The weather is beautiful today.' },
        { text: 'I would like to order a pizza.', correct: 'I would like to order a pizza.' },
        { text: 'Could you please help me with this?', correct: 'Could you please help me with this?' },
        { text: 'I have never been to Paris before.', correct: 'I have never been to Paris before.' },
        { text: 'She is the best teacher I have ever had.', correct: 'She is the best teacher I have ever had.' },
        { text: 'We should leave early to avoid traffic.', correct: 'We should leave early to avoid traffic.' }
    ],
    spanish: [
        { text: 'El clima está hermoso hoy.', correct: 'El clima está hermoso hoy.' },
        { text: 'Me gustaría pedir una pizza.', correct: 'Me gustaría pedir una pizza.' },
        { text: '¿Podrías ayudarme con esto?', correct: '¿Podrías ayudarme con esto?' },
        { text: 'Nunca he estado en París antes.', correct: 'Nunca he estado en París antes.' },
        { text: 'Ella es la mejor profesora que he tenido.', correct: 'Ella es la mejor profesora que he tenido.' },
        { text: 'Deberíamos salir temprano para evitar el tráfico.', correct: 'Deberíamos salir temprano para evitar el tráfico.' }
    ],
    french: [
        { text: 'Le temps est magnifique aujourd\'hui.', correct: 'Le temps est magnifique aujourd\'hui.' },
        { text: 'Je voudrais commander une pizza.', correct: 'Je voudrais commander une pizza.' },
        { text: 'Pourriez-vous m\'aider avec ça?', correct: 'Pourriez-vous m\'aider avec ça?' },
        { text: 'Je ne suis jamais allé à Paris avant.', correct: 'Je ne suis jamais allé à Paris avant.' },
        { text: 'Elle est la meilleure professeure que j\'aie jamais eue.', correct: 'Elle est la meilleure professeure que j\'aie jamais eue.' },
        { text: 'Nous devrions partir tôt pour éviter les embouteillages.', correct: 'Nous devrions partir tôt pour éviter les embouteillages.' }
    ],
    german: [
        { text: 'Das Wetter ist heute wunderschön.', correct: 'Das Wetter ist heute wunderschön.' },
        { text: 'Ich möchte eine Pizza bestellen.', correct: 'Ich möchte eine Pizza bestellen.' },
        { text: 'Könntest du mir bitte dabei helfen?', correct: 'Könntest du mir bitte dabei helfen?' },
        { text: 'Ich war noch nie in Paris.', correct: 'Ich war noch nie in Paris.' },
        { text: 'Sie ist die beste Lehrerin, die ich je hatte.', correct: 'Sie ist die beste Lehrerin, die ich je hatte.' },
        { text: 'Wir sollten früh losfahren, um Staus zu vermeiden.', correct: 'Wir sollten früh losfahren, um Staus zu vermeiden.' }
    ],
    kazakh: [
        { text: 'Бүгін ауа райы тамаша.', correct: 'Бүгін ауа райы тамаша.' },
        { text: 'Мен пицца тапсырғым келеді.', correct: 'Мен пицца тапсырғым келеді.' },
        { text: 'Маған осыған көмектесе аласыз ба?', correct: 'Маған осыған көмектесе аласыз ба?' },
        { text: 'Мен бұрын Парижде болған емеспін.', correct: 'Мен бұрын Парижде болған емеспін.' },
        { text: 'Ол менде болған ең жақсы мұғалім.', correct: 'Ол менде болған ең жақсы мұғалім.' },
        { text: 'Тығынықтан аулақ болу үшін ерте кетуіміз керек.', correct: 'Тығынықтан аулақ болу үшін ерте кетуіміз керек.' }
    ]
};

// База слов
const getWordsForLevel = (language, level) => {
    const langWords = wordsDB[language] || wordsDB.english;
    const shuffled = [...langWords].sort(() => 0.5 - Math.random());
    
    if (level === 'A1') return shuffled.slice(0, 10);
    if (level === 'A2') return shuffled.slice(0, 15);
    if (level === 'B1') return shuffled.slice(0, 20);
    if (level === 'B2') return shuffled.slice(0, 25);
    return shuffled.slice(0, 30);
};

// Грамматические вопросы по уровням
const grammarByLevel = {
    A1: [
        { question: 'I ___ to school every day.', options: ['go', 'goes', 'going', 'went'], correct: 'go' },
        { question: 'She ___ playing piano now.', options: ['am', 'is', 'are', 'be'], correct: 'is' },
        { question: '___ you like ice cream?', options: ['Does', 'Do', 'Is', 'Are'], correct: 'Do' },
        { question: 'I have ___ apple.', options: ['a', 'an', 'the', '---'], correct: 'an' },
        { question: 'He ___ to the cinema yesterday.', options: ['go', 'goes', 'went', 'going'], correct: 'went' }
    ],
    A2: [
        { question: 'They ___ already finished their homework.', options: ['has', 'have', 'is', 'are'], correct: 'have' },
        { question: 'This is ___ best day of my life!', options: ['a', 'an', 'the', '---'], correct: 'the' },
        { question: 'We ___ going to the park tomorrow.', options: ['am', 'is', 'are', 'be'], correct: 'are' },
        { question: 'She can ___ very fast.', options: ['run', 'runs', 'running', 'ran'], correct: 'run' },
        { question: 'Where ___ you born?', options: ['was', 'were', 'is', 'are'], correct: 'were' }
    ],
    B1: [
        { question: 'If I ___ you, I would study harder.', options: ['was', 'were', 'am', 'is'], correct: 'were' },
        { question: 'She ___ to the party if she had time.', options: ['will come', 'would come', 'came', 'comes'], correct: 'would come' },
        { question: 'I wish I ___ more time.', options: ['have', 'had', 'has', 'having'], correct: 'had' },
        { question: 'By next year, I ___ here for 5 years.', options: ['will work', 'will have worked', 'work', 'worked'], correct: 'will have worked' },
        { question: 'The movie ___ by the time we arrived.', options: ['started', 'had started', 'has started', 'was starting'], correct: 'had started' }
    ]
};

// Антонимы для A2
const antonyms = {
    english: [
        { word: 'happy', options: ['sad', 'glad', 'angry', 'tired'], correct: 'sad' },
        { word: 'big', options: ['small', 'tiny', 'large', 'huge'], correct: 'small' },
        { word: 'fast', options: ['slow', 'quick', 'rapid', 'swift'], correct: 'slow' },
        { word: 'good', options: ['bad', 'excellent', 'great', 'wonderful'], correct: 'bad' },
        { word: 'expensive', options: ['cheap', 'costly', 'dear', 'pricey'], correct: 'cheap' },
        { word: 'difficult', options: ['easy', 'hard', 'tough', 'complex'], correct: 'easy' },
        { word: 'hot', options: ['cold', 'warm', 'boiling', 'scorching'], correct: 'cold' }
    ],
    spanish: [
        { word: 'feliz', options: ['triste', 'contento', 'alegre', 'emocionado'], correct: 'triste' },
        { word: 'grande', options: ['pequeño', 'enorme', 'gigante', 'inmenso'], correct: 'pequeño' },
        { word: 'rápido', options: ['lento', 'veloz', 'rápido', 'ligero'], correct: 'lento' },
        { word: 'bueno', options: ['malo', 'excelente', 'genial', 'estupendo'], correct: 'malo' },
        { word: 'caro', options: ['barato', 'costoso', 'valioso', 'económico'], correct: 'barato' },
        { word: 'difícil', options: ['fácil', 'complejo', 'duro', 'arduo'], correct: 'fácil' }
    ],
    french: [
        { word: 'heureux', options: ['triste', 'joyeux', 'content', 'ravi'], correct: 'triste' },
        { word: 'grand', options: ['petit', 'énorme', 'immense', 'gigantesque'], correct: 'petit' },
        { word: 'rapide', options: ['lent', 'vite', 'rapide', 'prompt'], correct: 'lent' },
        { word: 'bon', options: ['mauvais', 'excellent', 'super', 'génial'], correct: 'mauvais' },
        { word: 'cher', options: ['bon marché', 'coûteux', 'précieux', 'dispendieux'], correct: 'bon marché' }
    ],
    german: [
        { word: 'glücklich', options: ['traurig', 'fröhlich', 'zufrieden', 'optimistisch'], correct: 'traurig' },
        { word: 'groß', options: ['klein', 'riesig', 'gewaltig', 'massiv'], correct: 'klein' },
        { word: 'schnell', options: ['langsam', 'flink', 'rasch', 'geschwind'], correct: 'langsam' },
        { word: 'gut', options: ['schlecht', 'ausgezeichnet', 'hervorragend', 'fantastisch'], correct: 'schlecht' },
        { word: 'teuer', options: ['billig', 'kostspielig', 'wertvoll', 'hochwertig'], correct: 'billig' }
    ],
    kazakh: [
        { word: 'бақытты', options: ['мұңды', 'қуанышты', 'шат', 'көңілді'], correct: 'мұңды' },
        { word: 'үлкен', options: ['кішкентай', 'зор', 'алып', 'кесек'], correct: 'кішкентай' },
        { word: 'жылдам', options: ['баяу', 'жүйрік', 'шапшаң', 'түйе'], correct: 'баяу' },
        { word: 'жақсы', options: ['жаман', 'керемет', 'тамаша', 'өте жақсы'], correct: 'жаман' },
        { word: 'қымбат', options: ['арзан', 'құнды', 'бағалы', 'қадірлі'], correct: 'арзан' }
    ]
};

// Контекстные вопросы для B1 (для всех языков)
const contextQuestions = {
    english: [
        { sentence: 'I eat an ___ every morning.', blank: 'apple' },
        { sentence: 'My ___ likes to sleep on the sofa.', blank: 'cat' },
        { sentence: 'I take my ___ for a walk every evening.', blank: 'dog' },
        { sentence: 'The ___ is shining brightly today.', blank: 'sun' },
        { sentence: 'I am reading an interesting ___ right now.', blank: 'book' }
    ],
    spanish: [
        { sentence: 'Como una ___ cada mañana.', blank: 'manzana' },
        { sentence: 'Mi ___ duerme en el sofá.', blank: 'gato' },
        { sentence: 'El ___ brilla hoy.', blank: 'sol' },
        { sentence: 'Estoy leyendo un ___ interesante.', blank: 'libro' }
    ],
    french: [
        { sentence: 'Je mange une ___ chaque matin.', blank: 'pomme' },
        { sentence: 'Mon ___ dort sur le canapé.', blank: 'chat' },
        { sentence: 'Le ___ brille aujourd\'hui.', blank: 'soleil' },
        { sentence: 'Je lis un ___ intéressant.', blank: 'livre' }
    ],
    german: [
        { sentence: 'Ich esse jeden Morgen einen ___.', blank: 'Apfel' },
        { sentence: 'Meine ___ schläft auf dem Sofa.', blank: 'Katze' },
        { sentence: 'Die ___ scheint heute.', blank: 'Sonne' },
        { sentence: 'Ich lese ein interessantes ___.', blank: 'Buch' }
    ],
    kazakh: [
        { sentence: 'Мен таң сайын ___ жеймін.', blank: 'алма' },
        { sentence: 'Менің ___ диванда ұйықтайды.', blank: 'мысық' },
        { sentence: 'Бүгін ___ жарқырап тұр.', blank: 'күн' },
        { sentence: 'Мен қызықты ___ оқып жатырмын.', blank: 'кітап' }
    ]
};

function getRandomItems(arr, count) {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

// Генерация вопросов по уровню
function generateQuestions(language, level, langWords) {
    const questions = [];
    let wordList = getWordsForLevel(language, level);
    
    // A1: только перевод слов (5 вопросов)
    if (level === 'A1') {
        const selectedWords = getRandomItems(wordList, 5);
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
    
    // A2: перевод + антонимы (8 вопросов)
    if (level === 'A2') {
        // 4 перевода
        const selectedWords = getRandomItems(wordList, 4);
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
        
        // 4 антонима
        const antList = antonyms[language] || antonyms.english;
        const selectedAnts = getRandomItems(antList, 4);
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
    
    // B1: перевод + антонимы + контекст + грамматика (12 вопросов)
    if (level === 'B1') {
        // 3 перевода
        const selectedWords = getRandomItems(wordList, 3);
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
        const antList = antonyms[language] || antonyms.english;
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
        const context = contextQuestions[language] || contextQuestions.english;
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
        
        // 3 грамматики
        const grammar = grammarByLevel.B1;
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
    }
    
    // B2: перевод + антонимы + контекст + грамматика + аудио-выбор (15 вопросов)
    if (level === 'B2') {
        // 3 перевода
        const selectedWords = getRandomItems(wordList, 3);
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
        const antList = antonyms[language] || antonyms.english;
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
        const context = contextQuestions[language] || contextQuestions.english;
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
        const grammar = grammarByLevel.B1;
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
        
        // 5 аудио-вопросов (выбор из 4 вариантов)
        const audioList = audioQuestions[language] || audioQuestions.english;
        const selectedAudio = getRandomItems(audioList, 5);
        selectedAudio.forEach((audio) => {
            const wrongOptions = audioList.filter(a => a.text !== audio.text).slice(0, 3).map(a => a.text);
            const options = [audio.text, ...wrongOptions].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'audio',
                question: `Прослушай аудио и выбери правильный вариант:`,
                audioText: audio.text,
                options: options,
                correctAnswer: audio.text
            });
        });
    }
    
    // C1: всё из B2 + написание под диктовку (20 вопросов)
    if (level === 'C1') {
        // 2 перевода
        const selectedWords = getRandomItems(wordList, 2);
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
        const antList = antonyms[language] || antonyms.english;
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
        const context = contextQuestions[language] || contextQuestions.english;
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
        const grammar = grammarByLevel.B1;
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
        
        // 6 аудио-вопросов (выбор из 4 вариантов)
        const audioList = audioQuestions[language] || audioQuestions.english;
        const selectedAudio = getRandomItems(audioList, 6);
        selectedAudio.forEach((audio) => {
            const wrongOptions = audioList.filter(a => a.text !== audio.text).slice(0, 3).map(a => a.text);
            const options = [audio.text, ...wrongOptions].sort(() => 0.5 - Math.random());
            
            questions.push({
                id: questions.length + 1,
                word: '',
                type: 'audio',
                question: `Прослушай аудио и выбери правильный вариант:`,
                audioText: audio.text,
                options: options,
                correctAnswer: audio.text
            });
        });
        
        // 5 диктантов (написание услышанного)
        const dictationList = audioQuestions[language] || audioQuestions.english;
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
    
    return questions.sort(() => 0.5 - Math.random());
}

// Получить вопросы для экзамена
router.get('/questions/:language/:level', async (req, res) => {
    const { language, level } = req.params;
    
    if (!wordsDB[language]) {
        return res.status(400).json({ error: 'Язык не поддерживается' });
    }
    
    const langWords = [...wordsDB[language]];
    const questions = generateQuestions(language, level, langWords);
    
    res.json({
        language,
        level: level,
        questions: questions,
        totalQuestions: questions.length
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
