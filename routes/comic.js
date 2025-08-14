const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/comic/:id', (req, res) => {
  const comicId = req.params.id;
  const userLoggedIn = req.session.user ? true : false; // Kullanıcının giriş yapıp yapmadığını kontrol et

  const mainComicSql = `
    SELECT c.id, c.title, c.image_path, c.description, c.uploaded_at, u.id AS user_id, u.username
    FROM comics c
    JOIN users u ON c.user_id = u.id
    WHERE c.id = ?`;

  db.query(mainComicSql, [comicId], (err, mainComicResults) => {
    if (err) {
      console.error('Ana çizim detayları çekilirken hata:', err);
      return res.status(500).send('Bir hata oluştu.');
    }

    if (mainComicResults.length === 0) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <title>Çizim Bulunamadı</title>
          <link rel="stylesheet" href="/style.css">
        </head>
        <body>
          <div class="container">
            <h1>404 - Çizim Bulunamadı 💥</h1>
            <p>Aradığınız çizim maalesef bulunamadı.</p>
            <nav>
              <a href="/gallery" class="button">Galeriyi Gör</a>
              <a href="/" class="button">Ana Sayfa</a>
            </nav>
          </div>
        </body>
        </html>
      `);
    }

    const comic = mainComicResults[0];

    // HTML sayfasını oluştur ve gönder
    const html = `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${comic.title} - Çizgi Roman Detayı</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <div class="container">
          <h1 class="comic-detail-title">"${comic.title}" 🌟</h1>

          <nav>
            <a href="/" class="button">Ana Sayfa</a>
            <a href="/gallery" class="button">Galeri</a>
            <a href="/upload" class="button">Çizim Yükle</a>
            ${userLoggedIn ? `<a href="/profile" class="button">Profilim</a><a href="/logout" class="button">Çıkış Yap</a>` : `<a href="/login" class="button">Giriş Yap</a><a href="/register" class="button">Kayıt Ol</a>`}
          </nav>

          <div class="comic-detail-card">
            <img src="/uploads/${comic.image_path}" alt="${comic.title}" class="comic-detail-image">
            <p class="comic-description">${comic.description ? comic.description : 'Açıklama yok.'}</p>
            <p class="comic-meta">
              Yükleyen: <a href="/artist-comics/${comic.user_id}" class="artist-link">${comic.username}</a> |
              Yüklendi: ${new Date(comic.uploaded_at).toLocaleString('tr-TR')}
            </p>
          </div>

          <div class="comments-section">
            <h2 class="section-title">Yorumlar 💬</h2>
            ${userLoggedIn ? `
            <form id="commentForm" class="comment-form">
              <textarea id="commentText" placeholder="Yorumunuzu buraya yazın..." required></textarea>
              <button type="submit">Yorum Gönder 🚀</button>
            </form>
            ` : `<p class="info-message">Yorum yapmak için lütfen <a href="/login">giriş yapın</a> veya <a href="/register">kayıt olun</a>.</p>`}

            <div id="commentsList" class="comments-list">
              <p class="no-comments-yet">Bu çizim için henüz yorum yok. İlk yorumu siz yapın!</p>
            </div>
          </div>
        </div>

        <script>
          const comicId = ${JSON.stringify(comic.id)};
          const currentUserId = ${userLoggedIn ? JSON.stringify(req.session.user.id) : 'null'}; // Mevcut kullanıcı ID'si
          const commentsList = document.getElementById('commentsList');
          const commentForm = document.getElementById('commentForm');

          async function fetchComments() {
            try {
              const response = await fetch('/api/comments/' + comicId);
              if (!response.ok) {
                throw new Error('Yorumlar çekilemedi.');
              }
              const comments = await response.json();
              displayComments(comments);
            } catch (error) {
              console.error('Yorumlar çekilirken hata:', error);
              commentsList.innerHTML = '<p class="error-message">Yorumlar yüklenirken bir hata oluştu.</p>';
            }
          }

          function displayComments(comments) {
            commentsList.innerHTML = ''; // Önceki yorumları temizle

            if (comments.length === 0) {
              commentsList.innerHTML = '<p class="no-comments-yet">Bu çizim için henüz yorum yok. İlk yorumu siz yapın!</p>';
              return;
            }

            // Yorumları parent_comment_id'ye göre gruplama
            const commentsMap = new Map();
            comments.forEach(comment => {
              commentsMap.set(comment.id, { ...comment, replies: [] });
            });

            const rootComments = [];
            comments.forEach(comment => {
              if (comment.parent_comment_id) {
                const parent = commentsMap.get(comment.parent_comment_id);
                if (parent) { // Parent'ın varlığını kontrol et
                  parent.replies.push(commentsMap.get(comment.id));
                } else {
                  // Parent bulunamazsa (silinmiş olabilir), ana yorum gibi göster
                  rootComments.push(commentsMap.get(comment.id));
                }
              } else {
                rootComments.push(commentsMap.get(comment.id));
              }
            });

            // Yorumları ve yanıtları recursive olarak render et
            function renderComment(comment, level = 0) {
              const commentElement = document.createElement('div');
              commentElement.className = 'comment-item';
              if (level > 0) {
                commentElement.classList.add('reply-item');
                commentElement.style.marginLeft = \`\${level * 20}px\`; // Yanıtlar için girinti
              }

              const deleteButtonHtml = (currentUserId === comment.user_id) ?
                \`<button class="delete-comment-button" data-comment-id="\${comment.id}">Sil</button>\` : '';

              commentElement.innerHTML = \`
                <p class="comment-author">
                  <a href="/artist-comics/\${comment.user_id}" class="author-link">\${comment.username}</a>
                  <span class="comment-date">\${new Date(comment.created_at).toLocaleString('tr-TR')}</span>
                  \${deleteButtonHtml}
                </p>
                <p class="comment-text">\${comment.comment_text}</p>
                \${currentUserId ? \`<button class="reply-button" data-comment-id="\${comment.id}">Yanıtla</button>\` : ''}
                <div id="replyFormContainer-\${comment.id}" class="reply-form-container"></div>
              \`;
              commentsList.appendChild(commentElement);

              // Yanıtları render et
              comment.replies.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach(reply => {
                renderComment(reply, level + 1);
              });
            }

            rootComments.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach(comment => {
              renderComment(comment);
            });

            // Silme butonlarına event listener ekle
            document.querySelectorAll('.delete-comment-button').forEach(button => {
              button.addEventListener('click', async (e) => {
                const commentIdToDelete = e.target.dataset.commentId;
                await deleteComment(commentIdToDelete);
              });
            });

            // Yanıtla butonlarına event listener ekle
            document.querySelectorAll('.reply-button').forEach(button => {
                button.addEventListener('click', (e) => {
                    const parentCommentId = e.target.dataset.commentId;
                    const replyFormContainer = document.getElementById(\`replyFormContainer-\${parentCommentId}\`);
                    // Eğer form zaten açıksa kapat
                    if (replyFormContainer.innerHTML !== '') {
                        replyFormContainer.innerHTML = '';
                        return;
                    }
                    replyFormContainer.innerHTML = \`
                        <form class="reply-form">
                            <textarea placeholder="Yanıtınızı buraya yazın..." required></textarea>
                            <input type="hidden" name="parentCommentId" value="\${parentCommentId}">
                            <button type="submit">Yanıt Gönder</button>
                            <button type="button" class="cancel-reply-button">İptal</button>
                        </form>
                    \`;
                    // Yeni yanıt formuna submit listener ekle
                    const replyForm = replyFormContainer.querySelector('.reply-form');
                    replyForm.addEventListener('submit', async (replyE) => {
                        replyE.preventDefault();
                        const replyText = replyFormContainer.querySelector('textarea').value;
                        await postComment(replyText, parentCommentId);
                        replyFormContainer.innerHTML = ''; // Formu kapat
                    });
                    replyFormContainer.querySelector('.cancel-reply-button').addEventListener('click', () => {
                        replyFormContainer.innerHTML = ''; // Formu kapat
                    });
                });
            });
          }

          async function postComment(commentText, parentCommentId = null) {
            try {
              const response = await fetch('/api/comments', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ comicId, commentText, parentCommentId })
              });

              const result = await response.json();

              if (response.ok) {
                // Yorum başarıyla gönderildi, yorum listesini yenile
                fetchComments();
                // Ana yorum formunu temizle (eğer varsa)
                const mainCommentTextarea = document.getElementById('commentText');
                if (mainCommentTextarea) {
                  mainCommentTextarea.value = '';
                }
              } else {
                alert('Yorum gönderilemedi: ' + (result.message || 'Bilinmeyen bir hata oluştu.'));
              }
            } catch (error) {
              console.error('Yorum gönderilirken hata:', error);
              alert('Yorum gönderilirken bir hata oluştu.');
            }
          }

          async function deleteComment(commentId) {
            if (!confirm('Bu yorumu silmek istediğinizden emin misiniz?')) return;

            try {
              const response = await fetch('/api/comments/' + commentId, {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json'
                }
              });

              const result = await response.json();

              if (response.ok) {
                // Yorum başarıyla silindi, listeyi yenile
                fetchComments();
              } else {
                alert('Yorum silinemedi: ' + (result.message || 'Bilinmeyen bir hata oluştu.'));
              }
            } catch (error) {
              console.error('Yorum silinirken hata:', error);
              alert('Yorum silinirken bir hata oluştu.');
            }
          }

          // Ana yorum formuna submit listener ekle
          if (commentForm) {
            commentForm.addEventListener('submit', async (e) => {
              e.preventDefault();
              const commentText = document.getElementById('commentText').value;
              await postComment(commentText);
            });
          }

          fetchComments();
        </script>
      </body>
      </html>
    `;

    res.send(html);
  });
});

module.exports = router;