const express = require('express');
const router = express.Router();
const ensureAuthenticated = require('../middlewares/authMiddleware');
const multer = require('multer');
const db = require('../db'); 


const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Yükleme
router.get('/upload', ensureAuthenticated, (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Çizim Yükle - Çizgi Roman Paylaşım Sitesi</title>
      <link rel="stylesheet" href="/style.css">
    </head>
    <body>
      <div class="pow-effect">POW!</div>
      
      <div class="container">
        <h1>🎨 Çizim Yükle</h1>
        
        <nav>
          <a href="/">Ana Sayfa</a>
          <a href="/gallery">Galeri</a>
          <a href="/upload">Çizim Yükle</a>
          <a href="/profile">Profilim</a>
          <a href="/logout">Çıkış Yap</a>
        </nav>

        <div class="upload-container">
          <div class="speech-bubble">
            <h2>Harika çizimini bizimle paylaş!</h2>
            <p>Çizgi roman tarzındaki eserlerini yükleyerek diğer sanatçılarla buluş!</p>
          </div>

          <form action="/upload" method="POST" enctype="multipart/form-data">
            <label for="title">📝 Çizim Başlığı:</label>
            <input type="text" id="title" name="title" placeholder="Süper kahramanımın macerası..." required />
            
            <label for="description">✍️ Açıklama (İsteğe Bağlı):</label>
            <textarea id="description" name="description" rows="5" placeholder="Çizimin hakkında kısa bir açıklama girin..."></textarea>
            
            <label for="comic">🖼️ Çizim Dosyası:</label>
            <input type="file" id="comic" name="comic" accept="image/*" required />
            
            <button type="submit">🚀 Yükle ve Paylaş!</button>
          </form>

          <div style="margin-top: 30px;">
            <a href="/gallery" class="button">📚 Galeriyi İncele</a>
            <a href="/" class="button">🏠 Ana Sayfaya Dön</a>
          </div>
        </div>
      </div>

      <script>
        // Form gönderilirken loading efekti
        document.querySelector('form').addEventListener('submit', function(e) {
          const button = document.querySelector('button[type="submit"]');
          button.innerHTML = '<span class="loading"></span> Yükleniyor...';
          button.disabled = true;
        });

        // Dosya seçildiğinde preview göster
        document.getElementById('comic').addEventListener('change', function(e) {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
              // Eğer önceden preview varsa kaldır
              const existingPreview = document.querySelector('.image-preview');
              if (existingPreview) {
                existingPreview.remove();
              }
              
              // Yeni preview oluştur
              const preview = document.createElement('div');
              preview.className = 'image-preview';
              preview.innerHTML = \`
                <h3>📸 Önizleme:</h3>
                <img src="\${e.target.result}" alt="Preview" style="max-width: 300px; max-height: 300px; border: 3px solid #000; border-radius: 10px; margin: 10px 0;">
              \`;
              
              // Form'dan sonra ekle
              document.querySelector('form').appendChild(preview);
            };
            reader.readAsDataURL(file);
          }
        });
      </script>
    </body>
    </html>
  `);
});

// Yükleme işlemi post
router.post('/upload', ensureAuthenticated, upload.single('comic'), (req, res) => {
  if (!req.file) {
    return res.send(`
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <title>Hata - Çizgi Roman Paylaşım Sitesi</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <div class="container">
          <h1>❌ Hata!</h1>
          <div class="message error">
            <h2>Dosya seçmediniz!</h2>
            <p>Lütfen bir çizim dosyası seçin.</p>
            <a href="/upload" class="button">🔄 Tekrar Dene</a>
          </div>
        </div>
      </body>
      </html>
    `);
  }

  const userId = req.session.user ? req.session.user.id : null;
  if (!userId) {
    return res.send(`
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <title>Hata - Çizgi Roman Paylaşım Sitesi</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <div class="container">
          <h1>🔒 Giriş Gerekli</h1>
          <div class="message error">
            <h2>Önce giriş yapmalısınız!</h2>
            <a href="/login" class="button">🚪 Giriş Yap</a>
          </div>
        </div>
      </body>
      </html>
    `);
  }

  const { title, description } = req.body;
  const imagePath = req.file.filename;

  const sql = 'INSERT INTO comics (user_id, title, image_path, description) VALUES (?, ?, ?, ?)';
  db.query(sql, [userId, title, imagePath, description], (err) => {
    if (err) {
      console.error("Veritabanına çizim eklerken hata:", err);
      return res.send(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <title>Hata - Çizgi Roman Paylaşım Sitesi</title>
          <link rel="stylesheet" href="/style.css">
        </head>
        <body>
          <div class="container">
            <h1>💥 Veritabanı Hatası</h1>
            <div class="message error">
              <h2>Bir şeyler ters gitti!</h2>
              <p>Lütfen daha sonra tekrar deneyin.</p>
              <a href="/upload" class="button">🔄 Tekrar Dene</a>
            </div>
          </div>
        </body>
        </html>
      `);
    }
    
    res.send(`
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <title>Başarılı - Çizgi Roman Paylaşım Sitesi</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <div class="pow-effect">WOW!</div>
        
        <div class="container">
          <h1>🎉 Başarılı!</h1>
          
          <div class="speech-bubble">
            <h2>Tebrikler! Çizimin başarıyla yüklendi! 🚀</h2>
            <p><strong>"${title}"</strong> başlıklı eseriniz artık galeride görüntülenebilir.</p>
            ${description ? `<p><strong>Açıklama:</strong> ${description}</p>` : ''}
          </div>

          <div class="message">
            <h3>✨ Ne yapmak istersiniz?</h3>
            <div class="button-group">
              <a href="/gallery" class="button">📚 Galeriyi İncele</a>
              <a href="/profile" class="button">👤 Profilime Git</a>
              <a href="/upload" class="button">🎨 Başka Çizim Yükle</a>
              <a href="/" class="button">🏠 Ana Sayfaya Dön</a>
            </div>
          </div>
        </div>

        <script>
          // Başarı animasyonu
          setTimeout(function() {
            document.querySelector('.speech-bubble').style.transform = 'scale(1.05) rotate(-1deg)';
            setTimeout(function() {
              document.querySelector('.speech-bubble').style.transform = 'scale(1) rotate(1deg)';
            }, 300);
          }, 500);
        </script>
      </body>
      </html>
    `);
  });
});

module.exports = router;
