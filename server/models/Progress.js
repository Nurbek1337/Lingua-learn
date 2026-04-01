const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    word: { type: mongoose.Schema.Types.ObjectId, ref: 'Word', required: true },
    repetition: { type: Number, default: 0 },
    easeFactor: { type: Number, default: 2.5 },
    interval: { type: Number, default: 1 },
    nextReview: { type: Date, default: Date.now },
    correctCount: { type: Number, default: 0 },
    wrongCount: { type: Number, default: 0 }
});

progressSchema.methods.calculateNextReview = function(quality) {
    if (quality >= 3) {
        if (this.repetition === 0) this.interval = 1;
        else if (this.repetition === 1) this.interval = 6;
        else this.interval = Math.round(this.interval * this.easeFactor);
        this.repetition++;
    } else {
        this.repetition = 0;
        this.interval = 1;
    }
    this.nextReview = new Date(Date.now() + this.interval * 24 * 60 * 60 * 1000);
    return this;
};

module.exports = mongoose.model('Progress', progressSchema);
