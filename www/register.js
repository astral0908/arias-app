const cameraInput = document.getElementById('cameraInput');
const openCameraBtn = document.getElementById('openCameraBtn');
const capturedImage = document.getElementById('capturedImage');
const registerBtn = document.getElementById('registerBtn');
const status = document.getElementById('status');

let capturedImageDataUrl = null;

openCameraBtn.addEventListener('click', () => {
  cameraInput.click();
});

cameraInput.addEventListener('change', () => {
  const file = cameraInput.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        const maxWidth = 300;
        const maxHeight = 300;
        let width = img.width;
        let height = img.height;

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
        capturedImageDataUrl = canvas.toDataURL('image/jpeg', 0.7); // compress to 70% quality
        capturedImage.src = capturedImageDataUrl;
        capturedImage.style.display = 'block';
        status.innerText = 'Picture taken. You can now register.';
        status.style.color = 'black';
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
});

registerBtn.addEventListener('click', async () => {
  const studentName = document.getElementById('studentName').value.trim();
  const studentId = document.getElementById('studentId').value.trim();
  const loadingSpinner = document.getElementById('loadingSpinner');

  if (!capturedImageDataUrl) {
    alert('Please take a picture before registering.');
    return;
  }
  if (!studentName) {
    alert('Please enter the student name.');
    return;
  }
  if (!studentId) {
    alert('Please enter the student ID.');
    return;
  }

  // Show loading spinner
  loadingSpinner.style.display = 'block';
  registerBtn.disabled = true;
  status.innerText = 'Computing face descriptor...';
  status.style.color = '#0d6efd';

  let students = JSON.parse(localStorage.getItem('students')) || [];

  // Check if student ID already exists
  if (students.some(student => student.studentId === studentId)) {
    alert('A student with this ID is already registered.');
    loadingSpinner.style.display = 'none';
    registerBtn.disabled = false;
    return;
  }

  // Compute face descriptor using faceUtils
  let descriptor = null;
  try {
    descriptor = await faceUtils.computeFaceDescriptor(capturedImageDataUrl);
  } catch (error) {
    console.error('Error computing descriptor:', error);
  }

  students.push({
    studentName,
    studentId,
    descriptor: descriptor, // Store the computed descriptor
    imageDataUrl: capturedImageDataUrl
  });

  localStorage.setItem('students', JSON.stringify(students));

  status.innerText = 'Student registered successfully! Redirecting to registered students page...';
  status.style.color = 'green';
  loadingSpinner.style.display = 'none';

  // Clear inputs and preview
  document.getElementById('studentName').value = '';
  document.getElementById('studentId').value = '';
  capturedImageDataUrl = null;
  capturedImage.src = '';
  capturedImage.style.display = 'none';

  setTimeout(() => {
    window.location.href = 'students.html';
  }, 2000);
});

// Load models when page loads
window.addEventListener('DOMContentLoaded', async () => {
  try {
    await faceUtils.loadModels();
    status.innerText = 'Ready to register student. Please take a picture.';
  } catch (error) {
    console.error('Error loading face models:', error);
    status.innerText = 'Error loading face recognition models. Please check your connection.';
    status.style.color = 'red';
  }
});
