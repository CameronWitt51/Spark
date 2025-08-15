// === AUTH SYSTEM with modal ===

const authGreeting = document.getElementById('auth-greeting');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');

const modal = document.getElementById('auth-modal');
const modalTitle = document.getElementById('modal-title');
const modalUsername = document.getElementById('modal-username');
const modalPassword = document.getElementById('modal-password');
const modalSubmit = document.getElementById('modal-submit');
const modalSwitch = document.getElementById('modal-switch');

let isLoginMode = true;

function updateAuthUI() {
  const user = sessionStorage.getItem('loggedInUser');
  if (user) {
    authGreeting.textContent = `Logged in as: ${user}`;
    loginBtn.style.display = 'none';
    registerBtn.style.display = 'none';
    logoutBtn.style.display = 'inline';
  } else {
    authGreeting.textContent = `Not logged in`;
    loginBtn.style.display = 'inline';
    registerBtn.style.display = 'inline';
    logoutBtn.style.display = 'none';
  }
}

function openModal(loginMode = true) {
  isLoginMode = loginMode;
  modal.classList.remove('hidden');
  modalTitle.textContent = loginMode ? 'Login' : 'Register';
  modalSubmit.textContent = loginMode ? 'Login' : 'Register';
  modalSwitch.textContent = loginMode ? 'Switch to Register' : 'Switch to Login';
  modalUsername.value = '';
  modalPassword.value = '';
  modalUsername.focus();
}

function closeModal() {
  modal.classList.add('hidden');
}

registerBtn.addEventListener('click', () => openModal(false));
loginBtn.addEventListener('click', () => openModal(true));
modalSwitch.addEventListener('click', () => openModal(!isLoginMode));
logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('loggedInUser');
  updateAuthUI();
  renderResponseInput(currentResponseType); // update input
});

modalSubmit.addEventListener('click', () => {
  const username = modalUsername.value.trim();
  const password = modalPassword.value.trim();
  if (!username || !password) {
    alert('Please enter both username and password');
    return;
  }
  const users = JSON.parse(localStorage.getItem('users') || '{}');
  if (isLoginMode) {
    if (users[username] !== password) {
      alert('Invalid username or password');
      return;
    }
    sessionStorage.setItem('loggedInUser', username);
    updateAuthUI();
    closeModal();
    renderResponseInput(currentResponseType);
  } else {
    if (users[username]) {
      alert('Username already exists');
      return;
    }
    users[username] = password;
    localStorage.setItem('users', JSON.stringify(users));
    alert('Registration successful! Please login now.');
    openModal(true);
  }
});

updateAuthUI();

// === RESPONSE SECTION ===
const responseOptions = document.querySelectorAll('.response-option');
const userInputArea = document.querySelector('.user-input-area');
const responsesFeed = document.querySelector('.responses-feed');

let currentResponseType = 'text';

// For media recording
let mediaRecorder;
let recordedChunks = [];

function clearUserInputArea() {
  userInputArea.innerHTML = '';
  // Stop any active media streams & reset variables if needed
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  recordedChunks = [];
  if (videoPreview) {
    videoPreview.srcObject = null;
  }
  if (audioPreview) {
    audioPreview.srcObject = null;
  }
}

// Renders the appropriate input UI based on selected response type
function renderResponseInput(type) {
  clearUserInputArea();
  const loggedInUser = sessionStorage.getItem('loggedInUser');
  if (!loggedInUser) {
    // Show prompt to login/register before submitting
    const message = document.createElement('p');
    message.textContent = 'Please log in or register to submit your response.';
    message.style.fontStyle = 'italic';
    userInputArea.appendChild(message);
    return;
  }

  switch (type) {
    case 'text':
      renderTextInput();
      break;
    case 'video':
      renderVideoInput();
      break;
    case 'audio':
      renderAudioInput();
      break;
    case 'draw':
      renderDrawInput();
      break;
    default:
      renderTextInput();
  }
}

// ========== TEXT ==========
function renderTextInput() {
  const textarea = document.createElement('textarea');
  textarea.placeholder = 'Type your response here...';
  textarea.rows = 8;
  userInputArea.appendChild(textarea);

  const submitBtn = document.createElement('button');
  submitBtn.textContent = 'Submit Response';
  submitBtn.addEventListener('click', () => {
    const content = textarea.value.trim();
    if (!content) return alert('Enter your response!');
    addResponseToFeed(content, sessionStorage.getItem('loggedInUser'), 'text');
    textarea.value = '';
  });
  userInputArea.appendChild(submitBtn);
}

