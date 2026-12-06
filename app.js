// Elementos del DOM
const toggleModeBtn = document.getElementById('toggleModeBtn');
const connectionStatus = document.getElementById('connectionStatus');
const remoteVideo = document.getElementById('remoteVideo');
const oledSimulator = document.getElementById('oledSimulator');
const oledFaceDisplay = document.getElementById('oledFaceDisplay');
const motorStateLabel = document.getElementById('motorStateLabel');
const pwmStateLabel = document.getElementById('pwmStateLabel');
const myRoomCode = document.getElementById('myRoomCode');
const expressionsGrid = document.getElementById('expressionsGrid');

// Controles
const dpadBtns = document.querySelectorAll('.dpad-btn');
const micBtn = document.getElementById('micBtn');
const speakerBtn = document.getElementById('speakerBtn');
const camSwitchBtn = document.getElementById('camSwitchBtn');
const sleepSwitchBtn = document.getElementById('sleepSwitchBtn');

// Modal de configuración
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const roomInput = document.getElementById('roomInput');
const connectBtn = document.getElementById('connectBtn');
const myPeerHint = document.getElementById('myPeerHint');
const pwmSlider = document.getElementById('pwmSlider');
const pwmValue = document.getElementById('pwmValue');
const modalStatus = document.getElementById('modalStatus');
const lastCmdLog = document.getElementById('lastCmdLog');

// Catálogo de expresiones OLED (7 principales + reposo)
const FACES = {
  joy_eyes: {
    label: 'Alegre',
    svg: `<svg viewBox="0 0 120 60">
      <polyline points="26,18 42,25 26,32" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="94,18 78,25 94,32" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M51 35 Q60 47 69 35 Z" fill="#38e8ff"/>
    </svg>`
  },
  cute_smile: {
    label: 'Tierna',
    svg: `<svg viewBox="0 0 120 60">
      <rect x="31" y="16" width="7" height="14" rx="3.5" fill="#38e8ff"/>
      <rect x="82" y="16" width="7" height="14" rx="3.5" fill="#38e8ff"/>
      <path d="M51 35 Q60 47 69 35 Z" fill="#38e8ff"/>
    </svg>`
  },
  sad: {
    label: 'Triste',
    svg: `<svg viewBox="0 0 120 60">
      <rect x="31" y="18" width="7" height="13" rx="3.5" fill="#38e8ff"/>
      <rect x="82" y="18" width="7" height="13" rx="3.5" fill="#38e8ff"/>
      <path d="M51 43 Q60 33 69 43" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  surprised: {
    label: 'Asombro',
    svg: `<svg viewBox="0 0 120 60">
      <circle cx="35" cy="24" r="6.5" fill="#38e8ff"/>
      <circle cx="85" cy="24" r="6.5" fill="#38e8ff"/>
      <path d="M53 41 A7 7 0 0 1 67 41 Z" fill="#38e8ff"/>
    </svg>`
  },
  love: {
    label: 'Amor',
    svg: `<svg viewBox="0 0 120 60">
      <path d="M35 32 C24 23 26 14 35 20 C44 14 46 23 35 32 Z" fill="#38e8ff"/>
      <path d="M85 32 C74 23 76 14 85 20 C94 14 96 23 85 32 Z" fill="#38e8ff"/>
      <path d="M52 37 Q60 47 68 37 Z" fill="#38e8ff"/>
    </svg>`
  },
  question: {
    label: 'Duda',
    svg: `<svg viewBox="0 0 120 60">
      <path d="M51 21 C51 13 69 13 69 22 C69 28 60 29 60 35" stroke="#38e8ff" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="44" r="3" fill="#38e8ff"/>
    </svg>`
  },
  fire_flirt: {
    label: 'Coqueta',
    svg: `<svg viewBox="0 0 120 60">
      <path d="M35 11 C41 18 45 23 43 30 C41 35 31 35 29 30 C27 24 31 20 33 17 C33 21 36 22 36 18 C36 15 35 13 35 11 Z" fill="#ff7b38"/>
      <path d="M35 20 C38 24 39 27 38 30 C37 32 33 32 32 30 C31 27 33 24 35 20 Z" fill="#ffd938"/>
      <path d="M85 11 C91 18 95 23 93 30 C91 35 81 35 79 30 C77 24 81 20 83 17 C83 21 86 22 86 18 C86 15 85 13 85 11 Z" fill="#ff7b38"/>
      <path d="M85 20 C88 24 89 27 88 30 C87 32 83 32 82 30 C81 27 83 24 85 20 Z" fill="#ffd938"/>
      <path d="M49 38 Q62 48 73 35" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  sleep: {
    label: 'Reposo',
    svg: `<svg viewBox="0 0 120 60">
      <path d="M25 27 Q35 34 45 27" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M75 27 Q85 34 95 27" stroke="#38e8ff" stroke-width="4" fill="none" stroke-linecap="round"/>
      <text x="54" y="45" fill="#38e8ff" font-size="15" font-weight="bold" font-family="monospace">zZz</text>
    </svg>`
  }
};

// Renderizar las 7 expresiones seleccionadas en el panel
function renderExpressionButtons() {
  if (!expressionsGrid) return;
  const gridKeys = [
    'joy_eyes', 'cute_smile', 'sad', 'surprised',
    'love', 'question', 'fire_flirt'
  ];

  expressionsGrid.innerHTML = '';
  gridKeys.forEach((key, idx) => {
    const item = FACES[key];
    const btn = document.createElement('button');
    btn.className = 'holo-circle-btn' + (idx === 0 ? ' active' : '');
    btn.dataset.face = key;
    btn.innerHTML = `${item.svg}<span>${item.label}</span>`;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.holo-circle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (sleepSwitchBtn) sleepSwitchBtn.classList.remove('active');
      sendCommand({ type: 'FACE', value: key });
    });
    expressionsGrid.appendChild(btn);
  });

  setFaceDisplay('joy_eyes');
}

