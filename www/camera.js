
const video = document.getElementById('video');
const canvas = document.getElementById('overlay');
const status = document.getElementById('status');
const attendanceList = document.getElementById('attendanceList');

let labeledDescriptors = [];
let faceMatcher;
let attendanceRecords = {};
let faceTrackers = [];
let detectionStats = {
  totalDetections: 0,
  recognizedFaces: 0,
  processingTime: 0
};

// Create a container for face trackers
const trackerContainer = document.createElement('div');
trackerContainer.id = 'tracker-container';
trackerContainer.style.position = 'relative';
video.parentNode.insertBefore(trackerContainer, video.nextSibling);

// Use faceUtils for model loading and face recognition
async function loadModels() {
  status.innerText = 'Loading face-api models...';
  try {
    await faceUtils.loadModels();
    status.innerText = 'Models loaded.';
  } catch (error) {
    status.innerText = 'Error loading models: ' + error.message;
  }
}

function getRegisteredStudents() {
  const students = JSON.parse(localStorage.getItem('students')) || [];
  return students;
}

function createLabeledDescriptors(students) {
  return faceUtils.createLabeledDescriptors(students);
}

function loadAttendanceRecords() {
  attendanceRecords = JSON.parse(localStorage.getItem('attendanceRecords')) || {};
}

function saveAttendanceRecords() {
  localStorage.setItem('attendanceRecords', JSON.stringify(attendanceRecords));
}

function updateAttendanceListUI() {
  attendanceList.innerHTML = '';
  const students = getRegisteredStudents();
  students.forEach(student => {
    const present = attendanceRecords[student.studentId] ? 'Present' : 'Absent';
    const li = document.createElement('li');
    li.textContent = `${student.studentName} (${student.studentId}): ${present}`;
    attendanceList.appendChild(li);
  });
  
  // Update performance info
  const performanceInfo = document.getElementById('performance-info');
  if (performanceInfo) {
    performanceInfo.textContent = `Detections: ${detectionStats.totalDetections}, Recognized: ${detectionStats.recognizedFaces}, Avg. Processing: ${detectionStats.processingTime.toFixed(2)}ms`;
  }
}

// Create a face tracker element
function createFaceTracker(id, box, label) {
  const tracker = document.createElement('div');
  tracker.className = 'face-tracker';
  tracker.id = `tracker-${id}`;
  tracker.style.width = `${box.width}px`;
  tracker.style.height = `${box.height}px`;
  tracker.style.left = `${box.x}px`;
  tracker.style.top = `${box.y}px`;
  
  const trackerLabel = document.createElement('div');
  trackerLabel.className = 'tracker-label';
  trackerLabel.textContent = label;
  tracker.appendChild(trackerLabel);
  
  return tracker;
}

function updateFaceTrackers(detections) {
  // Clear existing trackers
  trackerContainer.innerHTML = '';

  detections.forEach((detection, index) => {
    const box = detection.detection.box;
    let label = 'Detecting...';

    if (faceMatcher) {
      const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
      if (bestMatch.label !== 'unknown') {
        // Find student name by studentId (bestMatch.label)
        const students = JSON.parse(localStorage.getItem('students')) || [];
        const matchedStudent = students.find(s => s.studentId === bestMatch.label);
        if (matchedStudent) {
          label = `${matchedStudent.studentName} (${matchedStudent.studentId})`;
        } else {
          label = bestMatch.label;
        }
      } else {
        label = 'Unknown';
      }
    }

    const tracker = createFaceTracker(index, box, label);
    tracker.style.position = 'absolute';
    tracker.style.border = '2px solid #00ff00';
    tracker.style.borderRadius = '8px';
    tracker.style.boxShadow = '0 0 10px rgba(0, 255, 0, 0.5)';
    tracker.style.pointerEvents = 'none';
    tracker.style.zIndex = '10';

    const trackerLabel = tracker.querySelector('.tracker-label');
    if (trackerLabel) {
      trackerLabel.style.position = 'absolute';
      trackerLabel.style.top = '-20px';
      trackerLabel.style.left = '0';
      trackerLabel.style.background = 'rgba(0, 255, 0, 0.8)';
      trackerLabel.style.color = 'white';
      trackerLabel.style.padding = '2px 6px';
      trackerLabel.style.borderRadius = '4px';
      trackerLabel.style.fontSize = '12px';
      trackerLabel.style.fontWeight = 'bold';
      trackerLabel.style.zIndex = '11';
    }

    trackerContainer.appendChild(tracker);
  });
}

async function startVideo() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { 
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 }
      } 
    });
    video.srcObject = stream;
  } catch (err) {
    alert('Camera access denied or unavailable.');
    console.error(err);
  }
}

let lastDetectionTime = 0;
const detectionInterval = 300; // Increased interval for better performance

