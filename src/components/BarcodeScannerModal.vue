<template>
  <Teleport to="body">
    <div class="scanner-overlay" @click.self="closeScanner">
      <div class="scanner-card">
        <div class="scanner-header">
          <h3>📷 {{ title }}</h3>
          <button type="button" class="scanner-close" @click="closeScanner" aria-label="Cerrar escáner">✕</button>
        </div>

        <p class="scanner-subtitle">{{ subtitle }}</p>

        <!-- Vista de cámara (cuando BarcodeDetector + cámara están disponibles) -->
        <div v-if="cameraActive" class="scanner-viewport">
          <video ref="videoRef" class="scanner-video" autoplay playsinline muted></video>
          <div class="scanner-reticle">
            <div class="scanner-laser"></div>
          </div>
        </div>

        <div v-if="cameraError" class="scanner-notice">
          ⚠️ {{ cameraError }}
        </div>

        <div v-else-if="!supportsBarcodeDetector && !cameraActive" class="scanner-notice">
          ℹ️ Tu navegador no soporta escaneo automático por cámara (compatible en Chrome Android / Edge). Puedes introducir el código manualmente abajo.
        </div>

        <!-- Entrada manual siempre disponible como respaldo -->
        <form class="scanner-manual-form" @submit.prevent="submitManualCode">
          <input
            v-model="manualCode"
            type="text"
            inputmode="numeric"
            class="input-field"
            placeholder="Ej. 9788437604947 (ISBN / EAN)"
            aria-label="Código ISBN o EAN"
          />
          <button type="submit" class="btn-primary scanner-submit" :disabled="!manualCode.trim()">
            Buscar
          </button>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

withDefaults(
  defineProps<{
    title?: string;
    subtitle?: string;
  }>(),
  {
    title: 'Escanear código de barras',
    subtitle: 'Apunta la cámara al código de barras (ISBN / EAN) del libro o juego.',
  }
);

const emit = defineEmits<{
  (e: 'detected', code: string): void;
  (e: 'close'): void;
}>();

const videoRef = ref<HTMLVideoElement | null>(null);
const cameraActive = ref(false);
const cameraError = ref('');
const manualCode = ref('');
const supportsBarcodeDetector = ref(false);

let stream: MediaStream | null = null;
let scanTimer: ReturnType<typeof setTimeout> | null = null;
let stopped = false;

function stopCamera() {
  stopped = true;
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  cameraActive.value = false;
}

function closeScanner() {
  stopCamera();
  emit('close');
}

function submitManualCode() {
  const cleaned = manualCode.value.replace(/[^0-9Xx]/g, '').trim();
  if (!cleaned) return;
  stopCamera();
  emit('detected', cleaned);
}

async function startCameraScanner() {
  if (typeof window === 'undefined') return;

  const hasDetector = 'BarcodeDetector' in window;
  supportsBarcodeDetector.value = hasDetector;

  if (!hasDetector || !navigator.mediaDevices?.getUserMedia) {
    return;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    cameraActive.value = true;

    // Esperar a que el elemento <video> monte
    await new Promise((r) => setTimeout(r, 50));

    if (videoRef.value && stream) {
      videoRef.value.srcObject = stream;
      await videoRef.value.play().catch(() => {});
    }

    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    const detector = new BarcodeDetectorCtor({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
    });

    const scanLoop = async () => {
      if (stopped || !videoRef.value) return;
      try {
        if (videoRef.value.readyState >= 2) {
          const barcodes = await detector.detect(videoRef.value);
          if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
            const code = String(barcodes[0].rawValue).trim();
            stopCamera();
            emit('detected', code);
            return;
          }
        }
      } catch {
        // Ignorar frames fallidos
      }
      if (!stopped) {
        scanTimer = setTimeout(scanLoop, 180);
      }
    };

    scanTimer = setTimeout(scanLoop, 250);
  } catch (err: any) {
    stopCamera();
    cameraError.value =
      err?.name === 'NotAllowedError'
        ? 'Permiso de cámara denegado. Puedes escribir el código ISBN/EAN manualmente.'
        : 'No se pudo acceder a la cámara. Puedes escribir el código ISBN/EAN manualmente.';
  }
}

onMounted(() => {
  startCameraScanner();
});

onUnmounted(() => {
  stopCamera();
});
</script>

<style scoped>
.scanner-overlay {
  position: fixed;
  inset: 0;
  z-index: 1300;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.scanner-card {
  width: 100%;
  max-width: 440px;
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  padding: 1.25rem;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}

.scanner-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.4rem;
}

.scanner-header h3 {
  font-size: 1.05rem;
  font-weight: 700;
  margin: 0;
}

.scanner-close {
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 1.1rem;
  cursor: pointer;
}

.scanner-subtitle {
  font-size: 0.82rem;
  color: var(--color-text-secondary);
  margin-bottom: 1rem;
}

.scanner-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  background: #000;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 1rem;
}

.scanner-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scanner-reticle {
  position: absolute;
  inset: 18% 12%;
  border: 2px solid rgba(6, 182, 212, 0.85);
  border-radius: 10px;
  box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
}

.scanner-laser {
  width: 100%;
  height: 2px;
  background: #f43f5e;
  box-shadow: 0 0 8px #f43f5e;
}

.scanner-notice {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.7rem 0.85rem;
  margin-bottom: 1rem;
}

.scanner-manual-form {
  display: flex;
  gap: 0.5rem;
}

.scanner-manual-form .input-field {
  flex: 1;
}

.scanner-submit {
  flex-shrink: 0;
  padding: 0.5rem 1rem;
}
</style>
