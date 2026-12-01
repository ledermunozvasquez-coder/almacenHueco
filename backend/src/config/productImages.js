const path = require('path');
require('dotenv').config();

const productImageDirectory = path.resolve(
  process.env.PRODUCT_IMAGE_DIR || path.join(__dirname, '..', '..', 'uploads', 'productos')
);

module.exports = { productImageDirectory };
