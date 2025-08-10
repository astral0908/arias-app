// Face recognition utilities for ARIAS Attendance System

class FaceRecognitionUtils {
  constructor() {
    this.modelsLoaded = false;
  }

  // Load face recognition models
  async loadModels() {
    if (this.modelsLoaded) return;
    
    try {
      // Adjusted to relative path for offline use
      await faceapi.nets.tinyFaceDetector.loadFromUri('models');
      await faceapi.nets.faceLandmark68Net.loadFromUri('models');
      await faceapi.nets.faceRecognitionNet.loadFromUri('models');
      await faceapi.nets.ssdMobilenetv1.loadFromUri('models');
      this.modelsLoaded = true;
    } catch (error) {
      console.error('Error loading face recognition models:', error);
      throw new Error('Failed to load face recognition models');
    }
  }

  // Compute face descriptor from image data URL
  async computeFaceDescriptor(imageDataUrl) {
    if (!this.modelsLoaded) {
      await this.loadModels();
    }
    
    try {
      const img = await faceapi.fetchImage(imageDataUrl);
      const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
      if (detection) {
        return Array.from(detection.descriptor);
      }
      return null;
    } catch (error) {
      console.error('Error computing face descriptor:', error);
      return null;
    }
  }

  // Detect and recognize faces in an image
  async detectAndRecognizeFaces(imageDataUrl, faceMatcher) {
    if (!this.modelsLoaded) {
      await this.loadModels();
    }
    
    try {
      const img = await faceapi.fetchImage(imageDataUrl);
      const detections = await faceapi.detectAllFaces(img).withFaceLandmarks().withFaceDescriptors();
      
      if (detections.length > 0 && faceMatcher) {
        return detections.map(detection => {
          const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
          return {
            detection: detection.detection,
            descriptor: detection.descriptor,
            match: bestMatch
          };
        });
      }
      return [];
    } catch (error) {
      console.error('Error detecting faces:', error);
      return [];
    }
  }

  // Create labeled face descriptors from students
  createLabeledDescriptors(students) {
    return students.map(student => {
      if (student.descriptor && student.descriptor.length > 0) {
        const descriptors = [new Float32Array(student.descriptor)];
        return new faceapi.LabeledFaceDescriptors(student.studentId, descriptors);
      }
      return null;
    }).filter(desc => desc !== null);
  }

  // Optimize image for face recognition
  optimizeImageForRecognition(imageDataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        const maxWidth = 300;
        const maxHeight = 300;
        let width = img.width;
        let height = img.height;

        // Maintain aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height *= maxWidth / width));
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width *= maxHeight / height));
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = imageDataUrl;
    });
  }
}

// Export as a global utility
const faceUtils = new FaceRecognitionUtils();
window.faceUtils = faceUtils;
