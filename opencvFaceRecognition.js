// OpenCV Face Recognition Module for ARIAS Attendance System
// Uses OpenCV.js for enhanced face recognition with better performance and accuracy

class OpenCVFaceRecognition {
    constructor() {
        this.faceCascade = null;
        this.recognizer = null;
        this.labeledFaces = [];
        this.isInitialized = false;
        this.faceSize = { width: 200, height: 200 };
        this.confidenceThreshold = 80;
    }

    // Initialize OpenCV and load required models
    async initialize() {
        if (this.isInitialized) return true;

        try {
            // Wait for OpenCV to be ready
            await this.waitForOpenCV();
            
            // Load face detection cascade
            await this.loadFaceCascade();
            
            // Initialize face recognizer
            this.recognizer = new cv.LBPHFaceRecognizer();
            
            this.isInitialized = true;
            console.log('OpenCV Face Recognition initialized successfully');
            return true;
        } catch (error) {
            console.error('Failed to initialize OpenCV Face Recognition:', error);
            return false;
        }
    }

    // Wait for OpenCV.js to load
    waitForOpenCV() {
        return new Promise((resolve) => {
            if (typeof cv !== 'undefined') {
                cv.onRuntimeInitialized = resolve;
            } else {
                // Fallback if already loaded
                resolve();
            }
        });
    }

    // Load face detection cascade classifier
    async loadFaceCascade() {
        try {
            this.faceCascade = new cv.CascadeClassifier();
            // Load pre-trained Haar cascade for face detection
            // Note: In production, this should be loaded from a local file
            const cascadeUrl = 'models/haarcascade_frontalface_default.xml';
            const response = await fetch(cascadeUrl);
            const cascadeData = await response.arrayBuffer();
            
            // Create a file from the cascade data
            const cascadeFile = new File([cascadeData], 'haarcascade_frontalface_default.xml');
            this.faceCascade.load(cascadeFile.name);
            
            console.log('Face cascade loaded successfully');
        } catch (error) {
            console.warn('Could not load cascade from file, using default settings:', error);
            // Fallback to basic rectangle detection if cascade fails
            this.faceCascade = null;
        }
    }

    // Detect faces in an image using OpenCV
    detectFaces(imageElement) {
        if (!this.isInitialized) {
            throw new Error('OpenCV Face Recognition not initialized');
        }

        const faces = [];
        
        try {
            // Convert image to OpenCV Mat
            const src = cv.imread(imageElement);
            const gray = new cv.Mat();
            cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
            
            // Detect faces
            const faceRects = new cv.RectVector();
            if (this.faceCascade) {
                this.faceCascade.detectMultiScale(gray, faceRects);
            } else {
                // Fallback: detect faces as full image
                faceRects.push_back(new cv.Rect(0, 0, gray.cols, gray.rows));
            }
            
            // Extract face regions
            for (let i = 0; i < faceRects.size(); i++) {
                const rect = faceRects.get(i);
                const faceMat = new cv.Mat();
                const resizedFace = new cv.Mat();
                
                // Extract face region
                faceMat = gray.roi(rect);
                
                // Resize to standard size
                cv.resize(faceMat, resizedFace, new cv.Size(this.faceSize.width, this.faceSize.height));
                
                faces.push({
                    rect: {
                        x: rect.x,
                        y: rect.y,
                        width: rect.width,
                        height: rect.height
                    },
                    faceMat: resizedFace,
                    originalMat: faceMat
                });
                
                faceMat.delete();
            }
            
            // Clean up
            src.delete();
            gray.delete();
            faceRects.delete();
            
        } catch (error) {
            console.error('Error detecting faces:', error);
        }
        
        return faces;
    }

