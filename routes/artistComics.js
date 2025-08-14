
const express = require('express');
const router = express.Router();
const db = require('../db'); 


router.get('/:userId', async (req, res) => {
    const userId = req.params.userId; 

    try {

        const userSql = 'SELECT username FROM users WHERE id = ?';
        const [userResults] = await db.promise().query(userSql, [userId]);

        if (userResults.length === 0) {
            return res.status(404).send(`
                <!DOCTYPE html>
                <html lang="tr">
                <head>
                    <meta charset="UTF-8">
                    <title>Sanatçı Bulunamadı</title>
                    <link rel="stylesheet" href="/style.css">
                </head>
                <body>
                    <div class="container">
                        <h1>404 - Sanatçı Bulunamadı 😞</h1>
                        <p>Aradığınız sanatçı maalesef bulunamadı.</p>
                        <nav>
                            <a href="/gallery" class="button">Galeriyi Gör</a>
                            <a href="/" class="button">Ana Sayfa</a>
                        </nav>
                    </div>
                </body>
                </html>
            `);
        }

        const artistUsername = userResults[0].username;


        const comicsSql = 'SELECT id, title, image_path, description, uploaded_at FROM comics WHERE user_id = ? ORDER BY uploaded_at DESC';
        const [comicResults] = await db.promise().query(comicsSql, [userId]);

        let comicsHtml = '';
        if (comicResults.length > 0) {
            comicResults.forEach(comic => {
                comicsHtml += `
                    <div class="gallery-item artist-comic-item">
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
            comicsHtml = '<p class="no-comics-message">Bu sanatçının henüz bir çizimi bulunmamaktadır.</p>';
        }


        let html = `
            <!DOCTYPE html>
            <html lang="tr">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${artistUsername}'in Çizimleri - Çizgi Roman Paylaşım Sitesi</title>
                <link rel="stylesheet" href="/style.css">
            </head>
            <body>
                <div class="pow-effect">GÖR!</div>
                
                <div class="container">
                    <h1 class="artist-comics-title">${artistUsername}'in Tüm Çizimleri 🖼️</h1>
                    
                    <nav>
                        <a href="/" class="button">Ana Sayfa</a>
                        <a href="/gallery" class="button">Galeri</a>
                        <a href="/upload" class="button">Çizim Yükle</a>
                        ${req.session.user ? `<a href="/profile" class="button">Profilim</a><a href="/logout" class="button">Çıkış Yap</a>` : `<a href="/login" class="button">Giriş Yap</a><a href="/register" class="button">Kayıt Ol</a>`}
                    </nav>

                    <div class="gallery-container artist-gallery-container">
                        ${comicsHtml}
                    </div>

                    <div class="button-group" style="margin-top: 30px;">
                        <a href="/gallery" class="button">📚 Tüm Galeriyi Gör</a>
                    </div>
                </div>
            </body>
            </html>
        `;
        res.send(html);

    } catch (error) {
        console.error('Sanatçı çizimleri çekilirken hata:', error);
        res.status(500).send('Sanatçı çizimleri yüklenirken bir hata oluştu.');
    }
});

module.exports = router;