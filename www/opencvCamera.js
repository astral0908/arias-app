// Enhanced Camera Module using OpenCV Face Recognition
// This module provides improved face recognition with OpenCV integration

class OpenCVCamera {
    constructor() {
        this.video = null;
        this.canvas = null;
        this.isRunning = false;
        this.attendanceRecords = {};
        this.students = [];
        this.detectionInterval = 500; // ms between detections
        this.lastDetectionTime = 0;
        this.detectionStats = {
            totalDetections: 0,
            recognizedFaces: 0,
            processingTime: 0
        };
    }

    // Initialize the camera system
    async initialize(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        
        // Initialize OpenCV face recognition
        const initialized = await opencvFaceRec.initialize();
        if (!initialized) {
            throw new Error('Failed to initialize OpenCV face recognition');
        }
        
        console.log('OpenCV Camera system initialized');
    }

    // Start video stream
    async startVideo() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
            });
            this.video.srcObject = stream;
            
            return new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.setupCanvas();
                    resolve();
                };
            });
        } catch (error) {
            console.error('Error accessing camera:', error);
            throw error;
        }
    }

    // Setup canvas for drawing
    setupCanvas() {
        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;
        this.ctx = this.canvas.getContext('2d');
    }

    // Load students and train recognizer
    async loadStudents() {
        this.students = JSON.parse(localStorage.getItem('students')) || [];
        
        if (this.students.length === 0) {
            throw new Error('No registered students found');
        }

        // Train the recognizer with student faces
        const trained = await opencvFaceRec.trainRecognizer(this.students);
        if (!trained) {
            throw new Error('Failed to train face recognizer');
        }
        
        console.log(`Loaded ${this.students.length} students and trained recognizer`);
    }

    // Load attendance records
    loadAttendanceRecords() {
        this.attendanceRecords = JSON.parse(localStorage.getItem('attendanceRecords')) || {};
    }

    // Save attendance records
    saveAttendanceRecords() {
        localStorage.setItem('attendanceRecords', JSON.stringify(this.attendanceRecords));
    }

    // Main detection loop
    async detectAndRecognize() {
        if (!this.isRunning || !this.video || this.video.paused || this.video.ended) {
            return;
        }

        const now = Date.now();
        if (now - this.lastDetectionTime < this.detectionInterval) {
            return;
        }
        this.lastDetectionTime = now;

        const startTime = performance.now();
        
        try {
            // Detect and recognize faces
            const results = await opencvFaceRec.recognizeFaces(this.video, this.students);
            
            this.detectionStats.totalDetections += results.length;
            this.detectionStats.processingTime = (this.detectionStats.processingTime + (performance.now() - startTime)) / 2;
            
            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            let recognizedCount = 0;
            let attendanceUpdated = false;
            
            // Draw results
            results.forEach(result => {
                const rect = result.rect;
                
                // Draw bounding box
                this.ctx.strokeStyle = result.recognized ? '#00ff00' : '#ff0000';
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
                
                // Draw label
                this.ctx.fillStyle = result.recognized ? '#00ff00' : '#ff0000';
                this.ctx.font = '16px Arial';
                this.ctx.fillText(result.studentName, rect.x, rect.y - 5);
                
                if (result.recognized) {
                    recognizedCount++;
                    
                    // Update attendance
                    if (!this.attendanceRecords[result.studentId]) {
                        this.attendanceRecords[result.studentId] = {
                            studentName: result.studentName,
                            timestamp: new Date().toISOString(),
                            confidence: result.confidence
                        };
                        attendanceUpdated = true;
                    }
                }
            });
            
            this.detectionStats.recognizedFaces += recognizedCount;
            
            if (attendanceUpdated) {
                this.saveAttendanceRecords();
                this.updateUI();
            }
            
            // Update status
            this.updateStatus(`Detected ${results.length} face(s), ${recognizedCount} recognized`);
            
        } catch (error) {
            console.error('Error in detection loop:', error);
            this.updateStatus('Error during face recognition');
        }
    }

    // Start continuous detection
    startDetection() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.detectionLoop();
    }

    // Stop detection
    stopDetection() {
        this.isRunning = false;
    }

    // Detection loop
    detectionLoop() {
        if (!this.isRunning) return;
        
        this.detectAndRecognize();
        requestAnimationFrame(() => this.detectionLoop());
    }

    // Update status display
    updateStatus(message) {
        const statusElement = document.getElementById('status');
        if (statusElement) {
            statusElement.textContent = message;
        }
    }

    // Update UI elements
    updateUI() {
        // Update attendance list
        const attendanceList = document.getElementById('attendanceList');
        if (attendanceList) {
            attendanceList.innerHTML = '';
            
            this.students.forEach(student => {
                const record = this.attendanceRecords[student.studentId];
                const li = document.createElement('li');
                
                if (record) {
                    const time = new Date(record.timestamp).toLocaleTimeString();
                    li.textContent = `${student.studentName} (${student.studentId}): Present at ${time}`;
                    li.style.color = '#00ff00';
                } else {
                    li.textContent = `${student.studentName} (${student.studentId}): Absent`;
                    li.style.color = '#ff0000';
                }
                
                attendanceList.appendChild(li);
            });
        }
        
        // Update performance info
        const performanceInfo = document.getElementById('performance-info');
        if (performanceInfo) {
            performanceInfo.textContent = 
                `Detections: ${this.detectionStats.totalDetections}, ` +
                `Recognized: ${this.detectionStats.recognizedFaces}, ` +
                `Avg. Processing: ${this.detectionStats.processingTime.toFixed(2)}ms`;
        }
    }

    // Get recognition statistics
    getStats() {
        return {
            ...this.detectionStats,
            studentsLoaded: this.students.length,
            attendanceCount: Object.keys(this.attendanceRecords).length,
            isRunning: this.isRunning
        };
    }

    // Export attendance data
    exportAttendanceData() {
        return {
            attendanceRecords: this.attendanceRecords,
            students: this.students,
            stats: this.getStats(),
            timestamp: new Date().toISOString()
        };
    }

    // Reset attendance
    resetAttendance() {
        this.attendanceRecords = {};
        this.saveAttendanceRecords();
        this.updateUI();
    }

    // Cleanup resources
    cleanup() {
        this.stopDetection();
        
        if (this.video && this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
        }
        
        opencvFaceRec.cleanup();
    }
}

// Create global instance
const openCVCamera = new OpenCVCamera();
window.openCVCamera = openCVCamera;

// Export for module usage
export default OpenCVCamera;
