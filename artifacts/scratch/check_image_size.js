const { loadImage } = require('@napi-rs/canvas');
const path = require('path');

async function checkImage() {
  try {
    const imgPath = path.join(process.cwd(), 'public', 'logo', 'icon2.png');
    const image = await loadImage(imgPath);
    console.log(`Dimensions: ${image.width}x${image.height}`);
  } catch (err) {
    console.error('Error loading image:', err);
  }
}

checkImage();


