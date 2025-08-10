const Jimp = require('jimp');
const fs = require('fs');

// Define the sizes for each density
const sizes = {
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192
};

// Define the directories
const directories = [
  'android/app/src/main/res/mipmap-mdpi',
  'android/app/src/main/res/mipmap-hdpi',
  'android/app/src/main/res/mipmap-xhdpi',
  'android/app/src/main/res/mipmap-xxhdpi',
  'android/app/src/main/res/mipmap-xxxhdpi'
];

// Function to convert and resize the image
async function convertImage() {
  try {
    // Read the original image
    const image = await Jimp.read('www/1.jpg');
    
    // Process each size
    for (const [density, size] of Object.entries(sizes)) {
      // Clone the image for this size
      const resizedImage = image.clone();
      
      // Resize the image
      resizedImage.resize(size, size);
      
      // Save the three versions for each density
      const dirPath = `android/app/src/main/res/mipmap-${density}`;
      
      // Save main icon
      await resizedImage.writeAsync(`${dirPath}/ic_launcher.png`);
      
      // Save round icon (same as main for now)
      await resizedImage.writeAsync(`${dirPath}/ic_launcher_round.png`);
      
      // Save foreground icon (same as main for now)
      await resizedImage.writeAsync(`${dirPath}/ic_launcher_foreground.png`);
      
      console.log(`Created icons for ${density} (${size}x${size})`);
    }
    
    console.log('All icons have been successfully converted and replaced!');
  } catch (error) {
    console.error('Error converting image:', error);
  }
}

// Run the conversion
convertImage();
