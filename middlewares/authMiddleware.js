function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) {
    return next();
  }
  res.redirect('/login');
}


module.exports = ensureAuthenticated;
