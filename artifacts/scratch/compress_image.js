const { createCanvas, loadImage } = require('@napi-rs/canvas');
const fs = require('fs');
const path = require('path');

async function compressImage() {
  try {
    const imgPath = path.join(process.cwd(), 'public', 'logo', 'icon2.png');
    const outPath = path.join(process.cwd(), 'public', 'logo', 'icon2_compressed.png');
    
    const image = await loadImage(imgPath);
    const canvas = createCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d');
    
    ctx.drawImage(image, 0, 0);
    
    // Encode to PNG buffer
    const buffer = await canvas.encode('png');
    fs.writeFileSync(outPath, buffer);
    
    const originalSize = fs.statSync(imgPath).size;
    const compressedSize = fs.statSync(outPath).size;
    
    console.log(`Original Size: ${(originalSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Compressed Size: ${(compressedSize / 1024 / 1024).toFixed(2)} MB`);
    
    if (compressedSize < originalSize) {
      console.log('Compression successful! Replacing original...');
      fs.copyFileSync(outPath, imgPath);
      fs.unlinkSync(outPath);
    } else {
      console.log('No significant size reduction found.');
      fs.unlinkSync(outPath);
    }
  } catch (err) {
    console.error('Error compressing image:', err);
  }
}

compressImage();


