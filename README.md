# ARIAS OpenCV Face Recognition System

## Overview
This repository contains the OpenCV-based face recognition system for the ARIAS Attendance application, featuring enhanced face recognition capabilities using OpenCV.js.

## Features
- **Enhanced Face Recognition**: Uses OpenCV.js for improved accuracy and performance
- **Real-time Detection**: Live face detection and recognition
- **Attendance Tracking**: Automatic attendance marking
- **Responsive Design**: Works on desktop and mobile devices
- **Modern UI**: Clean, intuitive interface

## Quick Start

### 1. Installation
```bash
# Clone the repository
git clone https://github.com/your-repo/arias-opencv.git

# Navigate to project directory
cd arias-opencv

# Run deployment script
./deploy-opencv.sh
```

### 2. Usage
1. Navigate to `opencv-camera.html`
2. Allow camera permissions
3. Start face recognition
4. View real-time attendance records

### 3. Configuration
- **Face Recognition Settings**: Adjust confidence threshold and detection interval
- **Camera Settings**: Configure video resolution and facing mode
- **Attendance Settings**: Customize attendance tracking parameters

## Files Structure
```
www/
├── opencvFaceRecognition.js    # Core OpenCV face recognition module
├── opencvCamera.js             # Enhanced camera system
├── opencv-camera.html          # Main interface
├── docs/
│   └── opencv-deployment-guide.md
├── models/
│   └── haarcascade_frontalface_default.xml
└── navigation.css
```

## Browser Compatibility
- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+

## Security
- All data stored locally
- No external API calls
- User-controlled data export
- HTTPS required for camera access

## Support
For issues and updates, please check the GitHub repository or contact the development team.

## License
MIT License - See LICENSE file for details
