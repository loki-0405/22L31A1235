const UrlModel = require('../models/UrlModel');
const { isValidUrl, isValidShortcode, isValidValidity } = require('../utils/urlValidator');
const { generateUniqueShortcode } = require('../utils/shortcodeGenerator');

const createShortUrl = async (req, res) => {
  try {
    const { url, validity, shortcode } = req.body;

    // Validate required fields
    if (!url) {
      return res.status(400).json({
        error: 'Missing required field',
        message: 'URL is required'
      });
    }

    // Validate URL format
    if (!isValidUrl(url)) {
      return res.status(400).json({
        error: 'Invalid URL format',
        message: 'Please provide a valid HTTP/HTTPS URL'
      });
    }

    // Validate validity if provided
    if (!isValidValidity(validity)) {
      return res.status(400).json({
        error: 'Invalid validity',
        message: 'Validity must be a positive integer (minutes) up to 525600 (1 year)'
      });
    }

    // Validate custom shortcode if provided
    if (shortcode && !isValidShortcode(shortcode)) {
      return res.status(400).json({
        error: 'Invalid shortcode',
        message: 'Shortcode must be 3-20 alphanumeric characters'
      });
    }

    let finalShortcode = shortcode;

    // Check if custom shortcode is available
    if (shortcode) {
      const existing = await UrlModel.findOne({ shortCode: shortcode });
      if (existing) {
        return res.status(409).json({
          error: 'Shortcode unavailable',
          message: 'The requested shortcode is already in use'
        });
      }
    } else {
      // Generate unique shortcode
      finalShortcode = await generateUniqueShortcode(UrlModel);
    }

    // Calculate expiry date
    const validityMinutes = validity || 30;
    const expiryDate = new Date(Date.now() + validityMinutes * 60 * 1000);

    // Create short link
    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    const shortLink = `${baseUrl}/${finalShortcode}`;

    // Save to database
    const newUrl = new UrlModel({
      originalUrl: url,
      shortCode: finalShortcode,
      shortLink,
      expiryDate
    });

    await newUrl.save();

    // Return response
    res.status(201).json({
      shortLink,
      expiry: expiryDate.toISOString()
    });

  } catch (error) {
    console.error('Error creating short URL:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create short URL'
    });
  }
};

const redirectToOriginalUrl = async (req, res) => {
  try {
    const { shortcode } = req.params;

    if (!shortcode) {
      return res.status(400).json({
        error: 'Missing shortcode',
        message: 'Shortcode parameter is required'
      });
    }

    // Find the URL
    const urlDoc = await UrlModel.findOne({ 
      shortCode: shortcode, 
      isActive: true 
    });

    if (!urlDoc) {
      return res.status(404).json({
        error: 'Short URL not found',
        message: 'The requested short URL does not exist or has been deactivated'
      });
    }

    // Check if expired
    if (urlDoc.isExpired) {
      // Deactivate expired URL
      await UrlModel.updateOne({ _id: urlDoc._id }, { isActive: false });
      
      return res.status(410).json({
        error: 'Short URL expired',
        message: 'The requested short URL has expired'
      });
    }

    // Record click analytics
    const clickData = {
      userAgent: req.get('User-Agent') || '',
      ip: req.ip || req.connection.remoteAddress || '',
      referer: req.get('Referer') || ''
    };

    await urlDoc.addClick(clickData);

    // Redirect to original URL
    res.redirect(302, urlDoc.originalUrl);

  } catch (error) {
    console.error('Error redirecting:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process redirect'
    });
  }
};

const getUrlStatistics = async (req, res) => {
  try {
    const { shortcode } = req.params;

    if (!shortcode) {
      return res.status(400).json({
        error: 'Missing shortcode',
        message: 'Shortcode parameter is required'
      });
    }

    // Find the URL
    const urlDoc = await UrlModel.findOne({ 
      shortCode: shortcode 
    });

    if (!urlDoc) {
      return res.status(404).json({
        error: 'Short URL not found',
        message: 'The requested short URL does not exist'
      });
    }

    // Prepare detailed click data
    const detailedClicks = urlDoc.clicks.map(click => ({
      timestamp: click.timestamp.toISOString(),
      userAgent: click.userAgent,
      ip: click.ip,
      referer: click.referer
    }));

    // Group clicks by date for analytics
    const clicksByDate = {};
    urlDoc.clicks.forEach(click => {
      const date = click.timestamp.toISOString().split('T')[0];
      clicksByDate[date] = (clicksByDate[date] || 0) + 1;
    });

    // Response with comprehensive statistics
    const statistics = {
      shortCode: urlDoc.shortCode,
      originalUrl: urlDoc.originalUrl,
      shortLink: urlDoc.shortLink,
      createdAt: urlDoc.createdAt.toISOString(),
      expiryDate: urlDoc.expiryDate.toISOString(),
      isExpired: urlDoc.isExpired,
      isActive: urlDoc.isActive,
      totalClicks: urlDoc.clickCount,
      clicksByDate,
      recentClicks: detailedClicks.slice(-10), // Last 10 clicks
      allClicks: detailedClicks
    };

    res.status(200).json(statistics);

  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve URL statistics'
    });
  }
};

module.exports = {
  createShortUrl,
  redirectToOriginalUrl,
  getUrlStatistics
};