// ========== VIDEO ==========
let videoStream;
let videoPreview;
function renderVideoInput() {
  // Preview video element
  videoPreview = document.createElement('video');
  videoPreview.controls = true;
  videoPreview.autoplay = false;
  videoPreview.muted = true;
  videoPreview.style.maxHeight = '240px';
  userInputArea.appendChild(videoPreview);

  // Buttons container
  const btnContainer = document.createElement('div');
  btnContainer.style.marginTop = '12px';
  userInputArea.appendChild(btnContainer);

  // Start/Stop recording button
  const recordBtn = document.createElement('button');
  recordBtn.textContent = 'Start Recording';
  btnContainer.appendChild(recordBtn);

  // File upload fallback (optional)
  const uploadLabel = document.createElement('label');
  uploadLabel.textContent = 'Or upload video file: ';
  uploadLabel.style.display = 'block';
  uploadLabel.style.marginTop = '10px';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'video/*';
  uploadLabel.appendChild(fileInput);
  userInputArea.appendChild(uploadLabel);

  let recording = false;

  recordBtn.addEventListener('click', async () => {
    if (!recording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Media devices not supported in this browser');
        return;
      }
      try {
        videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        videoPreview.srcObject = videoStream;
        mediaRecorder = new MediaRecorder(videoStream);
        recordedChunks = [];
        mediaRecorder.ondataavailable = e => {
          if (e.data.size > 0) recordedChunks.push(e.data);
        };
        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: 'video/webm' });
          videoPreview.srcObject = null;
          videoPreview.src = URL.createObjectURL(blob);
          videoPreview.controls = true;
          videoPreview.muted = false;
          videoStream.getTracks().forEach(t => t.stop());
        };
        mediaRecorder.start();
        recordBtn.textContent = 'Stop Recording';
        recording = true;
      } catch (err) {
        alert('Could not start video recording: ' + err.message);
      }
    } else {
      mediaRecorder.stop();
      recordBtn.textContent = 'Start Recording';
      recording = false;
    }
  });

  const submitBtn = document.createElement('button');
  submitBtn.textContent = 'Submit Video Response';
  submitBtn.style.marginTop = '12px';
  submitBtn.addEventListener('click', () => {
    // Priority to recorded video blob, fallback to uploaded file
    if (recordedChunks.length > 0) {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      addResponseToFeed(url, sessionStorage.getItem('loggedInUser'), 'video');
      recordedChunks = [];
      videoPreview.src = '';
    } else if (fileInput.files.length > 0) {
      const file = fileInput.files[0];
      const url = URL.createObjectURL(file);
      addResponseToFeed(url, sessionStorage.getItem('loggedInUser'), 'video');
      fileInput.value = '';
    } else {
      alert('Please record or upload a video first.');
    }
  });
  userInputArea.appendChild(submitBtn);
}

// ========== AUDIO ==========
let audioStream;
let audioPreview;
function renderAudioInput() {
  audioPreview = document.createElement('audio');
  audioPreview.controls = true;
  userInputArea.appendChild(audioPreview);

  const btnContainer = document.createElement('div');
  btnContainer.style.marginTop = '12px';
  userInputArea.appendChild(btnContainer);

  const recordBtn = document.createElement('button');
  recordBtn.textContent = 'Start Recording';
  btnContainer.appendChild(recordBtn);

  let recording = false;

  recordBtn.addEventListener('click', async () => {
    if (!recording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Media devices not supported in this browser');
        return;
      }
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(audioStream);
        recordedChunks = [];
        mediaRecorder.ondataavailable = e => {
          if (e.data.size > 0) recordedChunks.push(e.data);
        };
        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: 'audio/webm' });
          audioPreview.src = URL.createObjectURL(blob);
          audioStream.getTracks().forEach(t => t.stop());
        };
        mediaRecorder.start();
        recordBtn.textContent = 'Stop Recording';
        recording = true;
      } catch (err) {
        alert('Could not start audio recording: ' + err.message);
      }
    } else {
      mediaRecorder.stop();
      recordBtn.textContent = 'Start Recording';
      recording = false;
    }
  });

  const submitBtn = document.createElement('button');
  submitBtn.textContent = 'Submit Audio Response';
  submitBtn.style.marginTop = '12px';
  submitBtn.addEventListener('click', () => {
    if (recordedChunks.length > 0) {
      const blob = new Blob(recordedChunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      addResponseToFeed(url, sessionStorage.getItem('loggedInUser'), 'audio');
      recordedChunks = [];
      audioPreview.src = '';
    } else {
      alert('Please record audio first.');
    }
  });
  userInputArea.appendChild(submitBtn);
}

