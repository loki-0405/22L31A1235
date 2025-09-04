const express = require('express');
const router = express.Router();
const {
  createShortUrl,
  redirectToOriginalUrl,
  getUrlStatistics
} = require('../controllers/urlController');

// POST /shorturls - Create short URL
router.post('/', createShortUrl);

// GET /shorturls/:shortcode - Redirect to original URL
router.get('/:shortcode', redirectToOriginalUrl);

// GET /shorturls/:shortcode/stats - Get URL statistics  
router.get('/:shortcode/stats', getUrlStatistics);

module.exports = router;
