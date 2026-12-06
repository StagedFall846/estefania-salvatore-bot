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

// Inicializar PeerJS con servidores STUN gratuitos de Google
function initPeer() {
  if (peer) peer.destroy();

  // Genera un código corto fácil de compartir (ej. salvatore-482)
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const customId = `salvatore-${randomSuffix}`;

  peer = new Peer(customId, {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  });

  peer.on('open', (id) => {
    myRoomCode.textContent = id;
    myPeerHint.textContent = `Tu ID actual: ${id}`;
    updateStatus('LISTO PARA ENLAZAR');
  });

  // Cuando el Control se conecta al Robot (canal de datos para comandos y caritas)
  peer.on('connection', (conn) => {
    dataConn = conn;
    setupDataChannel();
    updateStatus('ENLACE ACTIVO');
  });

  // Cuando entra una llamada de audio/video
  peer.on('call', async (call) => {
    await ensureLocalStream();
    call.answer(localStream);
    mediaCall = call;
    call.on('stream', (stream) => {
      remoteVideo.srcObject = stream;
      updateStatus('VIDEO Y AUDIO EN VIVO');
    });
  });

  peer.on('error', (err) => {
    console.error(err);
    updateStatus(`ERROR: ${err.type}`);
  });
}

// Obtener cámara y micrófono del dispositivo
async function ensureLocalStream() {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
  }
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: useFrontCamera ? 'user' : 'environment' },
      audio: true
    });
    // Aplicar estados actuales de mic y cámara
    localStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
    localStream.getVideoTracks().forEach(t => t.enabled = camEnabled);
  } catch (err) {
    alert('Permite el acceso a cámara y micrófono en el navegador para la prueba.');
  }
}

// Conectar desde el Modo Control hacia el ID del Robot
connectBtn.addEventListener('click', async () => {
  const targetId = roomInput.value.trim();
  if (!targetId) return alert('Escribe el código de sala que aparece en el Modo Robot.');

  updateStatus('CONECTANDO...');
  await ensureLocalStream();

  // 1. Abrir canal de datos (botones y caritas)
  dataConn = peer.connect(targetId);
  setupDataChannel();

  // 2. Iniciar llamada WebRTC de video y audio
  mediaCall = peer.call(targetId, localStream);
  mediaCall.on('stream', (stream) => {
    remoteVideo.srcObject = stream;
    updateStatus('ENLACE ESTABLECIDO');
    settingsModal.classList.add('hidden');
  });
});

// Manejar recepción y envío de comandos JSON
function setupDataChannel() {
  dataConn.on('open', () => {
    modalStatus.textContent = 'Conectado en tiempo real';
  });

  dataConn.on('data', (payload) => {
    lastCmdLog.textContent = JSON.stringify(payload);

    if (payload.type === 'FACE') {
      oledFaceDisplay.textContent = payload.value;
    } else if (payload.type === 'MOVE') {
      motorStateLabel.textContent = `MOTORES: ${payload.value}`;
    } else if (payload.type === 'PWM') {
      pwmStateLabel.textContent = `PWM: ${payload.value}%`;
    }
  });
}

function sendCommand(payload) {
  lastCmdLog.textContent = `${payload.type}: ${payload.value}`;
  // Si estamos en modo robot local, actualizar directo
  if (isRobotMode) {
    if (payload.type === 'FACE') oledFaceDisplay.textContent = payload.value;
    if (payload.type === 'MOVE') motorStateLabel.textContent = `MOTORES: ${payload.value}`;
    if (payload.type === 'PWM') pwmStateLabel.textContent = `PWM: ${payload.value}%`;
  }
  // Enviar por WebRTC al otro dispositivo
  if (dataConn && dataConn.open) {
    dataConn.send(payload);
  }
}

// Alternar entre Modo Control (novio) y Modo Robot (tu celular hoy / ESP32 después)
toggleModeBtn.addEventListener('click', async () => {
  isRobotMode = !isRobotMode;
  toggleModeBtn.textContent = isRobotMode ? 'MODO: ROBOT' : 'MODO: CONTROL';
  oledSimulator.classList.toggle('hidden', !isRobotMode);

  if (isRobotMode) {
    await ensureLocalStream();
    updateStatus('ESPERANDO CONTROL...');
  }
});

// Selección de caritas
expressionBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    expressionBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    sleepSwitchBtn.classList.remove('active');
    sendCommand({ type: 'FACE', value: btn.dataset.face });
  });
});

// D-Pad direccional (envía movimiento al presionar y STOP al soltar)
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
micBtn.addEventListener('click', () => {
  micEnabled = !micEnabled;
  micBtn.classList.toggle('active', micEnabled);
  if (localStream) localStream.getAudioTracks().forEach(t => t.enabled = micEnabled);
});

speakerBtn.addEventListener('click', () => {
  remoteVideo.muted = !remoteVideo.muted;
  speakerBtn.classList.toggle('active', !remoteVideo.muted);
});

camSwitchBtn.addEventListener('click', () => {
  camEnabled = !camEnabled;
  camSwitchBtn.classList.toggle('active', camEnabled);
  if (localStream) localStream.getVideoTracks().forEach(t => t.enabled = camEnabled);
});

sleepSwitchBtn.addEventListener('click', () => {
  const isSleeping = sleepSwitchBtn.classList.toggle('active');
  sendCommand({ type: 'FACE', value: isSleeping ? 'zZz' : '•_•' });
});

// Eventos del modal de configuración (ruedita)
settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

pwmSlider.addEventListener('input', () => {
  pwmValue.textContent = `${pwmSlider.value}%`;
  sendCommand({ type: 'PWM', value: pwmSlider.value });
});

flipCamBtn.addEventListener('click', async () => {
  useFrontCamera = !useFrontCamera;
  await ensureLocalStream();
  if (mediaCall && mediaCall.peerConnection) {
    const videoTrack = localStream.getVideoTracks()[0];
    const sender = mediaCall.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
    if (sender) sender.replaceTrack(videoTrack);
  }
});

function updateStatus(text) {
  connectionStatus.textContent = text;
  modalStatus.textContent = text;
}

// Arrancar al cargar la página
initPeer();
