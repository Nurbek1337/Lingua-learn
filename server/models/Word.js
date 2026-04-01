const mongoose = require('mongoose');

const wordSchema = new mongoose.Schema({
    word: { type: String, required: true },
    translation: { type: String, required: true },
    language: { type: String, required: true },
    level: { type: String, enum: ['A1','A2','B1','B2','C1','C2'], required: true },
    examples: [{ sentence: String, translation: String }]
});

module.exports = mongoose.model('Word', wordSchema);