function setFaceDisplay(faceKey) {
  if (!oledFaceDisplay) return;
  const faceObj = FACES[faceKey] || FACES.joy_eyes;
  oledFaceDisplay.innerHTML = faceObj.svg;
}

// Estado de la aplicación
let isRobotMode = false;
let peer = null;
let dataConn = null;
let mediaCall = null;
let localStream = null;
let micEnabled = true;
let camEnabled = true;
let retryTimer = null;

// Inicializar PeerJS con servidores STUN gratuitos y auto-reintento rápido
function initPeer() {
  if (retryTimer) clearTimeout(retryTimer);
  if (peer) {
    try { peer.destroy(); } catch (e) {}
  }

  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const customId = `salvatore-${randomSuffix}`;

  if (myRoomCode) myRoomCode.textContent = 'generando...';

  peer = new Peer(customId, {
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    }
  });

  retryTimer = setTimeout(() => {
    if (myRoomCode && myRoomCode.textContent === 'generando...') {
      initPeer();
    }
  }, 5000);

  peer.on('open', (id) => {
    if (retryTimer) clearTimeout(retryTimer);
    if (myRoomCode) myRoomCode.textContent = id;
    if (myPeerHint) myPeerHint.textContent = `Tu ID actual: ${id}`;
    if (!isRobotMode) updateStatus('LISTO PARA ENLAZAR');
  });

  peer.on('connection', (conn) => {
    dataConn = conn;
    setupDataChannel();
    updateStatus('ENLACE ACTIVO');
  });

  peer.on('call', async (call) => {
    await ensureLocalStream();
    call.answer(localStream);
    mediaCall = call;
    call.on('stream', (stream) => {
      remoteVideo.srcObject = stream;
      remoteVideo.muted = false;
      remoteVideo.play().catch(() => {});
      updateStatus('VIDEO Y AUDIO EN VIVO');
    });
  });

  peer.on('error', (err) => {
    console.error(err);
    if (myRoomCode && myRoomCode.textContent === 'generando...') {
      myRoomCode.textContent = 'reintentando...';
    }
    retryTimer = setTimeout(initPeer, 2500);
  });
}

// Obtener cámara (solo en Modo Robot) y micrófono con respaldo
async function ensureLocalStream() {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
  }
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: isRobotMode ? { facingMode: 'user' } : false,
      audio: true
    });
  } catch (err) {
    console.warn('Sin cámara/micrófono en este dispositivo, usando flujo vacío:', err);
    localStream = new MediaStream();
  }
  localStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
  localStream.getVideoTracks().forEach(t => t.enabled = camEnabled);
}

// Conectar desde el Modo Control hacia el ID del Robot
if (connectBtn) {
  connectBtn.addEventListener('click', async () => {
    const targetId = roomInput.value.trim().toLowerCase();
    if (!targetId) return alert('Escribe el código de sala que aparece en el Modo Robot.');

    updateStatus('CONECTANDO...');
    await ensureLocalStream();

    dataConn = peer.connect(targetId);
    setupDataChannel();

    mediaCall = peer.call(targetId, localStream, {
      constraints: { offerToReceiveAudio: true, offerToReceiveVideo: true }
    });
    mediaCall.on('stream', (stream) => {
      remoteVideo.srcObject = stream;
      remoteVideo.muted = false;
      remoteVideo.play().catch(() => {});
      updateStatus('ENLACE ESTABLECIDO');
      if (settingsModal) settingsModal.classList.add('hidden');
    });
  });
}