async function onPlay() {
  if (video.paused || video.ended) {
    return requestAnimationFrame(onPlay);
  }

  const now = Date.now();
  if (now - lastDetectionTime < detectionInterval) {
    return requestAnimationFrame(onPlay);
  }
  lastDetectionTime = now;

  const startTime = performance.now();
  
  // Use SSD MobileNet instead of TinyFaceDetector for better accuracy with multiple faces
  const detections = await faceapi.detectAllFaces(video, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  detectionStats.totalDetections += detections.length;
  detectionStats.processingTime = (detectionStats.processingTime + (performance.now() - startTime)) / 2;

  // Update canvas for drawing
  const ctx = canvas.getContext('2d');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (detections.length > 0 && faceMatcher) {
    const resizedDetections = faceapi.resizeResults(detections, { width: canvas.width, height: canvas.height });
    
    let attendanceUpdated = false;
    let recognizedCount = 0;

    // Update face trackers in the UI
    updateFaceTrackers(resizedDetections);

    resizedDetections.forEach(detection => {
      const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
      
      // Draw bounding box on canvas as backup
      const box = detection.detection.box;
      let labelText = bestMatch.label;

      if (bestMatch.label !== 'unknown') {
        // Find student name by studentId
        const students = JSON.parse(localStorage.getItem('students')) || [];
        const matchedStudent = students.find(s => s.studentId === bestMatch.label);
        if (matchedStudent) {
          labelText = `${matchedStudent.studentName} (${matchedStudent.studentId})`;
        }
      }

      ctx.strokeStyle = bestMatch.label !== 'unknown' ? '#00ff00' : '#ff0000';
      ctx.lineWidth = 2;
      ctx.strokeRect(box.x, box.y, box.width, box.height);

      ctx.fillStyle = bestMatch.label !== 'unknown' ? '#00ff00' : '#ff0000';
      ctx.font = '16px Arial';
      ctx.fillText(labelText, box.x, box.y - 10);

      if (bestMatch.label !== 'unknown') {
        recognizedCount++;
        if (!attendanceRecords[bestMatch.label]) {
          attendanceRecords[bestMatch.label] = true;
          attendanceUpdated = true;
        }
      }
    });

    detectionStats.recognizedFaces += recognizedCount;
    
    if (attendanceUpdated) {
      saveAttendanceRecords();
      updateAttendanceListUI();
    }
    
    status.innerText = `Detected ${detections.length} face(s), ${recognizedCount} recognized`;
  } else {
    // Clear trackers when no faces detected
    trackerContainer.innerHTML = '';
    status.innerText = 'No faces detected';
  }

  requestAnimationFrame(onPlay);
}

// Precompute face descriptors for all registered students
async function computeStudentDescriptors(students) {
  status.innerText = 'Computing face descriptors for registered students...';
  
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    // If student doesn't have a descriptor, compute it from their image
    if (!student.descriptor && student.imageDataUrl) {
      try {
        const descriptor = await faceUtils.computeFaceDescriptor(student.imageDataUrl);
        if (descriptor) {
          student.descriptor = descriptor;
          // Update in localStorage
          const updatedStudents = JSON.parse(localStorage.getItem('students')) || [];
          const studentIndex = updatedStudents.findIndex(s => s.studentId === student.studentId);
          if (studentIndex !== -1) {
            updatedStudents[studentIndex] = student;
            localStorage.setItem('students', JSON.stringify(updatedStudents));
          }
        }
      } catch (error) {
        console.error(`Error computing descriptor for student ${student.studentId}:`, error);
      }
    }
  }
  
  status.innerText = 'Face descriptors computed.';
}

async function init() {
  await loadModels();
  loadAttendanceRecords();
  let students = getRegisteredStudents();

  console.log('Loaded students:', students);

  if (!students || students.length === 0) {
    status.innerText = 'No registered students found. Please register students first.';
    return;
  }

  // Compute descriptors for students who don't have them
  await computeStudentDescriptors(students);

  // Recreate students array with updated descriptors
  students = getRegisteredStudents();
  console.log('Updated students after computing descriptors:', students);

  // Filter out students without descriptors
  students = students.filter(student => student.descriptor && student.descriptor.length > 0);

  if (students.length === 0) {
    status.innerText = 'No valid face descriptors found for registered students.';
    return;
  }

  labeledDescriptors = createLabeledDescriptors(students);

  // Create face matcher with optimized threshold
  faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.5);
  updateAttendanceListUI();

  // Add performance info display
  const performanceInfo = document.createElement('div');
  performanceInfo.id = 'performance-info';
  performanceInfo.className = 'performance-info';
  performanceInfo.textContent = 'Initializing...';
  document.querySelector('.container').appendChild(performanceInfo);

  await startVideo();
  video.addEventListener('play', onPlay);
}

init();
