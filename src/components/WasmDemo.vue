<template>
  <div class="wasm-demo">
    <h2>Integración Wasm: Libanomy (E2EE)</h2>
    <p class="subtitle">Demostración del flujo criptográfico completo usando WebAssembly.</p>
    
    <div class="card">
      <div class="section key-section">
        <button class="action-btn generate-btn" @click="generateKey">
          1. Generar Llave Segura (256-bit)
        </button>
        <div class="result-box" v-if="currentKey">
          <small>Llave Base64:</small>
          <div class="key-text">{{ currentKey }}</div>
        </div>
      </div>

      <div class="section encrypt-section" v-if="currentKey">
        <div class="input-group">
          <input type="text" v-model="plainText" placeholder="Mensaje a cifrar..." />
          <button class="action-btn encrypt-btn" @click="testEncrypt">2. Cifrar</button>
        </div>
        
        <div class="result-box" v-if="encryptedText">
          <small>Ciphertext (Emojis):</small>
          <div class="emoji-text">{{ encryptedText }}</div>
        </div>
      </div>

      <div class="section decrypt-section" v-if="encryptedText">
        <button class="action-btn decrypt-btn" @click="testDecrypt">3. Descifrar</button>
        
        <div class="result-box" v-if="decryptedText">
          <small>Texto Original Recuperado:</small>
          <div class="plain-text">{{ decryptedText }}</div>
        </div>
      </div>
      
      <div class="error-msg" v-if="error">⚠️ {{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { generateSecureKeyBase64, encryptMessage, decryptMessage, setupWasm } from '../services/crypto';

const currentKey = ref('');
const plainText = ref('Hola Mundo Secreto!');
const encryptedText = ref('');
const decryptedText = ref('');
const error = ref('');

const generateKey = async () => {
  try {
    error.value = '';
    await setupWasm(); // Inicializa el Wasm la primera vez
    currentKey.value = generateSecureKeyBase64();
    // Forzar el cifrado inicial del texto por defecto
    if (plainText.value) {
      encryptedText.value = await encryptMessage(plainText.value, currentKey.value);
    }
  } catch (e) {
    error.value = `Error de Wasm: ${e.message || e}`;
  }
};

// Magia en Tiempo Real: Escuchamos cada cambio de tecla en el texto plano
watch(plainText, async (newText) => {
  if (!newText || !currentKey.value) {
    encryptedText.value = '';
    decryptedText.value = '';
    return;
  }
  try {
    error.value = '';
    // Cifra tan rápido como escribes
    encryptedText.value = await encryptMessage(newText, currentKey.value);
  } catch (e) {
    error.value = `Error al cifrar: ${e.message || e}`;
  }
});

// Y también si se modifica el ciphertext manualmente, lo desciframos en tiempo real
watch(encryptedText, async (newCipher) => {
  if (!newCipher || !currentKey.value) {
    decryptedText.value = '';
    return;
  }
  try {
    error.value = '';
    decryptedText.value = await decryptMessage(newCipher, currentKey.value);
  } catch (e) {
    // Es normal que falle mientras escribes emojis manualmente si el padding no está completo
    decryptedText.value = '...'; 
  }
});

const testEncrypt = async () => {
  // Ahora el botón es opcional gracias al tiempo real, pero lo dejamos
  if (!plainText.value) return;
  try {
    error.value = '';
    encryptedText.value = await encryptMessage(plainText.value, currentKey.value);
  } catch (e) {
    error.value = `Error al cifrar: ${e.message || e}`;
  }
};

const testDecrypt = async () => {
  try {
    error.value = '';
    decryptedText.value = await decryptMessage(encryptedText.value, currentKey.value);
  } catch (e) {
    error.value = `Error al descifrar: ${e.message || e}`;
  }
};
</script>

<style scoped>
.wasm-demo {
  padding: 30px 20px;
  background-color: #0f172a;
  color: #f8fafc;
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-family: 'Inter', system-ui, sans-serif;
}

h2 {
  margin: 0;
  color: #38bdf8;
  font-size: 1.8rem;
}

.subtitle {
  color: #94a3b8;
  margin-bottom: 30px;
}

.card {
  background: #1e293b;
  width: 100%;
  max-width: 600px;
  border-radius: 12px;
  padding: 25px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.3);
  display: flex;
  flex-direction: column;
  gap: 25px;
  text-align: left;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.input-group {
  display: flex;
  gap: 10px;
}

input {
  flex: 1;
  padding: 12px 15px;
  background: #0f172a;
  border: 1px solid #334155;
  color: white;
  border-radius: 6px;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s;
}

input:focus { border-color: #3b82f6; }

.action-btn {
  border: none;
  padding: 12px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 1rem;
  transition: transform 0.1s, background-color 0.2s;
}

.action-btn:active { transform: scale(0.98); }

.generate-btn { background: #8b5cf6; color: white; }
.generate-btn:hover { background: #7c3aed; }

.encrypt-btn { background: #3b82f6; color: white; }
.encrypt-btn:hover { background: #2563eb; }

.decrypt-btn { background: #10b981; color: white; align-self: flex-start; }
.decrypt-btn:hover { background: #059669; }

.result-box {
  background: #0f172a;
  padding: 15px;
  border-radius: 6px;
  border-left: 4px solid #38bdf8;
  word-break: break-all;
}

.result-box small {
  color: #94a3b8;
  text-transform: uppercase;
  font-size: 0.75rem;
  font-weight: 700;
  display: block;
  margin-bottom: 5px;
}

.key-text { color: #f59e0b; font-family: monospace; font-size: 0.9rem; }
.emoji-text { font-size: 1.8rem; letter-spacing: 2px; }
.plain-text { color: #10b981; font-weight: bold; font-size: 1.1rem; }

.error-msg {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
  padding: 12px;
  border-radius: 6px;
  border-left: 4px solid #ef4444;
}
</style>
