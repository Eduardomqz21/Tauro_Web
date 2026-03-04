function healthCheck(req, res) {
  res.send('API running');
}

module.exports = { healthCheck };
