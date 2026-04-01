const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    nativeLanguage: { type: String, default: 'ru' },
    learningLanguage: { type: String, default: 'english' }, // ← выбранный язык для изучения
    createdAt: { type: Date, default: Date.now },
    stats: {
        wordsLearned: { type: Number, default: 0 },
        currentStreak: { type: Number, default: 0 },
        longestStreak: { type: Number, default: 0 },
        lastStudyDate: { type: Date, default: null },
        level: { type: String, default: 'A1' },
        todayLearned: { type: Number, default: 0 },
        dailyGoal: { type: Number, default: 10 }
    },
    vocabulary: [{
        word: { type: String, required: true },
        translation: { type: String, required: true },
        example: { type: String, default: '' },
        learnedAt: { type: Date, default: Date.now },
        timesReviewed: { type: Number, default: 1 },
        language: { type: String, default: 'english' } // ← язык слова
    }]
});

module.exports = mongoose.model('User', userSchema);
