const express = require('express');
const router = express.Router();
const db = require('../db');
const ensureAuthenticated = require('../middlewares/authMiddleware');

// Yorumları ve yanıtları çekme
router.get('/comments/:comicId', async (req, res) => {
    const comicId = req.params.comicId;
    // parent_comment_id'yi de çekiyoruz ve yorumları hiyerarşik olarak sıralamak için order by kullanıyoruz
    const sql = `
        SELECT c.id, c.comment_text, c.created_at, u.username, u.id as user_id, c.parent_comment_id
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.comic_id = ?
        ORDER BY c.parent_comment_id ASC, c.created_at ASC`; // Önce ana yorumlar, sonra yanıtlar ve kendi içinde zamanına göre sıralanır.

    try {
        const [results] = await db.promise().query(sql, [comicId]);
        res.json(results);
    } catch (error) {
        console.error('Yorumlar çekilirken hata:', error);
        res.status(500).json({ message: 'Yorumlar yüklenemedi.' });
    }
});

// Yorum ekleme (yanıtları da destekler)
router.post('/comments', ensureAuthenticated, async (req, res) => {
    const { comicId, commentText, parentCommentId } = req.body; // parentCommentId'yi de alıyoruz
    const userId = req.session.user.id;

    if (!comicId || !commentText || commentText.trim() === '') {
        return res.status(400).json({ message: 'Yorum metni veya çizim ID\'si eksik.' });
    }

    // parent_comment_id null ise ana yorum, dolu ise yanıttır.
    const sql = 'INSERT INTO comments (comic_id, user_id, comment_text, parent_comment_id) VALUES (?, ?, ?, ?)';
    try {
        const [result] = await db.promise().query(sql, [comicId, userId, commentText, parentCommentId || null]); // parentCommentId yoksa null olarak kaydet
        res.status(201).json({
            id: result.insertId,
            comment_text: commentText,
            created_at: new Date().toISOString(),
            username: req.session.user.username,
            user_id: userId,
            parent_comment_id: parentCommentId || null // Yanıtın parent_comment_id'sini de dön
        });
    } catch (error) {
        console.error('Yorum eklenirken hata:', error);
        res.status(500).json({ message: 'Yorum gönderilemedi.' });
    }
});

// Yorum silme
router.delete('/comments/:commentId', ensureAuthenticated, async (req, res) => {
    const commentId = req.params.commentId;
    const userId = req.session.user.id;

    try {
        // Yorumun sahibini kontrol et
        const checkSql = 'SELECT user_id FROM comments WHERE id = ?';
        const [checkResults] = await db.promise().query(checkSql, [commentId]);

        if (checkResults.length === 0) {
            return res.status(404).json({ message: 'Yorum bulunamadı.' });
        }

        const commentOwnerId = checkResults[0].user_id;

        // Kullanıcının yorumu silme yetkisi var mı? (sadece kendi yorumunu silebilir)
        if (commentOwnerId !== userId) {
            return res.status(403).json({ message: 'Bu yorumu silme yetkiniz yok.' });
        }

        // Yorumu sil
        // NOT: parent_comment_id'si silinen yoruma ait olan yorumlar, veritabanı kısıtlamasına göre otomatik olarak SİLİNECEKTİR (ON DELETE CASCADE).
        const deleteSql = 'DELETE FROM comments WHERE id = ?';
        await db.promise().query(deleteSql, [commentId]);

        res.status(200).json({ message: 'Yorum başarıyla silindi.' });
    } catch (error) {
        console.error('Yorum silinirken hata:', error);
        res.status(500).json({ message: 'Yorum silinemedi.' });
    }
});


// Kullanıcının profil bilgilerini ve çizimlerini çekme (API endpoint)
router.get('/user-profile', ensureAuthenticated, async (req, res) => {
    const userId = req.session.user.id;

    try {
        const userSql = 'SELECT id, username, email FROM users WHERE id = ?';
        const [userResults] = await db.promise().query(userSql, [userId]);

        if (userResults.length === 0) {
            return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
        }

        const user = userResults[0];

        const comicsSql = 'SELECT id, title, image_path, description, uploaded_at FROM comics WHERE user_id = ? ORDER BY uploaded_at DESC';
        const [comicResults] = await db.promise().query(comicsSql, [userId]);

        res.json({ user, comics: comicResults });
    } catch (error) {
        console.error('Profil verileri çekilirken hata:', error);
        res.status(500).json({ message: 'Profil bilgileri yüklenemedi.' });
    }
});

module.exports = router;