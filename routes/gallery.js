const express = require('express');
const router = express.Router();
const db = require('../db'); 


router.get('/gallery', (req, res) => {
  
  const query = 'SELECT id, title, image_path, description, uploaded_at FROM comics ORDER BY uploaded_at DESC';

  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Bir hata oluştu.');
    }

    let html = `
      <html>
      <head>
        <title>Çizgi Roman Galerisi</title>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <div class="container">
          <h1>Çizgi Roman Galerisi</h1>
          <nav>
            <a href="/">Ana Sayfa</a>
            <a href="/upload">Çizim Yükle</a>
            <a href="/profile">Profilim</a> ${req.session.user ? '<a href="/logout">Çıkış Yap</a>' : '<a href="/login">Giriş Yap</a><a href="/register">Kayıt Ol</a>'}
          </nav>
          <div class="gallery-container">
    `;

    results.forEach((comic) => {
      
      html += `
        <div class="gallery-item">
          <a href="/comic/${comic.id}"> <h3>${comic.title}</h3>
            <img src="/uploads/${comic.image_path}" alt="${comic.title}" />
          </a>
          ${comic.description ? `<p class="comic-description">${comic.description}</p>` : ''} <p class="uploaded-at">Yüklendi: ${new Date(comic.uploaded_at).toLocaleDateString('tr-TR')}</p>
        </div>
      `;
    });

    html += `
          </div>
        </div>
        <script>
          // Opsiyonel: resimlere hover efekti gibi küçük JS etkileşimleri eklenebilir.
        </script>
      </body>
      </html>
    `;

    res.send(html);
  });
});

module.exports = router;