// ========== DRAW ==========
let canvas, ctx, drawing = false, lastX, lastY;

function renderDrawInput() {
  canvas = document.createElement('canvas');
  canvas.id = 'draw-canvas';
  canvas.width = userInputArea.clientWidth - 48;
  canvas.height = 200;
  userInputArea.appendChild(canvas);
  ctx = canvas.getContext('2d');
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#333';

  // Drawing handlers
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);

  // For touch devices
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    lastX = touch.clientX - rect.left;
    lastY = touch.clientY - rect.top;
    drawing = true;
  });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!drawing) return;
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    drawLine(lastX, lastY, x, y);
    lastX = x;
    lastY = y;
  });
  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    drawing = false;
  });

  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Clear Drawing';
  clearBtn.style.marginTop = '12px';
  clearBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  userInputArea.appendChild(clearBtn);

  const submitBtn = document.createElement('button');
  submitBtn.textContent = 'Submit Drawing';
  submitBtn.style.marginTop = '12px';
  submitBtn.addEventListener('click', () => {
    if (isCanvasBlank(canvas)) {
      alert('Please draw something before submitting!');
      return;
    }
    const dataURL = canvas.toDataURL('image/png');
    addResponseToFeed(dataURL, sessionStorage.getItem('loggedInUser'), 'draw');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  userInputArea.appendChild(submitBtn);
}

function startDrawing(e) {
  drawing = true;
  lastX = e.offsetX;
  lastY = e.offsetY;
}

function draw(e) {
  if (!drawing) return;
  drawLine(lastX, lastY, e.offsetX, e.offsetY);
  lastX = e.offsetX;
  lastY = e.offsetY;
}

function stopDrawing() {
  drawing = false;
}

function drawLine(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function isCanvasBlank(c) {
  const blank = document.createElement('canvas');
  blank.width = c.width;
  blank.height = c.height;
  return c.toDataURL() === blank.toDataURL();
}

// ========== COMMUNITY RESPONSES ==========

function loadResponses() {
  const responses = JSON.parse(localStorage.getItem('responses') || '[]');
  responsesFeed.innerHTML = '<h2>Community Responses</h2>';
  if (responses.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No responses yet.';
    p.style.fontStyle = 'italic';
    responsesFeed.appendChild(p);
    return;
  }
  responses.forEach((resp, idx) => {
    const card = document.createElement('div');
    card.classList.add('response-card');

    if (resp.type === 'text') {
      const p = document.createElement('p');
      p.textContent = resp.content;
      card.appendChild(p);
    } else if (resp.type === 'video') {
      const video = document.createElement('video');
      video.controls = true;
      video.src = resp.content;
      video.style.maxHeight = '180px';
      card.appendChild(video);
    } else if (resp.type === 'audio') {
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = resp.content;
      card.appendChild(audio);
    } else if (resp.type === 'draw') {
      const img = document.createElement('img');
      img.src = resp.content;
      img.style.maxWidth = '100%';
      img.style.borderRadius = '8px';
      card.appendChild(img);
    }

    const author = document.createElement('div');
    author.classList.add('response-author');
    author.textContent = `— ${resp.author}`;
    card.appendChild(author);

    // Like button
    const likeBtn = document.createElement('button');
    likeBtn.classList.add('like-btn');
    likeBtn.textContent = `👍 ${resp.likes || 0}`;
    likeBtn.addEventListener('click', () => {
      const responses = JSON.parse(localStorage.getItem('responses') || '[]');
      responses[idx].likes = (responses[idx].likes || 0) + 1;
      localStorage.setItem('responses', JSON.stringify(responses));
      loadResponses();
    });
    card.appendChild(likeBtn);

    responsesFeed.appendChild(card);
  });
}

function addResponseToFeed(content, author, type) {
  const responses = JSON.parse(localStorage.getItem('responses') || '[]');
  responses.push({
    content,
    author,
    type,
    likes: 0,
    timestamp: Date.now(),
  });
  localStorage.setItem('responses', JSON.stringify(responses));
  loadResponses();
}

// ========== INITIAL SETUP ==========

responseOptions.forEach(option => {
  option.addEventListener('click', () => {
    responseOptions.forEach(opt => opt.classList.remove('active'));
    option.classList.add('active');
    currentResponseType = option.dataset.type;
    renderResponseInput(currentResponseType);
  });
});

loadResponses();
renderResponseInput(currentResponseType);

// --- Enforce login popup on page load if not logged in ---

if (!sessionStorage.getItem('loggedInUser')) {
  openModal(true);
}
