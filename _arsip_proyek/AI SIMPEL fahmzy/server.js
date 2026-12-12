require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const fetch = require('node-fetch');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// --- DATABASE SQLITE (UNTUK LOGIN / REGISTER) ---
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Gagal terhubung ke database:', err.message);
});

db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
)`);

app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: 'Isi semua data!' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hashedPassword], function(err) {
            if (err) return res.status(400).json({ success: false, message: 'Username sudah digunakan!' });
            res.json({ success: true, message: 'Registrasi berhasil!' });
        });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (err || !user) return res.status(400).json({ success: false, message: 'Akun tidak ditemukan!' });
        
        const match = await bcrypt.compare(password, user.password);
        if (match) {
            res.json({ success: true, message: 'Login berhasil!', username: user.username });
        } else {
            res.status(400).json({ success: false, message: 'Password salah!' });
        }
    });
});

// --- ENDPOINT AI (API KEY AMAN DISIMPAN DI SINI) ---
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.post('/api/chat', async (req, res) => {
    try {
        const { modelChoice, contents } = req.body;
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelChoice}:generateContent?key=${GEMINI_API_KEY}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: contents })
        });
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: { message: "Gagal terhubung ke server AI." } });
    }
});

app.listen(process.env.PORT || 7700, () => {
    console.log(`Server backend aktif di port ${process.env.PORT || 7700}`);
});
