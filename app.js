const express = require('express');
const session = require('express-session');
const path = require('path');
const app = express();

app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: 'gizli_kelime', // Güçlü bir gizli kelime kullanın
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 saat geçerli oturum çerezi
}));

// Rota modüllerini dahil et
const homeRoutes = require('./routes/home');
const galleryRoutes = require('./routes/gallery');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const profileRoutes = require('./routes/profile');
const comicRoutes = require('./routes/comic');
// YENİ: Sanatçıya özel çizimler rotasını dahil et
const artistComicsRoutes = require('./routes/artistComics'); 
// YENİ: API rotalarını dahil et
const apiRoutes = require('./routes/api'); 

// Rota middleware'lerini kullan
app.use('/', homeRoutes);
app.use('/', galleryRoutes);
app.use('/', authRoutes);
app.use('/', uploadRoutes);
app.use('/', profileRoutes);
app.use('/', comicRoutes);
// YENİ: Sanatçıya özel çizimler rotasını kullan
app.use('/artist-comics', artistComicsRoutes); 
// YENİ: API rotalarını kullan
app.use('/api', apiRoutes); 

// Herhangi bir rota eşleşmezse 404 hatası döndürmek için (isteğe bağlı)
app.use((req, res, next) => {
  res.status(404).send('Sayfa bulunamadı.');
});

app.listen(3000, () => {
  console.log('Sunucu çalışıyor: http://localhost:3000');
});