// Manejar recepción y envío de comandos JSON
function setupDataChannel() {
  dataConn.on('open', () => {
    if (modalStatus) modalStatus.textContent = 'Conectado en tiempo real';
  });

  dataConn.on('data', (payload) => {
    if (lastCmdLog) lastCmdLog.textContent = JSON.stringify(payload);

    if (payload.type === 'FACE') {
      setFaceDisplay(payload.value);
    } else if (payload.type === 'MOVE' && motorStateLabel) {
      motorStateLabel.textContent = `MOTORES: ${payload.value}`;
    } else if (payload.type === 'PWM' && pwmStateLabel) {
      pwmStateLabel.textContent = `PWM: ${payload.value}%`;
    }
  });
}

function sendCommand(payload) {
  if (lastCmdLog) lastCmdLog.textContent = `${payload.type}: ${payload.value}`;
  if (isRobotMode) {
    if (payload.type === 'FACE') setFaceDisplay(payload.value);
    if (payload.type === 'MOVE' && motorStateLabel) motorStateLabel.textContent = `MOTORES: ${payload.value}`;
    if (payload.type === 'PWM' && pwmStateLabel) pwmStateLabel.textContent = `PWM: ${payload.value}%`;
  }
  if (dataConn && dataConn.open) {
    dataConn.send(payload);
  }
}

// Alternar entre Modo Control y Modo Robot
if (toggleModeBtn) {
  toggleModeBtn.addEventListener('click', async () => {
    isRobotMode = !isRobotMode;
    toggleModeBtn.textContent = isRobotMode ? 'MODO: ROBOT' : 'MODO: CONTROL';
    if (oledSimulator) oledSimulator.classList.toggle('hidden', !isRobotMode);

    if (isRobotMode) {
      await ensureLocalStream();
      updateStatus('ESPERANDO CONTROL...');
    }
  });
}

// D-Pad direccional
dpadBtns.forEach((btn) => {
  const startMove = (e) => {
    e.preventDefault();
    btn.classList.add('pressed');
    sendCommand({ type: 'MOVE', value: btn.dataset.cmd });
  };
  const stopMove = (e) => {
    e.preventDefault();
    btn.classList.remove('pressed');
    sendCommand({ type: 'MOVE', value: 'STOP' });
  };

  btn.addEventListener('mousedown', startMove);
  btn.addEventListener('mouseup', stopMove);
  btn.addEventListener('mouseleave', stopMove);
  btn.addEventListener('touchstart', startMove);
  btn.addEventListener('touchend', stopMove);
});

// Controles de audio, cámara y reposo
if (micBtn) {
  micBtn.addEventListener('click', () => {
    micEnabled = !micEnabled;
    micBtn.classList.toggle('active', micEnabled);
    if (localStream) localStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
  });
}

if (speakerBtn) {
  speakerBtn.addEventListener('click', () => {
    remoteVideo.muted = !remoteVideo.muted;
    if (!remoteVideo.muted) {
      remoteVideo.play().catch(() => {});
    }
    speakerBtn.classList.toggle('active', !remoteVideo.muted);
  });
}

if (camSwitchBtn) {
  camSwitchBtn.addEventListener('click', () => {
    camEnabled = !camEnabled;
    camSwitchBtn.classList.toggle('active', camEnabled);
    if (localStream) localStream.getVideoTracks().forEach(t => t.enabled = camEnabled);
  });
}

if (sleepSwitchBtn) {
  sleepSwitchBtn.addEventListener('click', () => {
    const isSleeping = sleepSwitchBtn.classList.toggle('active');
    document.querySelectorAll('.holo-circle-btn').forEach(b => b.classList.remove('active'));
    sendCommand({ type: 'FACE', value: isSleeping ? 'sleep' : 'cute_smile' });
  });
}

// Eventos del modal de configuración (ruedita)
if (settingsBtn && settingsModal) {
  settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
}
if (closeSettingsBtn && settingsModal) {
  closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
}

if (pwmSlider && pwmValue) {
  pwmSlider.addEventListener('input', () => {
    pwmValue.textContent = `${pwmSlider.value}%`;
    sendCommand({ type: 'PWM', value: pwmSlider.value });
  });
}

function updateStatus(text) {
  if (connectionStatus) connectionStatus.textContent = text;
  if (modalStatus) modalStatus.textContent = text;
}

// Arrancar al cargar la página
renderExpressionButtons();
initPeer();
