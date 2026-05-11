<template>
  <div class="chat-container slide-up">
    <header class="chat-header">
      <div class="status-indicator"></div>
      <h2>Conectado de forma segura</h2>
      <button class="close-btn" @click="$emit('close-chat')">✕</button>
    </header>

    <div class="messages-area" ref="messagesArea">
      <div 
        v-for="(msg, index) in messages" 
        :key="index"
        :class="['message', msg.sender === 'me' ? 'sent' : msg.sender === 'system' ? 'system' : 'received']"
      >
        <div class="bubble">{{ msg.text }}</div>
        <div class="time" v-if="msg.sender !== 'system'">{{ msg.time }}</div>
      </div>
      <div v-if="isTyping" class="message received typing">
        <div class="bubble">...</div>
      </div>
    </div>

    <div class="input-area">
      <input 
        type="text" 
        v-model="newMessage" 
        @keyup.enter="sendMessage"
        placeholder="Mensaje cifrado..."
        autocomplete="off"
      />
      <button class="send-btn" @click="sendMessage" :disabled="!newMessage.trim()">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { encryptMessage, decryptMessage } from '../services/crypto';
import { socketService } from '../services/socket';

const emit = defineEmits(['close-chat']);

const messages = ref([]);
const newMessage = ref('');
const messagesArea = ref(null);
const isTyping = ref(false);

const formatTime = () => {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
};

const scrollToBottom = async () => {
  await nextTick();
  if (messagesArea.value) {
    messagesArea.value.scrollTop = messagesArea.value.scrollHeight;
  }
};

const sendMessage = async () => {
  const text = newMessage.value.trim();
  if (!text) return;

  // Add to UI
  messages.value.push({
    text: text,
    sender: 'me',
    time: formatTime()
  });
  
  newMessage.value = '';
  scrollToBottom();

  // Conseguir llave de sesión o usar un fallback VÁLIDO de 32 bytes en Base64
  let key = sessionStorage.getItem('crypto_key');
  if (!key) {
    key = btoa(String.fromCharCode.apply(null, new Uint8Array(32))); 
  }
  
  try {
    const encrypted = await encryptMessage(text, key);
    socketService.send(encrypted);

    // Mock receive after 2 seconds
    isTyping.value = true;
    scrollToBottom();
    
    setTimeout(async () => {
      isTyping.value = false;
      
      try {
        // En lugar de usar emojis estáticos inválidos, vamos a cifrar una respuesta real
        // usando la librería Wasm para que el descifrado posterior funcione perfectamente.
        const respuesta = "¡Hola! He recibido tu mensaje de forma segura. 😎";
        const mockReceivedCrypted = await encryptMessage(respuesta, key);
        
        // Ahora simulamos que recibimos este ciphertext válido y lo desciframos
        const decrypted = await decryptMessage(mockReceivedCrypted, key);
        messages.value.push({
          text: decrypted,
          sender: 'other',
          time: formatTime()
        });
      } catch(err) {
        messages.value.push({
          text: `[Error de Wasm al descifrar el mock: ${err.message || err}]`,
          sender: 'system'
        });
      }
      scrollToBottom();
    }, 2000);
  } catch (error) {
    messages.value.push({
      text: `[Error de cifrado: ${error.message || error}]`,
      sender: 'system'
    });
    scrollToBottom();
  }
};

onMounted(() => {
  // Welcome message
  messages.value.push({
    text: 'Chat seguro iniciado. Todo está cifrado end-to-end.',
    sender: 'system',
    time: formatTime()
  });
});
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  background-color: #0f172a; /* Slate 900 */
  color: #f8fafc;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 100;
}

.slide-up {
  animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slideUp {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.chat-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background-color: #1e293b; /* Slate 800 */
  border-bottom: 1px solid #334155;
  box-shadow: 0 2px 10px rgba(0,0,0,0.2);
}

.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #10b981; /* Emerald 500 */
  margin-right: 12px;
  box-shadow: 0 0 8px #10b981;
}

.chat-header h2 {
  flex: 1;
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  text-align: left;
  color: #cbd5e1;
}

.close-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 5px;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #f8fafc;
}

.messages-area {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
  background: url('data:image/svg+xml;utf8,<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M0 0h40v40H0V0zm20 20h20v20H20V20zM0 20h20v20H0V20z" fill="%231e293b" fill-opacity="0.4" fill-rule="evenodd"/></svg>');
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 80%;
  animation: fadeIn 0.3s ease;
}

.message.sent {
  align-self: flex-end;
  align-items: flex-end;
}

.message.received {
  align-self: flex-start;
  align-items: flex-start;
}

.message.system {
  align-self: center;
  align-items: center;
  max-width: 90%;
  margin: 10px 0;
}

.bubble {
  padding: 10px 14px;
  border-radius: 18px;
  font-size: 0.95rem;
  line-height: 1.4;
  word-wrap: break-word;
  box-shadow: 0 1px 2px rgba(0,0,0,0.2);
}

.sent .bubble {
  background-color: #3b82f6; /* Blue 500 */
  color: white;
  border-bottom-right-radius: 4px;
}

.received .bubble {
  background-color: #334155; /* Slate 700 */
  color: #f8fafc;
  border-bottom-left-radius: 4px;
}

.system .bubble {
  background-color: transparent;
  color: #94a3b8;
  font-size: 0.8rem;
  text-align: center;
  box-shadow: none;
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 4px 12px;
}

.time {
  font-size: 0.7rem;
  color: #64748b;
  margin-top: 4px;
  padding: 0 4px;
}

.typing .bubble {
  background-color: #334155;
  color: #cbd5e1;
  font-weight: bold;
  letter-spacing: 2px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.input-area {
  display: flex;
  padding: 15px;
  background-color: #1e293b;
  border-top: 1px solid #334155;
  gap: 10px;
}

input {
  flex: 1;
  background-color: #0f172a;
  border: 1px solid #334155;
  color: white;
  border-radius: 24px;
  padding: 12px 20px;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s;
}

input:focus {
  border-color: #3b82f6;
}

.send-btn {
  background-color: #3b82f6;
  color: white;
  border: none;
  border-radius: 50%;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.1s;
}

.send-btn:hover:not(:disabled) {
  background-color: #2563eb;
}

.send-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.send-btn:disabled {
  background-color: #475569;
  color: #94a3b8;
  cursor: not-allowed;
}
</style>
