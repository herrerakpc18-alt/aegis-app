/* ==========================================================
   Módulo: Pase de Lista  (id: pase_lista)
   Lógica biométrica, firma y registro portados SIN cambios de comportamiento
   desde el index.html original. Nuevo: política de geocerca (config/client.js)
   y montaje/desmontaje limpio para convivir con otros módulos.
   ========================================================== */
(function () {
  'use strict';

  function template(ctx) {
    const head = ctx.standalone ? `
      <div class="pl-head">
        <img src="../assets/img/logo-horizontal.png" alt="AEGIS" />
        <div style="text-align:right">
          <small id="mobile-current-date">--/--/----</small>
          <span id="live-clock" class="su-clock" style="display:inline-block">--:--:--</span>
        </div>
      </div>` : '';
    return `
    <div class="pl-wrap">
      ${head}
      <div id="sync-banner" class="hidden" aria-hidden="true"><span id="sync-dot"></span><p id="sync-title"></p><p id="sync-subtitle"></p><span id="pending-queue-badge"></span></div>

      <!-- 1. Cámara, reconocimiento facial y prueba de vida -->
      <section id="camera-section-card" class="pl-card">
        <div class="pl-row">
          <h2>1. Evidencia fotográfica y reconocimiento facial</h2>
          <button type="button" id="btn-activate-auto-camera" class="btn btn-primary" style="width:auto;padding:.5em 1em;font-size:.8rem">Encender cámara</button>
        </div>
        <div class="pl-status">
          <div class="l"><span id="face-live-dot" class="dot dot--warn"></span><span id="face-live-text">Iniciando cámara y modelos...</span></div>
          <div id="geo-pill-camera" class="pl-gps">GPS pendiente</div>
        </div>
        <div class="pl-live"><small>Prueba de vida activa</small><p id="liveness-challenge-text">Preparando prueba de vida...</p></div>
        <div id="camera-viewport-container" class="pl-view">
          <video id="camera-video" autoplay playsinline muted></video>
          <canvas id="camera-canvas" class="hidden"></canvas>
          <div class="pl-oval-wrap"><div id="face-oval-guide" class="pl-oval"></div></div>
          <div class="pl-ctrl">
            <div style="width:46px"></div>
            <button type="button" id="btn-capture-photo" class="pl-shutter" disabled aria-label="Capturar fotografía"><i></i></button>
            <button type="button" id="btn-stop-camera" class="pl-stop" aria-label="Apagar cámara">✕</button>
          </div>
        </div>
        <div id="photo-preview-container" class="hidden" style="display:grid;gap:.7rem">
          <div class="pl-preview"><img id="photo-preview-img" alt="Evidencia fotográfica capturada" /></div>
          <div class="pl-status">
            <div><p id="preview-match-title" class="pv-title">Rostro verificado</p><p id="preview-match-sub" class="pl-sub">Coincidencia biométrica 128D</p></div>
            <button type="button" id="btn-retake-photo" class="btn btn-ghost" style="width:auto;padding:.45em .9em;font-size:.78rem">Repetir foto</button>
          </div>
          <div id="supervisor-lock-box" class="hidden pl-lock">
            <b>🚨 <span id="supervisor-lock-title">Rostro no reconocido · Contacta a tu supervisor</span></b>
            <span id="supervisor-lock-desc">Tu rostro no coincide con ningún elemento registrado. <strong>Contacta de inmediato a tu supervisor</strong> para revisión. No se permite captura manual.</span>
          </div>
        </div>
      </section>

      <!-- Alerta grande: rostro no reconocido -->
      <div id="face-unrecognized-modal" class="hidden su-modal">
        <div class="box" style="text-align:center;border-color:var(--bad)">
          <div style="font-size:2.6rem">🚨</div>
          <span class="pill bad">Validación biométrica fallida</span>
          <h3 style="margin:.7rem 0">Rostro no reconocido · Contacta a tu supervisor</h3>
          <p id="face-unrecognized-modal-desc">Tu rostro no coincide con ningún elemento registrado en el sistema. <strong>Contacta de inmediato a tu supervisor</strong> para revisión. No se permite captura manual.</p>
          <div style="display:grid;gap:.6rem;margin-top:1rem">
            <button type="button" id="btn-modal-retake-photo" class="btn btn-primary">↻ Volver a tomar foto</button>
            <button type="button" id="btn-modal-close-unrecognized" class="btn btn-ghost">Cerrar aviso</button>
          </div>
        </div>
      </div>

      <!-- 2. Confirmación y firma -->
      <form id="attendance-form" class="hidden pl-card">
        <div class="pl-row"><h2>2. Confirmación y firma de asistencia</h2><span id="bio-form-lock-badge" class="pill ok">✓ Identidad verificada</span></div>
        <div class="hidden" aria-hidden="true">
          <input type="text" id="emp-number" readonly required /><input type="text" id="emp-name" readonly required /><input type="text" id="emp-service" readonly required />
          <select id="movement-type"><option value="Entrada">1. Entrada</option><option value="Permanencia 1">2. Permanencia 1</option><option value="Permanencia 2">3. Permanencia 2</option><option value="Salida">4. Salida</option></select>
          <p id="geo-status-label">Ubicación GPS: obteniendo coordenadas...</p><p id="geo-coords-text">Lat: -- · Lng: -- · Precisión: --</p>
          <button type="button" id="btn-refresh-geo">Actualizar GPS</button>
        </div>
        <div id="geo-fence-box" class="hidden pl-geo"></div>
        <div id="signature-box-wrapper" class="pl-sig">
          <div class="pl-row"><label for="signature-pad" style="font-weight:800;font-size:.82rem;color:#fff">✍️ Firma obligatoria del elemento *</label>
            <button type="button" id="btn-clear-signature" style="background:none;border:0;color:var(--bad);font-weight:700;cursor:pointer;font-family:inherit">Limpiar firma</button></div>
          <div class="pl-sigbox"><canvas id="signature-pad"></canvas></div>
          <p id="signature-hint-text" class="sig-hint">Dibuja tu firma dentro del recuadro blanco para habilitar el botón de registro.</p>
        </div>
        <label class="f" style="margin:0">Observaciones / novedades (opcional)
          <input type="text" id="observations" placeholder="Sin novedad en relevo / equipo completo" /></label>
        <button type="submit" id="btn-submit-attendance" class="btn btn-primary" disabled>Registrar pase de lista</button>
      </form>

      <section id="local-records-section" class="hidden" aria-hidden="true"><span id="local-records-count">0 registros</span><div id="local-records-list"></div></section>
    </div>

    <!-- Confirmación anti doble registro -->
    <div id="confirm-attendance-modal" class="hidden su-modal">
      <div class="box">
        <h3 style="margin:0 0 .2rem">Confirmar pase de lista</h3>
        <p style="font-size:.82rem">Verifica que tus datos sean correctos antes de enviar.</p>
        <div id="confirm-summary-box" class="pl-sum"></div>
        <div style="display:flex;gap:.6rem;justify-content:flex-end;margin-top:1rem">
          <button type="button" id="btn-cancel-confirm" class="btn btn-ghost" style="width:auto">Cancelar</button>
          <button type="button" id="btn-approve-confirm" class="btn btn-primary" style="width:auto">Sí, estoy de acuerdo · Confirmar</button>
        </div>
      </div>
    </div>`;
  }

  function create(ctx) {
          const E = Suite.env;
          const APP_CONFIG = {
            supabaseUrl: E.supabaseUrl, supabaseAnonKey: E.supabaseAnonKey,
            faceModelsPrimary: E.faceModels[0], faceModelsFallback: E.faceModels[1], faceModelsTertiary: E.faceModels[2]
          };
          const cleanups = [];
          function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); }
          let clockTimer = null;
    
          const LIVENESS_POOL = [
            { id: 'TURN_LEFT', label: 'Gira tu cabeza a la IZQUIERDA' },
            { id: 'TURN_RIGHT', label: 'Gira tu cabeza a la DERECHA' },
            { id: 'LOOK_UP', label: 'Levanta ligeramente la barbilla (ARRIBA)' },
            { id: 'LOOK_DOWN', label: 'Inclina ligeramente la cabeza (ABAJO)' },
            { id: 'OPEN_MOUTH', label: 'Abre la boca brevemente' }
          ];
    
          const state = {
            stream: null,
            facingMode: 'user',
            modelsLoaded: false,
            liveLoopTimer: null,
            lastDescriptor: null,
            recentDescriptors: [],
            capturedPhotoBase64: '',
            lastSubmittedPhotoHash: '',
            matchDistance: null,
            faceVerified: false,
            faceAttempts: 0,
            livenessChallenges: [],
            livenessStepIndex: 0,
            livenessVerified: false,
            accessoryStatus: { clear: false, reason: '' },
            hasSigned: false,
            isSubmitting: false,
            submittedTurnsToday: new Set(),
            lastSubmitKey: '',
            lastSubmitTs: 0,
            rosterMap: new Map(),
            geofencesMap: new Map(),
            currentGeo: {
              lat: null,
              lng: null,
              accuracy: null,
              coordsText: '',
              rangeMeters: ''
            },
            localRecords: [],
            geoAllowed: true,
            geoTag: ''
          };
    
          function computePhotoSignature(base64Str) {
            const s = String(base64Str || '');
            if (!s) return '';
            let h1 = 2166136261;
            let h2 = 16777619;
            const step = Math.max(1, Math.floor(s.length / 4000));
            for (let i = 0; i < s.length; i += step) {
              const code = s.charCodeAt(i);
              h1 ^= code;
              h1 = Math.imul(h1, 16777619);
              h2 = (Math.imul(h2, 31) + code) >>> 0;
            }
            return `${s.length}_${(h1 >>> 0).toString(16)}_${h2.toString(16)}`;
          }
    
          function clearSignatureCanvasOnly() {
            const sigCanvas = document.getElementById('signature-pad');
            if (sigCanvas) {
              const sCtx = sigCanvas.getContext('2d');
              if (sCtx) sCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
            }
            state.hasSigned = false;
            const hintEl = document.getElementById('signature-hint-text');
            if (hintEl) {
              hintEl.textContent = 'Dibuja tu firma dentro del recuadro blanco para habilitar el botón de registro.';
              hintEl.className = 'sig-hint';
            }
          }
    
          function returnToHomeForNextRecord(autoRestartCamera = true) {
            state.capturedPhotoBase64 = '';
            state.matchDistance = null;
            state.faceVerified = false;
            state.lastDescriptor = null;
            state.recentDescriptors = [];
            state.livenessVerified = false;
            state.livenessStepIndex = 0;
    
            const prevImg = document.getElementById('photo-preview-img');
            if (prevImg) prevImg.removeAttribute('src');
    
            const titleEl = document.getElementById('preview-match-title');
            const subEl = document.getElementById('preview-match-sub');
            if (titleEl) {
              titleEl.textContent = 'Rostro verificado';
              titleEl.className = 'pv-title';
            }
            if (subEl) {
              subEl.textContent = 'Coincidencia biométrica 128D';
            }
    
            const empNumEl = document.getElementById('emp-number');
            const empNameEl = document.getElementById('emp-name');
            const empSrvEl = document.getElementById('emp-service');
            const obsEl = document.getElementById('observations');
            if (empNumEl) empNumEl.value = '';
            if (empNameEl) empNameEl.value = '';
            if (empSrvEl) empSrvEl.value = '';
            if (obsEl) obsEl.value = '';
    
            clearSignatureCanvasOnly();
    
            document.getElementById('photo-preview-container')?.classList.add('hidden');
            document.getElementById('supervisor-lock-box')?.classList.add('hidden');
            document.getElementById('face-unrecognized-modal')?.classList.add('hidden');
            document.getElementById('confirm-attendance-modal')?.classList.add('hidden');
            document.getElementById('attendance-form')?.classList.add('hidden');
            document.getElementById('camera-viewport-container')?.classList.remove('hidden');
    
            updateSubmitButtonState();
    
            try {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } catch (_e) {
              window.scrollTo(0, 0);
            }
    
            if (autoRestartCamera) {
              startCamera();
            } else {
              stopCamera();
            }
          }
    
          function showToast(message, type = 'info') { Suite.toast(message, type); }
    
          function updateClock() {
            const now = new Date();
            const el = document.getElementById('live-clock');
            if (el) el.textContent = getMexicoTimeHMS(now);
    
            let dateFormatted = getMexicoDateISO(now);
            try {
              dateFormatted = new Intl.DateTimeFormat('es-MX', {
                timeZone: 'America/Mexico_City',
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              }).format(now);
            } catch (_e) {}
    
            const desktopDateEl = document.getElementById('header-current-date');
            const mobileDateEl = document.getElementById('mobile-current-date');
            if (desktopDateEl) desktopDateEl.textContent = dateFormatted;
            if (mobileDateEl) mobileDateEl.textContent = dateFormatted;
          }
    
          function initLivenessChallenges() {
            const shuffled = [...LIVENESS_POOL].sort(() => Math.random() - 0.5);
            state.livenessChallenges = shuffled.slice(0, 1);
            state.livenessStepIndex = 0;
            state.livenessVerified = false;
            updateLivenessBanner();
          }
    
          function updateLivenessBanner() {
            const txtEl = document.getElementById('liveness-challenge-text');
            const capBtn = document.getElementById('btn-capture-photo');
            if (!txtEl) return;
            if (state.livenessVerified) {
              txtEl.textContent = '✓ Prueba de vida completada · Presiona el botón blanco para capturar';
              if (capBtn) capBtn.disabled = false;
              return;
            }
            const current = state.livenessChallenges[state.livenessStepIndex];
            txtEl.textContent = current ? current.label : 'Centra tu rostro frente a la cámara';
            if (capBtn) capBtn.disabled = false;
          }
    
          async function waitForFaceApiLibrary(maxWaitMs = 8000) {
            const start = Date.now();
            while (typeof window.faceapi === 'undefined' && Date.now() - start < maxWaitMs) {
              await new Promise((r) => setTimeout(r, 150));
            }
            return typeof window.faceapi !== 'undefined';
          }
    
          async function loadFaceModelsIfAvailable() {
            if (state.modelsLoaded) return true;
            const libReady = await waitForFaceApiLibrary();
            if (!libReady) return false;
            const urls = [APP_CONFIG.faceModelsPrimary, APP_CONFIG.faceModelsFallback, APP_CONFIG.faceModelsTertiary];
            for (const base of urls) {
              try {
                await Promise.all([
                  faceapi.nets.tinyFaceDetector.loadFromUri(base),
                  faceapi.nets.ssdMobilenetv1.loadFromUri(base),
                  faceapi.nets.faceLandmark68Net.loadFromUri(base),
                  faceapi.nets.faceRecognitionNet.loadFromUri(base)
                ]);
                state.modelsLoaded = true;
                return true;
              } catch (_e) {}
            }
            return false;
          }
    
          function evaluateLivenessGeometry(landmarks) {
            if (state.livenessVerified) return true;
            const current = state.livenessChallenges[state.livenessStepIndex];
            if (!current) {
              state.livenessVerified = true;
              updateLivenessBanner();
              return true;
            }
    
            const nose = landmarks.getNose()[3];
            const leftEye = landmarks.getLeftEye()[0];
            const rightEye = landmarks.getRightEye()[3];
            const jaw = landmarks.getJawOutline();
            const mouth = landmarks.getMouth();
    
            const eyeCenterX = (leftEye.x + rightEye.x) / 2;
            const eyeCenterY = (leftEye.y + rightEye.y) / 2;
            const eyeDist = Math.max(1, Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y));
            const yawRatio = (nose.x - eyeCenterX) / eyeDist;
            const pitchRatio = (nose.y - eyeCenterY) / eyeDist;
            const mouthOpenRatio = Math.hypot(mouth[14].x - mouth[18].x, mouth[14].y - mouth[18].y) / eyeDist;
            const chinDist = Math.hypot(jaw[8].x - nose.x, jaw[8].y - nose.y) / eyeDist;
    
            let passed = false;
            if (current.id === 'TURN_LEFT' && yawRatio > 0.14) passed = true;
            else if (current.id === 'TURN_RIGHT' && yawRatio < -0.14) passed = true;
            else if (current.id === 'LOOK_UP' && pitchRatio < 0.42) passed = true;
            else if (current.id === 'LOOK_DOWN' && (pitchRatio > 0.64 || chinDist < 0.85)) passed = true;
            else if (current.id === 'OPEN_MOUTH' && mouthOpenRatio > 0.24) passed = true;
    
            if (passed) {
              state.livenessStepIndex += 1;
              if (state.livenessStepIndex >= state.livenessChallenges.length) {
                state.livenessVerified = true;
              }
              updateLivenessBanner();
            }
            return state.livenessVerified;
          }
    
          async function startCamera() {
            const dotEl = document.getElementById('face-live-dot');
            const txtEl = document.getElementById('face-live-text');
            const video = document.getElementById('camera-video');
    
            try {
              stopCamera();
              if (txtEl) txtEl.textContent = 'Encendiendo cámara y cargando biometría...';
              initLivenessChallenges();
    
              if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Navegador sin soporte de cámara o contexto no seguro (HTTPS).');
              }
    
              let stream = null;
              try {
                stream = await navigator.mediaDevices.getUserMedia({
                  video: { facingMode: state.facingMode, width: { ideal: 720 }, height: { ideal: 960 } },
                  audio: false
                });
              } catch (_constraintErr) {
                stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
              }
    
              state.stream = stream;
              if (video) {
                video.srcObject = stream;
                await video.play().catch(() => {});
              }
    
              const modelsOk = await loadFaceModelsIfAvailable();
              if (!modelsOk) {
                if (dotEl) dotEl.className = 'dot dot--bad';
                if (txtEl) txtEl.textContent = 'Error cargando modelos faciales. Revisa tu conexión.';
                showToast('No se pudieron descargar los modelos biométricos. Verifica tu internet.', 'error');
                return;
              }
    
              if (dotEl) dotEl.className = 'dot dot--ok';
              if (txtEl) txtEl.textContent = 'Rostro despejado · Completa el reto de vida';
              startLiveFaceLoop();
            } catch (err) {
              if (dotEl) dotEl.className = 'dot dot--bad';
              if (txtEl) txtEl.textContent = 'No se pudo acceder a la cámara. Verifica permisos.';
              showToast(`Cámara: ${err?.message || 'Permiso denegado o dispositivo ocupado'}`, 'error');
            }
          }
    
          function stopCamera() {
            if (state.liveLoopTimer) {
              clearInterval(state.liveLoopTimer);
              state.liveLoopTimer = null;
            }
            if (state.stream) {
              state.stream.getTracks().forEach((t) => t.stop());
              state.stream = null;
            }
          }
    
          function startLiveFaceLoop() {
            if (state.liveLoopTimer) clearInterval(state.liveLoopTimer);
            state.liveLoopTimer = setInterval(async () => {
              const video = document.getElementById('camera-video');
              const dotEl = document.getElementById('face-live-dot');
              const txtEl = document.getElementById('face-live-text');
              const ovalEl = document.getElementById('face-oval-guide');
              if (!video || video.readyState < 2 || !state.modelsLoaded || typeof faceapi === 'undefined') return;
    
              try {
                const det = await faceapi
                  .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 256, scoreThreshold: 0.30 }))
                  .withFaceLandmarks()
                  .withFaceDescriptor();
    
                if (!det) {
                  if (dotEl) dotEl.className = 'dot dot--warn';
                  if (txtEl) txtEl.textContent = 'Centra tu rostro dentro del óvalo...';
                  if (ovalEl) ovalEl.classList.remove('is-ok');
                  return;
                }
    
                state.lastDescriptor = det.descriptor;
                state.recentDescriptors.push(det.descriptor);
                if (state.recentDescriptors.length > 4) state.recentDescriptors.shift();
                evaluateLivenessGeometry(det.landmarks);
    
                if (dotEl) dotEl.className = 'dot dot--ok';
                if (txtEl) {
                  txtEl.textContent = state.livenessVerified
                    ? 'Rostro despejado · Listo para capturar foto'
                    : 'Rostro detectado · Realiza la indicación de abajo';
                }
                if (ovalEl) ovalEl.classList.add('is-ok');
              } catch (_e) {}
            }, 420);
          }
    
          function parseEmbeddingVector(raw) {
            if (Array.isArray(raw)) return raw.map(Number);
            if (typeof raw === 'string') {
              const cleaned = raw.trim();
              if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
                try {
                  const parsedJson = JSON.parse(cleaned);
                  if (Array.isArray(parsedJson)) return parsedJson.map(Number);
                } catch (_e) {}
              }
              return cleaned.replace(/[\[\]{}"]/g, '').split(',').map((n) => Number(n.trim())).filter((n) => Number.isFinite(n));
            }
            return null;
          }
    
          function euclideanDistance(a, b) {
            if (!a || !b || a.length !== b.length) return 999;
            let sum = 0;
            for (let i = 0; i < a.length; i++) {
              const d = a[i] - b[i];
              sum += d * d;
            }
            return Math.sqrt(sum);
          }
    
          async function matchDescriptorAgainstSupabase(descriptorsList) {
            const candidates = (Array.isArray(descriptorsList) ? descriptorsList : [descriptorsList]).filter(Boolean);
            if (candidates.length === 0) return null;
            const primaryVec = Array.from(candidates[0]);
            const MAX_DISTANCE_THRESHOLD = 0.85;
    
            try {
              const rpcRes = await fetch(`${APP_CONFIG.supabaseUrl}/rest/v1/rpc/match_guard_pcg`, {
                method: 'POST',
                headers: {
                  apikey: APP_CONFIG.supabaseAnonKey,
                  Authorization: `Bearer ${Suite.token() || APP_CONFIG.supabaseAnonKey}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ p_embedding: `[${primaryVec.join(',')}]` })
              });
              if (rpcRes.ok) {
                const rows = await rpcRes.json();
                if (Array.isArray(rows) && rows.length > 0 && Number(rows[0].distance) <= MAX_DISTANCE_THRESHOLD) {
                  return rows[0];
                }
              }
            } catch (_e) {}
    
            try {
              const res = await fetch(`${APP_CONFIG.supabaseUrl}/rest/v1/pcg_face_embeddings?select=no_empl,nombre_empleado,embedding&limit=10000`, {
                headers: {
                  apikey: APP_CONFIG.supabaseAnonKey,
                  Authorization: `Bearer ${Suite.token() || APP_CONFIG.supabaseAnonKey}`
                }
              });
              if (!res.ok) return null;
              const allRows = await res.json();
              let best = null;
              const candidateArrays = candidates.map((c) => Array.from(c));
    
              for (const row of allRows) {
                const parsed = parseEmbeddingVector(row.embedding);
                if (!parsed || parsed.length !== 128) continue;
    
                for (const candArr of candidateArrays) {
                  const dist = euclideanDistance(candArr, parsed);
                  if (!best || dist < best.distance) {
                    best = {
                      no_empl: String(row.no_empl || '').replace(/^0+/, '').trim(),
                      nombre_empleado: row.nombre_empleado || row.nombre_completo || '',
                      servicio: row.servicio || '',
                      distance: dist
                    };
                  }
                }
              }
              if (best && best.distance <= MAX_DISTANCE_THRESHOLD) return best;
            } catch (_e) {}
    
            return null;
          }
    
          async function captureAndVerifyPhoto() {
            const video = document.getElementById('camera-video');
            const canvas = document.getElementById('camera-canvas');
            if (!video || !canvas) return;
    
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const newPhotoBase64 = canvas.toDataURL('image/jpeg', 0.85);
            const newPhotoSig = computePhotoSignature(newPhotoBase64);
    
            if (state.lastSubmittedPhotoHash && newPhotoSig === state.lastSubmittedPhotoHash) {
              showToast('Debes tomar una fotografía nueva distinta a la del registro anterior.', 'warn');
              resetPhotoCapture();
              return;
            }
    
            state.capturedPhotoBase64 = newPhotoBase64;
    
            const descriptorPool = [...state.recentDescriptors];
            if (state.lastDescriptor) descriptorPool.unshift(state.lastDescriptor);
    
            if (state.modelsLoaded && typeof faceapi !== 'undefined') {
              const det = await faceapi
                .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 }))
                .withFaceLandmarks()
                .withFaceDescriptor();
              if (det && det.descriptor) {
                descriptorPool.unshift(det.descriptor);
              }
            }
    
            document.getElementById('camera-viewport-container')?.classList.add('hidden');
            document.getElementById('photo-preview-container')?.classList.remove('hidden');
            const prevImg = document.getElementById('photo-preview-img');
            if (prevImg) prevImg.src = state.capturedPhotoBase64;
            stopCamera();
    
            const match = descriptorPool.length > 0 ? await matchDescriptorAgainstSupabase(descriptorPool) : null;
            const lockBox = document.getElementById('supervisor-lock-box');
            const unrecModal = document.getElementById('face-unrecognized-modal');
            const formEl = document.getElementById('attendance-form');
            const syncEl = document.getElementById('sync-banner');
            const recSec = document.getElementById('local-records-section');
            const titleEl = document.getElementById('preview-match-title');
            const subEl = document.getElementById('preview-match-sub');
    
            if (!match) {
              state.faceVerified = false;
              state.matchDistance = null;
              if (titleEl) {
                titleEl.textContent = '✕ Rostro NO coincide con ningún elemento registrado';
                titleEl.className = 'pv-title is-bad';
              }
              if (subEl) subEl.textContent = 'Contacta de inmediato a tu supervisor.';
              lockBox?.classList.remove('hidden');
              unrecModal?.classList.remove('hidden');
              formEl?.classList.add('hidden');
              return;
            }
    
            const cleanNo = String(match.no_empl || '').replace(/^0+/, '').trim();
            const rosterInfo = state.rosterMap.get(cleanNo) || {};
            const fullName = (match.nombre_empleado || rosterInfo.nombre || '').toUpperCase();
            const serviceName = (rosterInfo.servicio || match.servicio || 'SIN SERVICIO').toUpperCase();
    
            state.faceVerified = true;
            state.matchDistance = Number(match.distance);
            lockBox?.classList.add('hidden');
            unrecModal?.classList.add('hidden');
            syncEl?.classList.remove('hidden');
            formEl?.classList.remove('hidden');
            recSec?.classList.remove('hidden');
    
            refreshGeolocation();
    
            if (titleEl) {
              titleEl.textContent = `✓ Identidad verificada: ${fullName}`;
              titleEl.className = 'pv-title';
            }
            if (subEl) {
              subEl.textContent = `No. Empl: ${cleanNo} · Distancia 128D: ${state.matchDistance.toFixed(3)}`;
            }
    
            document.getElementById('emp-number').value = cleanNo;
            document.getElementById('emp-name').value = fullName;
            document.getElementById('emp-service').value = serviceName;
            evaluateGeofence();
            updateSubmitButtonState();
    
            setTimeout(() => {
              document.getElementById('observations')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 180);
          }
    
          function resetPhotoCapture() {
            state.capturedPhotoBase64 = '';
            state.matchDistance = null;
            state.faceVerified = false;
            state.lastDescriptor = null;
            state.recentDescriptors = [];
            const prevImg = document.getElementById('photo-preview-img');
            if (prevImg) prevImg.removeAttribute('src');
            clearSignatureCanvasOnly();
            document.getElementById('photo-preview-container')?.classList.add('hidden');
            document.getElementById('supervisor-lock-box')?.classList.add('hidden');
            document.getElementById('face-unrecognized-modal')?.classList.add('hidden');
            document.getElementById('attendance-form')?.classList.add('hidden');
            document.getElementById('camera-viewport-container')?.classList.remove('hidden');
            updateSubmitButtonState();
            startCamera();
          }
    
    
          /* ---- Geocerca (nuevo): política en config/client.js -> politicas.geofence = off | warn | block ---- */
          function evaluateGeofence() {
            const box = document.getElementById('geo-fence-box');
            const policy = (Suite.client.politicas && Suite.client.politicas.geofence) || 'off';
            state.geoAllowed = true; state.geoTag = '';
            const svc = (document.getElementById('emp-service')?.value || '').trim().toUpperCase();
            if (!box || policy === 'off' || !svc || !state.faceVerified) { box?.classList.add('hidden'); return; }
            box.classList.remove('hidden', 'ok', 'bad', 'warn');
            const g = state.geofencesMap.get(svc);
            if (!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lng)) {
              box.classList.add('warn');
              box.textContent = 'Este servicio no tiene geocerca configurada: no se puede validar la ubicación.';
              state.geoTag = 'GEO:SIN_GEOCERCA';
              return;
            }
            const { lat, lng, accuracy } = state.currentGeo;
            if (lat === null || lng === null) {
              box.classList.add('warn');
              box.textContent = 'Esperando señal GPS para validar tu ubicación…';
              state.geoTag = 'GEO:SIN_GPS';
              if (policy === 'block') state.geoAllowed = false;
              return;
            }
            const dist = Math.round(Suite.haversine(lat, lng, g.lat, g.lng));
            const tol = Math.min(Number(accuracy) || 0, 50);
            const inside = dist <= g.radius + tol;
            if (inside) {
              box.classList.add('ok');
              box.textContent = `📍 Dentro del área del servicio (${dist} m de la caseta, radio ${g.radius} m).`;
              state.geoTag = `GEO:DENTRO ${dist}m`;
            } else {
              box.classList.add(policy === 'block' ? 'bad' : 'warn');
              box.textContent = policy === 'block'
                ? `🚫 Estás fuera del área (${dist} m; permitido ${g.radius} m). Acércate a la caseta o al acceso y toma una foto nueva.`
                : `⚠️ Estás fuera del área (${dist} m; permitido ${g.radius} m). El pase se registrará con esta alerta.`;
              state.geoTag = `GEO:FUERA ${dist}m`;
              if (policy === 'block') state.geoAllowed = false;
            }
          }
    
          function setupSignaturePad() {
            const canvas = document.getElementById('signature-pad');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            let drawing = false;
    
            const resizeCanvas = () => {
              const rect = canvas.getBoundingClientRect();
              const targetW = Math.max(280, Math.floor(rect.width || canvas.parentElement?.clientWidth || 320));
              const targetH = Math.max(210, Math.floor(rect.height || 224));
              if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
              }
              ctx.lineWidth = 3.2;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = '#0f172a';
            };
            window.__resizeSignaturePad = resizeCanvas;
            resizeCanvas();
            on(window, 'resize', resizeCanvas);
    
            const getPos = (e) => {
              const rect = canvas.getBoundingClientRect();
              const touch = e.touches ? e.touches[0] : e;
              return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
            };
    
            const startDraw = (e) => {
              resizeCanvas();
              drawing = true;
              const p = getPos(e);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
            };
            const moveDraw = (e) => {
              if (!drawing) return;
              e.preventDefault();
              const p = getPos(e);
              ctx.lineTo(p.x, p.y);
              ctx.stroke();
              state.hasSigned = true;
              const hintEl = document.getElementById('signature-hint-text');
              if (hintEl) {
                hintEl.textContent = '✓ Firma capturada correctamente.';
                hintEl.className = 'sig-hint is-ok';
              }
              updateSubmitButtonState();
            };
            const endDraw = () => { drawing = false; };
    
            canvas.addEventListener('mousedown', startDraw);
            canvas.addEventListener('mousemove', moveDraw);
            on(window, 'mouseup', endDraw);
            canvas.addEventListener('touchstart', startDraw, { passive: false });
            canvas.addEventListener('touchmove', moveDraw, { passive: false });
            on(window, 'touchend', endDraw);
    
            document.getElementById('btn-clear-signature')?.addEventListener('click', () => {
              clearSignatureCanvasOnly();
              updateSubmitButtonState();
            });
          }
    
          function updateSubmitButtonState() {
            const btn = document.getElementById('btn-submit-attendance');
            if (!btn) return;
            const hasFreshPhoto = Boolean(state.capturedPhotoBase64 && state.capturedPhotoBase64.length > 50);
            if (!state.faceVerified) { state.geoAllowed = true; document.getElementById('geo-fence-box')?.classList.add('hidden'); }
            btn.disabled = !(state.faceVerified && hasFreshPhoto && state.hasSigned && !state.isSubmitting && state.geoAllowed);
          }
    
          let geoWatchId = null;
    
          function applyGeoPosition(pos) {
            if (!pos || !pos.coords) return;
            const latitude = Number(pos.coords.latitude);
            const longitude = Number(pos.coords.longitude);
            const acc = Math.round(Number(pos.coords.accuracy || 0));
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    
            state.currentGeo.lat = latitude;
            state.currentGeo.lng = longitude;
            state.currentGeo.accuracy = acc;
            state.currentGeo.coordsText = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    
            const pill = document.getElementById('geo-pill-camera');
            const lbl = document.getElementById('geo-status-label');
            const coordsEl = document.getElementById('geo-coords-text');
            if (pill) pill.textContent = `GPS ±${acc}m`;
            if (lbl) lbl.textContent = acc <= 60 ? 'Ubicación GPS: señal satelital precisa' : 'Ubicación GPS: afinando precisión...';
            if (coordsEl) coordsEl.textContent = `Lat: ${latitude.toFixed(6)} · Lng: ${longitude.toFixed(6)} · Precisión: ±${acc}m`;
            evaluateGeofence();
          }
    
          function refreshGeolocation() {
            const pill = document.getElementById('geo-pill-camera');
            const lbl = document.getElementById('geo-status-label');
            if (!navigator.geolocation) return;
    
            if (geoWatchId !== null) {
              navigator.geolocation.clearWatch(geoWatchId);
              geoWatchId = null;
            }
    
            navigator.geolocation.getCurrentPosition(
              applyGeoPosition,
              () => {
                if (pill && !state.currentGeo.coordsText) pill.textContent = 'GPS sin señal';
                if (lbl && !state.currentGeo.coordsText) lbl.textContent = 'Ubicación GPS: activa el GPS de tu teléfono';
              },
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
    
            geoWatchId = navigator.geolocation.watchPosition(
              applyGeoPosition,
              () => {},
              { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
            );
          }
    
          async function loadRosterFromSupabase() {
            try {
              const res = await fetch(`${APP_CONFIG.supabaseUrl}/rest/v1/pcg_estado_fuerza?select=no_empl,nombre,servicio&limit=3000`, {
                headers: {
                  apikey: APP_CONFIG.supabaseAnonKey,
                  Authorization: `Bearer ${Suite.token() || APP_CONFIG.supabaseAnonKey}`
                }
              });
              if (!res.ok) return;
              const rows = await res.json();
              if (Array.isArray(rows)) {
                rows.forEach((r) => {
                  const no = String(r.no_empl || '').replace(/^0+/, '').trim();
                  if (no) {
                    state.rosterMap.set(no, {
                      nombre: String(r.nombre || '').trim(),
                      servicio: String(r.servicio || '').trim()
                    });
                  }
                });
              }
            } catch (_e) {}
          }
    
          function renderLocalRecords() {
            const listEl = document.getElementById('local-records-list');
            const countEl = document.getElementById('local-records-count');
            if (countEl) {
              countEl.textContent = `${state.localRecords.length} ${state.localRecords.length === 1 ? 'registro' : 'registros'}`;
            }
            if (!listEl) return;
            if (state.localRecords.length === 0) {
              listEl.innerHTML = '<p class="py-3 text-center text-slate-400">Aún no hay registros guardados en esta sesión.</p>';
              return;
            }
            listEl.innerHTML = state.localRecords
              .map(
                (r) => `
                  <div class="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p class="font-bold text-slate-800">${r.movimiento} · ${r.servicio}</p>
                      <p class="text-[11px] text-slate-500">${r.fecha} ${r.hora} · ${r.nombre_completo}</p>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">Enviado</span>
                  </div>
                `
              )
              .join('');
          }
    
          function getMexicoDateISO(dateObj = new Date()) {
            try {
              const parts = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'America/Mexico_City',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
              }).formatToParts(dateObj);
              const y = parts.find((p) => p.type === 'year')?.value;
              const m = parts.find((p) => p.type === 'month')?.value;
              const d = parts.find((p) => p.type === 'day')?.value;
              if (y && m && d) return `${y}-${m}-${d}`;
            } catch (_e) {}
            const fallback = new Date(dateObj.getTime() - 6 * 60 * 60 * 1000);
            return fallback.toISOString().slice(0, 10);
          }
    
          function getMexicoTimeHMS(dateObj = new Date()) {
            try {
              const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'America/Mexico_City',
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              }).formatToParts(dateObj);
              let hh = parts.find((p) => p.type === 'hour')?.value || '00';
              if (hh === '24') hh = '00';
              const mm = parts.find((p) => p.type === 'minute')?.value || '00';
              const ss = parts.find((p) => p.type === 'second')?.value || '00';
              return `${hh}:${mm}:${ss}`;
            } catch (_e) {}
            const fallback = new Date(dateObj.getTime() - 6 * 60 * 60 * 1000);
            return fallback.toISOString().slice(11, 19);
          }
    
          function advanceToNextMovement(currentMov) {
            const sel = document.getElementById('movement-type');
            if (!sel) return;
            const order = ['Entrada', 'Permanencia 1', 'Permanencia 2', 'Salida'];
            const idx = order.indexOf(currentMov);
            if (idx >= 0 && idx < order.length - 1) {
              sel.value = order[idx + 1];
            } else {
              sel.value = 'Entrada';
            }
          }
    
          async function checkDuplicateAttendanceInDB(noEmpl, fechaISO, movimiento) {
            try {
              const url = `${APP_CONFIG.supabaseUrl}/rest/v1/pcg_attendance_logs?no_empl=eq.${encodeURIComponent(noEmpl)}&fecha=eq.${encodeURIComponent(fechaISO)}&movimiento=eq.${encodeURIComponent(movimiento)}&select=registro_id&limit=1`;
              const res = await fetch(url, {
                cache: 'no-store',
                headers: {
                  apikey: APP_CONFIG.supabaseAnonKey,
                  Authorization: `Bearer ${Suite.token() || APP_CONFIG.supabaseAnonKey}`
                }
              });
              if (!res.ok) return false;
              const rows = await res.json();
              return Array.isArray(rows) && rows.length > 0;
            } catch (_e) {
              return false;
            }
          }
    
          async function executeConfirmedAttendance() {
            if (state.isSubmitting) return;
            const now = Date.now();
            const noEmpl = document.getElementById('emp-number').value.replace(/^0+/, '').trim();
            const nombre = document.getElementById('emp-name').value.trim();
            const servicio = document.getElementById('emp-service').value.trim();
            const movimiento = document.getElementById('movement-type').value;
            const observaciones = document.getElementById('observations').value.trim();
    
            const currentPhotoSig = computePhotoSignature(state.capturedPhotoBase64);
            if (!state.faceVerified || !state.capturedPhotoBase64) {
              showToast('Debes tomar una fotografía nueva y verificar identidad antes de registrar.', 'warn');
              returnToHomeForNextRecord(true);
              return;
            }
            if (state.lastSubmittedPhotoHash && currentPhotoSig === state.lastSubmittedPhotoHash) {
              showToast('Esa fotografía ya se usó en el registro anterior. Toma una foto nueva.', 'warn');
              returnToHomeForNextRecord(true);
              return;
            }
    
            const todayISO = getMexicoDateISO(new Date());
            const timeHMS = getMexicoTimeHMS(new Date());
            const turnKey = `${noEmpl}_${todayISO}_${movimiento.toUpperCase().replace(/\s+/g, '_')}`;
    
            if (state.submittedTurnsToday.has(turnKey) || (state.lastSubmitKey === turnKey && now - state.lastSubmitTs < 60000)) {
              document.getElementById('confirm-attendance-modal')?.classList.add('hidden');
              showToast(`Ya registraste "${movimiento}" hoy para este elemento.`, 'warn');
              advanceToNextMovement(movimiento);
              returnToHomeForNextRecord(true);
              return;
            }
    
            state.isSubmitting = true;
            const approveBtn = document.getElementById('btn-approve-confirm');
            if (approveBtn) {
              approveBtn.disabled = true;
              approveBtn.textContent = 'Registrando...';
            }
            document.getElementById('confirm-attendance-modal')?.classList.add('hidden');
            updateSubmitButtonState();
    
            try {
              const alreadyExists = await checkDuplicateAttendanceInDB(noEmpl, todayISO, movimiento);
              if (alreadyExists) {
                state.submittedTurnsToday.add(turnKey);
                advanceToNextMovement(movimiento);
                showToast(`"${movimiento}" ya estaba registrado hoy en base de datos. No se duplicó.`, 'warn');
                returnToHomeForNextRecord(true);
                return;
              }
    
              const sigCanvas = document.getElementById('signature-pad');
              const signatureBase64 = sigCanvas ? sigCanvas.toDataURL('image/png') : '';
    
              let compactPhotoBase64 = state.capturedPhotoBase64 || '';
              try {
                const tmpImg = new Image();
                await new Promise((resolve) => {
                  tmpImg.onload = resolve;
                  tmpImg.onerror = resolve;
                  tmpImg.src = compactPhotoBase64;
                });
                if (tmpImg.width > 0 && tmpImg.height > 0) {
                  const maxW = 480;
                  const scale = Math.min(1, maxW / tmpImg.width);
                  const c = document.createElement('canvas');
                  c.width = Math.round(tmpImg.width * scale);
                  c.height = Math.round(tmpImg.height * scale);
                  c.getContext('2d').drawImage(tmpImg, 0, 0, c.width, c.height);
                  compactPhotoBase64 = c.toDataURL('image/jpeg', 0.78);
                }
              } catch (_e) {}
    
              const recordPayload = {
                registro_id: turnKey,
                fecha: todayISO,
                hora: timeHMS,
                no_empl: noEmpl,
                nombre_completo: nombre,
                servicio: servicio,
                movimiento: movimiento,
                coordenadas: state.currentGeo.coordsText || '',
                foto_url: compactPhotoBase64,
                firma_url: signatureBase64,
                observaciones: [observaciones, state.geoTag].filter(Boolean).join(' · '),
                estatus_biometrico: `Verificado 128D (${state.matchDistance !== null ? state.matchDistance.toFixed(3) : 'OK'})`
              };
    
              const postAttendancePayload = async (payloadObj, useConflict = false) => {
                const endpoint = useConflict
                  ? `${APP_CONFIG.supabaseUrl}/rest/v1/pcg_attendance_logs?on_conflict=registro_id`
                  : `${APP_CONFIG.supabaseUrl}/rest/v1/pcg_attendance_logs`;
                return fetch(endpoint, {
                  method: 'POST',
                  headers: {
                    apikey: APP_CONFIG.supabaseAnonKey,
                    Authorization: `Bearer ${Suite.token() || APP_CONFIG.supabaseAnonKey}`,
                    'Content-Type': 'application/json',
                    Prefer: useConflict ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal'
                  },
                  body: JSON.stringify(payloadObj)
                });
              };
    
              let activePayload = { ...recordPayload };
              let res = await postAttendancePayload(activePayload, false);
    
              for (let attempt = 0; attempt < 8 && !res.ok; attempt++) {
                const errTxt = await res.text().catch(() => '');
                const missingColMatch = errTxt.match(/Could not find the '([^']+)' column/i) || errTxt.match(/column "([^"]+)" of relation/i);
                if (missingColMatch && missingColMatch[1] && Object.prototype.hasOwnProperty.call(activePayload, missingColMatch[1])) {
                  delete activePayload[missingColMatch[1]];
                  res = await postAttendancePayload(activePayload, false);
                  continue;
                }
                if (errTxt.includes('duplicate key') || errTxt.includes('23505')) {
                  res = await postAttendancePayload(activePayload, true);
                  if (!res.ok) {
                    const { registro_id: _omitId, ...withoutIdPayload } = activePayload;
                    res = await postAttendancePayload(withoutIdPayload, false);
                  }
                  continue;
                }
                if (res.status === 413 || errTxt.toLowerCase().includes('payload') || errTxt.toLowerCase().includes('too large')) {
                  delete activePayload.foto_url;
                  delete activePayload.firma_url;
                  res = await postAttendancePayload(activePayload, false);
                  continue;
                }
                const coreFallback = {
                  fecha: todayISO,
                  hora: timeHMS,
                  no_empl: noEmpl,
                  nombre_completo: nombre,
                  servicio: servicio,
                  movimiento: movimiento,
                  coordenadas: state.currentGeo.coordsText || ''
                };
                res = await postAttendancePayload(coreFallback, false);
                break;
              }
    
              if (!res.ok) {
                const errDetail = await res.text().catch(() => '');
                throw new Error(`Error HTTP ${res.status}${errDetail ? `: ${errDetail}` : ''}`);
              }
    
              try {
                const mediaCache = JSON.parse(localStorage.getItem('aegis_attendance_media_cache_v1') || '{}');
                mediaCache[turnKey] = {
                  foto_url: compactPhotoBase64,
                  firma_url: signatureBase64,
                  ts: Date.now()
                };
                const keys = Object.keys(mediaCache);
                if (keys.length > 40) delete mediaCache[keys[0]];
                localStorage.setItem('aegis_attendance_media_cache_v1', JSON.stringify(mediaCache));
              } catch (_e) {}
    
              try {
                localStorage.setItem('aegis_last_attendance_ping', JSON.stringify({ ts: Date.now(), registro_id: turnKey }));
                if (typeof BroadcastChannel !== 'undefined') {
                  const bc = new BroadcastChannel('aegis_attendance_live');
                  bc.postMessage({ type: 'NEW_ATTENDANCE', payload: recordPayload });
                  bc.close();
                }
              } catch (_e) {}
    
              try {
                const recentLocal = JSON.parse(localStorage.getItem('aegis_recent_attendance_logs_v1') || '[]');
                const filteredLocal = Array.isArray(recentLocal)
                  ? recentLocal.filter((item) => item && item.registro_id !== turnKey)
                  : [];
                filteredLocal.unshift(recordPayload);
                localStorage.setItem('aegis_recent_attendance_logs_v1', JSON.stringify(filteredLocal.slice(0, 100)));
              } catch (_e) {}
    
              state.submittedTurnsToday.add(turnKey);
              state.lastSubmitKey = turnKey;
              state.lastSubmitTs = Date.now();
              state.lastSubmittedPhotoHash = currentPhotoSig;
    
              state.localRecords.unshift(recordPayload);
              renderLocalRecords();
              advanceToNextMovement(movimiento);
    
              showToast(`✓ Pase registrado (${movimiento}) a las ${timeHMS}. Nueva captura requerida.`, 'success');
              returnToHomeForNextRecord(true);
            } catch (err) {
              showToast(`Error al guardar pase: ${err.message}`, 'error');
            } finally {
              state.isSubmitting = false;
              if (approveBtn) {
                approveBtn.disabled = false;
                approveBtn.textContent = 'Sí, estoy de acuerdo · Confirmar';
              }
              updateSubmitButtonState();
            }
          }
    
          function bindEvents() {
            document.getElementById('btn-activate-auto-camera')?.addEventListener('click', startCamera);
            document.getElementById('btn-stop-camera')?.addEventListener('click', stopCamera);
            document.getElementById('btn-capture-photo')?.addEventListener('click', captureAndVerifyPhoto);
            document.getElementById('btn-retake-photo')?.addEventListener('click', resetPhotoCapture);
            document.getElementById('btn-modal-retake-photo')?.addEventListener('click', resetPhotoCapture);
            document.getElementById('btn-modal-close-unrecognized')?.addEventListener('click', () => {
              document.getElementById('face-unrecognized-modal')?.classList.add('hidden');
            });
            document.getElementById('btn-refresh-geo')?.addEventListener('click', refreshGeolocation);
    
            document.getElementById('attendance-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              if (!state.faceVerified || !state.capturedPhotoBase64 || state.isSubmitting) return;
              if (!state.hasSigned) {
                showToast('Debes dibujar tu firma dentro del recuadro antes de registrar.', 'warn');
                updateSubmitButtonState();
                return;
              }
    
              const noEmpl = document.getElementById('emp-number').value.trim();
              const nombre = document.getElementById('emp-name').value.trim();
              const servicio = document.getElementById('emp-service').value.trim();
              const movimiento = document.getElementById('movement-type').value;
    
              const summaryBox = document.getElementById('confirm-summary-box');
              if (summaryBox) {
                summaryBox.innerHTML = `
                  <p><strong>Elemento:</strong> ${nombre} (${noEmpl})</p>
                  <p><strong>Servicio:</strong> ${servicio}</p>
                  <p><strong>Movimiento:</strong> ${movimiento}</p>
                  <p><strong>Hora local:</strong> ${getMexicoTimeHMS(new Date())}</p>
                `;
              }
              document.getElementById('confirm-attendance-modal')?.classList.remove('hidden');
            });
    
            document.getElementById('btn-cancel-confirm')?.addEventListener('click', () => {
              document.getElementById('confirm-attendance-modal')?.classList.add('hidden');
            });
    
            document.getElementById('btn-approve-confirm')?.addEventListener('click', () => {
              executeConfirmedAttendance();
            });
          }
    
          async function boot() {
            updateClock();
            clockTimer = setInterval(updateClock, 1000);
            setupSignaturePad();
            refreshGeolocation();
            loadRosterFromSupabase();
            Suite.data.geofences().then((m) => { state.geofencesMap = m; evaluateGeofence(); }).catch(() => {});
            bindEvents();
            startCamera();
          }
    
          function destroy() {
            try { stopCamera(); } catch (_e) {}
            if (clockTimer) clearInterval(clockTimer);
            if (geoWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(geoWatchId);
            cleanups.splice(0).forEach((fn) => fn());
          }
    
          return { boot, destroy };
    
  }

  let inst = null;
  Suite.register('pase_lista', {
    async mount(container, ctx) {
      container.innerHTML = template(ctx);
      Suite.loadScript(Suite.env.faceApiLib).catch(() => Suite.toast('No se pudo cargar la librería facial. Revisa tu conexión.', 'error'));
      inst = create(ctx);
      await inst.boot();
    },
    async unmount() { if (inst) { inst.destroy(); inst = null; } }
  });
})();
