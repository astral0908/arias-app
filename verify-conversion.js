const fs = require('fs');

// Get the current time
console.log('Current time:', new Date().toISOString());

// Check if files exist and their stats
const files = [
  'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
  'android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png',
  'android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png'
];

files.forEach(file => {
  try {
    const stats = fs.statSync(file);
    console.log(`${file}:`);
    console.log(`  Size: ${stats.size} bytes`);
    console.log(`  Modified: ${stats.mtime.toISOString()}`);
  } catch (error) {
    console.log(`${file}: Not found or error - ${error.message}`);
  }
});

console.log('\nConversion verification complete.');
