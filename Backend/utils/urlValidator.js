const validator = require('validator');

const isValidUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return false;
  }

  // Check if it's a valid URL format
  if (!validator.isURL(url, {
    protocols: ['http', 'https'],
    require_protocol: true,
    require_valid_protocol: true,
    allow_underscores: true
  })) {
    return false;
  }

  // Additional checks
  try {
    const urlObj = new URL(url);
    
    // Reject localhost and private IPs for security
    const hostname = urlObj.hostname.toLowerCase();
    if (hostname === 'localhost' || 
        hostname.startsWith('127.') || 
        hostname.startsWith('192.168.') ||
        hostname.startsWith('10.') ||
        hostname.match(/^172\.(1[6-9]|2[0-9]|3[0-1])\./)) {
      return false;
    }

    return true;
  } catch (error) {
    return false;
  }
};

const isValidShortcode = (shortcode) => {
  if (!shortcode || typeof shortcode !== 'string') {
    return false;
  }

  // Check length (3-20 characters)
  if (shortcode.length < 3 || shortcode.length > 20) {
    return false;
  }

  // Check if alphanumeric only
  if (!/^[a-zA-Z0-9]+$/.test(shortcode)) {
    return false;
  }

  return true;
};

const isValidValidity = (validity) => {
  if (validity === undefined || validity === null) {
    return true; // Optional field
  }

  if (typeof validity !== 'number' || !Number.isInteger(validity)) {
    return false;
  }

  // Must be positive and reasonable (max 1 year = 525600 minutes)
  return validity > 0 && validity <= 525600;
};

module.exports = {
  isValidUrl,
  isValidShortcode,
  isValidValidity
};