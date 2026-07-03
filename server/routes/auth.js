const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../config/logger');

router.post('/register', async (req, res) => {
    logger.info(`Регистрация: ${req.body.email}`);
    try {
        const { name, email, password } = req.body;
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            logger.warn(`Попытка регистрации с существующим email: ${email}`);
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        
        const user = new User({ name, email, password });
        await user.save();
        
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
        
        logger.info(`Пользователь зарегистрирован: ${email}`);
        res.status(201).json({ 
            token, 
            user: { id: user._id, name: user.name, email: user.email } 
        });
    } catch (error) {
        logger.error(`Ошибка регистрации: ${error.message}`, { stack: error.stack });
        res.status(500).json({ error: error.message });
    }
});

router.post('/login', async (req, res) => {
    logger.info(`Попытка входа: ${req.body.email}`);
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            logger.warn(`Неверный email при входе: ${email}`);
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            logger.warn(`Неверный пароль для: ${email}`);
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
        
        logger.info(`Успешный вход: ${email}`);
        res.json({ 
            token, 
            user: { id: user._id, name: user.name, email: user.email } 
        });
    } catch (error) {
        logger.error(`Ошибка входа: ${error.message}`, { stack: error.stack });
        res.status(500).json({ error: error.message });
    }
});

router.get('/me', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        logger.warn('Попытка доступа без токена');
        return res.status(401).json({ error: 'Не авторизован' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        
        if (!user) {
            logger.warn(`Пользователь не найден: ${decoded.id}`);
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        logger.debug(`Данные пользователя: ${user.email}`);
        res.json(user);
    } catch (error) {
        logger.error(`Ошибка получения пользователя: ${error.message}`);
        res.status(401).json({ error: 'Недействительный токен' });
    }
});

module.exports = router;
