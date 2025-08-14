const express = require('express');
const router = express.Router();
const path = require('path');
const db = require('../db');
const ensureAuthenticated = require('../middlewares/authMiddleware'); 


router.get('/profile', ensureAuthenticated, async (req, res) => {
    const userId = req.session.user.id; 

    try {

        const userSql = 'SELECT id, username, email FROM users WHERE id = ?';
        const [userResults] = await db.promise().query(userSql, [userId]);

        if (userResults.length === 0) {
            return res.status(404).send('Kullanıcı bulunamadı.');
        }

        const user = userResults[0];

        const comicsSql = 'SELECT id, title, image_path, description, uploaded_at FROM comics WHERE user_id = ? ORDER BY uploaded_at DESC';
        const [comicResults] = await db.promise().query(comicsSql, [userId]);

        let comicsHtml = '';
        if (comicResults.length > 0) {
            comicResults.forEach(comic => {
                comicsHtml += `
                    <div class="gallery-item profile-comic-item">
                        <a href="/comic/${comic.id}">
                            <h3>${comic.title}</h3>
                            <img src="/uploads/${comic.image_path}" alt="${comic.title}" />
                        </a>
                        ${comic.description ? `<p class="comic-description">${comic.description}</p>` : ''}
                        <p class="uploaded-at">Yüklendi: ${new Date(comic.uploaded_at).toLocaleDateString('tr-TR')}</p>
                    </div>
                `;
            });
        } else {
            comicsHtml = '<p class="no-comics-message">Henüz bir çizim yüklemediniz.</p>';
        }


        let html = `
            <!DOCTYPE html>
            <html lang="tr">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Profilim - Çizgi Roman Paylaşım Sitesi</title>
                <link rel="stylesheet" href="/style.css">
            </head>
            <body>
                <div class="pow-effect">SENİN!</div>
                
                <div class="container">
                    <h1 class="profile-title">🌟 Profilim</h1>
                    
                    <nav>
                        <a href="/" class="button">Ana Sayfa</a>
                        <a href="/gallery" class="button">Galeri</a>
                        <a href="/upload" class="button">Çizim Yükle</a>
                        <a href="/logout" class="button">Çıkış Yap</a>
                    </nav>

                    <div class="profile-info-card">
                        <h2>${user.username}</h2>
                        <p><strong>E-posta:</strong> ${user.email}</p>
                        <p><strong>Toplam Çizim:</strong> ${comicResults.length}</p>
                        <a href="/settings" class="button profile-edit-button">Ayarları Düzenle</a>
                    </div>

                    <div class="user-comics-section">
                        <h3 class="section-title">Yüklediğim Çizimler 🖼️</h3>
                        <div class="gallery-container profile-gallery-container">
                            ${comicsHtml}
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;
        res.send(html);

    } catch (error) {
        console.error('Profil bilgileri veya çizimler çekilirken hata:', error);
        res.status(500).send('Profil yüklenirken bir hata oluştu.');
    }
});

module.exports = router;