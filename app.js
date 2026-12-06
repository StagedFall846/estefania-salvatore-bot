// Elementos del DOM
const toggleModeBtn = document.getElementById('toggleModeBtn');
const connectionStatus = document.getElementById('connectionStatus');
const remoteVideo = document.getElementById('remoteVideo');
const oledSimulator = document.getElementById('oledSimulator');
const oledFaceDisplay = document.getElementById('oledFaceDisplay');
const motorStateLabel = document.getElementById('motorStateLabel');
const pwmStateLabel = document.getElementById('pwmStateLabel');
const myRoomCode = document.getElementById('myRoomCode');

// Botones de expresiones y movimiento
const expressionBtns = document.querySelectorAll('.holo-circle-btn');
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
const flipCamBtn = document.getElementById('flipCamBtn');
const modalStatus = document.getElementById('modalStatus');
const lastCmdLog = document.getElementById('lastCmdLog');

// Estado de la aplicación
let isRobotMode = false;
let peer = null;
let dataConn = null;
let mediaCall = null;
let localStream = null;
let useFrontCamera = true;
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

  // Si en 5 segundos no ha dado código, reintentar automáticamente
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
      video: isRobotMode ? { facingMode: useFrontCamera ? 'user' : 'environment' } : false,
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

    if (payload.type === 'FACE' && oledFaceDisplay) {
      oledFaceDisplay.textContent = payload.value;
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
    if (payload.type === 'FACE' && oledFaceDisplay) oledFaceDisplay.textContent = payload.value;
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

// Selección de caritas
expressionBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    expressionBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (sleepSwitchBtn) sleepSwitchBtn.classList.remove('active');
    sendCommand({ type: 'FACE', value: btn.dataset.face });
  });
});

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
    sendCommand({ type: 'FACE', value: isSleeping ? 'zZz' : '•_•' });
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

if (flipCamBtn) {
  flipCamBtn.addEventListener('click', async () => {
    useFrontCamera = !useFrontCamera;
    await ensureLocalStream();
    if (mediaCall && mediaCall.peerConnection) {
      const videoTrack = localStream.getVideoTracks()[0];
      const sender = mediaCall.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
      if (sender && videoTrack) sender.replaceTrack(videoTrack);
    }
  });
}

function updateStatus(text) {
  if (connectionStatus) connectionStatus.textContent = text;
  if (modalStatus) modalStatus.textContent = text;
}

// Arrancar al cargar la página
initPeer();
