const { customAlphabet } = require('nanoid');

// Custom alphabet excluding ambiguous characters
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const nanoid = customAlphabet(alphabet, 6);

const generateShortcode = () => {
  return nanoid();
};

const generateUniqueShortcode = async (UrlModel) => {
  let shortcode;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    shortcode = generateShortcode();
    attempts++;
    
    if (attempts > maxAttempts) {
      throw new Error('Unable to generate unique shortcode after multiple attempts');
    }
    
    const existing = await UrlModel.findOne({ shortCode: shortcode });
    if (!existing) {
      break;
    }
  } while (true);

  return shortcode;
};

module.exports = {
  generateShortcode,
  generateUniqueShortcode
};
