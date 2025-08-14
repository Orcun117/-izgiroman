const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const path = require('path');
const router = express.Router();

// Kayıt sayfasını göster
router.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/register.html'));
});

// Kayıt formu gönderilince çalışır
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Şifreyi şifrele
    const hashedPassword = await bcrypt.hash(password, 10);

    // Veritabanına kullanıcıyı kaydet
    const sql = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
    db.query(sql, [username, email, hashedPassword], (err, result) => {
      if (err) {
        console.error(err);
        return res.send('Hata oluştu.');
      }
      res.redirect('/login');
    });
  } catch (error) {
    res.send('Sunucu hatası.');
  }
});

// Giriş sayfasını göster
router.get('/login', (req, res) => {
  const userId = req.session.user ? req.session.user.id : null;
  if (userId != null)
    res.redirect('/');

  res.sendFile(path.join(__dirname, '../views/login.html'));
});

// Giriş formu gönderilince çalışır
router.post('/girisyap', (req, res) => {
  const { email, password } = req.body;

  // Veritabanında kullanıcıyı bul
  const sql = 'SELECT * FROM users WHERE email = ?';
  db.query(sql, [email], async (err, results) => {
    if (err || results.length === 0) {
      return res.send('E-posta veya şifre yanlış.');
    }

    const user = results[0];

    // Şifreyi karşılaştır
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.send('E-posta veya şifre yanlış.');
    }

    // Giriş başarılı → oturumu kaydet
    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email
    };

    // Anasayfaya yönlendir
    res.redirect('/');
  });
});

// Çıkış yapma
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.send('Çıkış yapılırken hata oluştu.');
    }
    res.redirect('/');
  });
});

module.exports = router;