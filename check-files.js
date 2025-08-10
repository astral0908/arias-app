const fs = require('fs');
const path = require('path');

// Function to get file info
function getFileInfo(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return {
      size: stats.size,
      modified: stats.mtime
    };
  } catch (error) {
    return null;
  }
}

// Check the icon files
const iconFiles = [
  'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png',
  'android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png'
];

console.log('File information before conversion:');
iconFiles.forEach(file => {
  const info = getFileInfo(file);
  if (info) {
    console.log(`${file}: ${info.size} bytes, modified: ${info.modified}`);
  } else {
    console.log(`${file}: Not found`);
  }
});

console.log('\nRunning conversion script...');
try {
  // Run the conversion
  require('./convert-icon.js');
  console.log('Conversion script executed.');
} catch (error) {
  console.error('Error running conversion script:', error);
}

console.log('\nFile information after conversion:');
iconFiles.forEach(file => {
  const info = getFileInfo(file);
  if (info) {
    console.log(`${file}: ${info.size} bytes, modified: ${info.modified}`);
  } else {
    console.log(`${file}: Not found`);
  }
});
