const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    nativeLanguage: { type: String, default: 'ru' },
    learningLanguage: { type: String, default: 'english' },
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
        timesReviewed: { type: Number, default: 1 }
    }]
});

// Хэширование пароля перед сохранением
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) {
        next(err);
    }
});

// Метод для сравнения пароля (ОБЯЗАТЕЛЕН ДЛЯ ВХОДА)
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
