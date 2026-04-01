const express = require('express');
const app = express();

app.get('/api/users/test', (req, res) => {
    console.log('🔥 ТЕСТОВЫЙ РОУТ СРАБОТАЛ!');
    res.json({ message: 'users api работает!' });
});

app.get('/api/test', (req, res) => {
    res.json({ message: 'Сервер работает!' });
});

const PORT = 5001;
app.listen(PORT, () => {
    console.log(`🚀 Тестовый сервер на http://localhost:${PORT}`);
});