    // Train the recognizer with student faces
    async trainRecognizer(students) {
        if (!this.isInitialized) {
            throw new Error('OpenCV Face Recognition not initialized');
        }

        const labels = [];
        const faces = [];
        
        for (let i = 0; i < students.length; i++) {
            const student = students[i];
            
            if (student.imageDataUrl && student.studentId) {
                try {
                    // Load student image
                    const img = await this.loadImageFromDataUrl(student.imageDataUrl);
                    const detectedFaces = this.detectFaces(img);
                    
                    if (detectedFaces.length > 0) {
                        // Use the first detected face
                        faces.push(detectedFaces[0].faceMat);
                        labels.push(parseInt(student.studentId));
                        
                        // Store labeled face for recognition
                        this.labeledFaces.push({
                            studentId: student.studentId,
                            studentName: student.studentName,
                            faceMat: detectedFaces[0].faceMat
                        });
                    }
                    
                    img.remove();
                } catch (error) {
                    console.error(`Error processing student ${student.studentId}:`, error);
                }
            }
        }
        
        if (faces.length > 0) {
            // Train the recognizer
            const labelsMat = new cv.Mat(labels, cv.CV_32SC1);
            this.recognizer.train(faces, labelsMat);
            labelsMat.delete();
            
            console.log(`Trained recognizer with ${faces.length} faces`);
            return true;
        }
        
        return false;
    }

    // Recognize faces in an image
    async recognizeFaces(imageElement, students) {
        if (!this.isInitialized || !this.recognizer) {
            throw new Error('Recognizer not trained or initialized');
        }

        const results = [];
        const detectedFaces = this.detectFaces(imageElement);
        
        for (const face of detectedFaces) {
            try {
                // Predict the face
                const result = this.recognizer.predict(face.faceMat);
                const label = result.label;
                const confidence = result.confidence;
                
                // Find matching student
                const matchedStudent = students.find(s => parseInt(s.studentId) === label);
                
                if (matchedStudent && confidence < this.confidenceThreshold) {
                    results.push({
                        studentId: matchedStudent.studentId,
                        studentName: matchedStudent.studentName,
                        confidence: confidence,
                        rect: face.rect,
                        recognized: true
                    });
                } else {
                    results.push({
                        studentId: null,
                        studentName: 'Unknown',
                        confidence: confidence,
                        rect: face.rect,
                        recognized: false
                    });
                }
                
                result.delete();
                
            } catch (error) {
                console.error('Error recognizing face:', error);
                results.push({
                    studentId: null,
                    studentName: 'Error',
                    confidence: 100,
                    rect: face.rect,
                    recognized: false
                });
            }
        }
        
        return results;
    }

    // Load image from data URL
    loadImageFromDataUrl(dataUrl) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = dataUrl;
        });
    }

    // Update confidence threshold
    setConfidenceThreshold(threshold) {
        this.confidenceThreshold = threshold;
    }

    // Get recognition statistics
    getStats() {
        return {
            isInitialized: this.isInitialized,
            labeledFacesCount: this.labeledFaces.length,
            confidenceThreshold: this.confidenceThreshold,
            faceSize: this.faceSize
        };
    }

    // Clean up resources
    cleanup() {
        if (this.recognizer) {
            this.recognizer.delete();
            this.recognizer = null;
        }
        
        this.labeledFaces.forEach(face => {
            if (face.faceMat) {
                face.faceMat.delete();
            }
        });
        
        this.labeledFaces = [];
        this.isInitialized = false;
    }

    // Export trained model
    exportModel() {
        if (!this.recognizer) {
            throw new Error('No trained model to export');
        }
        
        // This would typically save to a file
        // For web deployment, we'll return the model data
        return {
            labeledFaces: this.labeledFaces.map(face => ({
                studentId: face.studentId,
                studentName: face.studentName
            })),
            confidenceThreshold: this.confidenceThreshold,
            faceSize: this.faceSize
        };
    }

    // Import pre-trained model
    importModel(modelData) {
        this.confidenceThreshold = modelData.confidenceThreshold || 80;
        this.faceSize = modelData.faceSize || { width: 200, height: 200 };
        
        // Rebuild labeled faces from imported data
        this.labeledFaces = modelData.labeledFaces || [];
    }
}

// Create global instance
const opencvFaceRec = new OpenCVFaceRecognition();
window.opencvFaceRec = opencvFaceRec;

// Export for module usage
export default OpenCVFaceRecognition;
