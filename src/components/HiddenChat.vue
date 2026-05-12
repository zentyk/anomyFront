<template>
  <div class="chat-container">
    <header class="chat-header">
      <div class="status-indicator"></div>
      <h2>Anomy</h2>
      <button class="icon-btn" @click="showRealText = !showRealText" :title="showRealText ? 'Hide text' : 'Show real text'">
        <svg v-if="showRealText" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
        <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
      </button>
      <div class="share-wrapper">
        <button class="icon-btn" @click="shareRoom" title="Copy invitation link">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
        </button>
        <div v-if="showShareTooltip" class="tooltip">
          you are already connected, now share and chat
        </div>
      </div>
    </header>

    <div class="messages-area" ref="messagesArea">
      <div 
        v-for="(msg, index) in messages" 
        :key="index"
        :class="['message', msg.sender === 'me' ? 'sent' : msg.sender === 'system' ? 'system' : 'received']"
      >
        <div class="bubble">
          <template v-if="msg.sender === 'system'">{{ msg.text }}</template>
          <template v-else>{{ showRealText ? msg.text : msg.emojis }}</template>
        </div>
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
        placeholder="Encrypted message..."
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
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { encryptMessage, decryptMessage, parseMatchHash, generateSecureKeyBase64 } from '../services/crypto';
import { useSocket } from '../services/socket';


const messages = ref([]);
const newMessage = ref('');
const messagesArea = ref(null);
const isTyping = ref(false);
const showRealText = ref(true);
const showShareTooltip = ref(false);
let tooltipShownOnce = false;

const { isConnected, connect, sendMessage: sendWsMessage, disconnect } = useSocket();

let currentKey = '';
let currentRoom = '';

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

const shareRoom = async () => {
  const url = `${window.location.origin}${window.location.pathname}#match=${currentRoom}-${currentKey}`;
  try {
    await navigator.clipboard.writeText(url);
    messages.value.push({
      text: 'Invitation link copied to clipboard! Share it externally.',
      sender: 'system',
      time: formatTime()
    });
  } catch (err) {
    messages.value.push({
      text: `Copy your link manually: ${url}`,
      sender: 'system',
      time: formatTime()
    });
  }
  scrollToBottom();
};

// Handler para mensajes entrantes por WebSocket
const handleIncomingMessage = async (emojis) => {
  isTyping.value = false;
  try {
    // Descifrar usando Wasm
    const decrypted = await decryptMessage(emojis, currentKey);
    messages.value.push({
      text: decrypted,
      emojis: emojis,
      sender: 'other',
      time: formatTime()
    });
    scrollToBottom();
  } catch (err) {
    messages.value.push({
      text: `[Wasm error decrypting received message: ${err.message || err}]`,
      sender: 'system'
    });
    scrollToBottom();
  }
};

onMounted(() => {
  // Intentar extraer room_id y key de la URL o session
  const matchData = parseMatchHash();
  
  if (matchData) {
    currentRoom = matchData.roomId;
    currentKey = matchData.keyBase64;
    sessionStorage.setItem('room_id', currentRoom);
    sessionStorage.setItem('crypto_key', currentKey);
    window.history.replaceState(null, null, ' '); // Ocultar hash
  } else {
    currentRoom = sessionStorage.getItem('room_id');
    currentKey = sessionStorage.getItem('crypto_key');
  }

  // Si no existe, simulamos la "creación de sala"
  if (!currentRoom || !currentKey) {
    currentRoom = "room_" + Math.random().toString(36).substring(2, 9);
    currentKey = generateSecureKeyBase64();
    sessionStorage.setItem('room_id', currentRoom);
    sessionStorage.setItem('crypto_key', currentKey);
    
    messages.value.push({
      text: `You created a room. Your link is: #match=${currentRoom}-${currentKey.substring(0, 5)}...`,
      sender: 'system'
    });
  }

  messages.value.push({
    text: `Connecting to anomynous room ${currentRoom}...`,
    sender: 'system',
    time: formatTime()
  });

  // Conectar el WebSocket real
  connect(currentRoom, handleIncomingMessage);

  // Trigger the tooltip shortly after mount
  setTimeout(() => {
    if (!tooltipShownOnce) {
      tooltipShownOnce = true;
      showShareTooltip.value = true;
      setTimeout(() => {
        showShareTooltip.value = false;
      }, 5000);
    }
  }, 1000);
});

onUnmounted(() => {
  disconnect(); // Limpiar conexión al salir del chat
});

const sendMessage = async () => {
  const text = newMessage.value.trim();
  if (!text) return;

  if (!isConnected.value) {
    messages.value.push({ text: '[Error: WebSocket not connected]', sender: 'system' });
    scrollToBottom();
    return;
  }

  // 1. Cifrar el texto plano usando libanomy Wasm PRIMERO
  try {
    const emojis = await encryptMessage(text, currentKey);
    
    // 2. Mostrar localmente
    messages.value.push({
      text: text,
      emojis: emojis,
      sender: 'me',
      time: formatTime()
    });
    
    newMessage.value = '';
    scrollToBottom();

    // 3. Enviar el resultado cifrado (emojis) a través de WebSockets
    sendWsMessage(emojis);
  } catch (error) {
    messages.value.push({
      text: `[Wasm error encrypting message: ${error.message || error}]`,
      sender: 'system'
    });
    scrollToBottom();
  }
};
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  background-color: #050000; /* Almost Black */
  color: #f8fafc;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 100;
}


.chat-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background-color: #0a0000; /* Very dark red/black */
  border-bottom: 1px solid #3f0000; /* Dark red border */
  box-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #dc2626; /* Red 600 */
  margin-right: 12px;
  box-shadow: 0 0 8px #dc2626;
}

.chat-header h2 {
  flex: 1;
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  text-align: left;
  color: #cbd5e1;
}

.icon-btn {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 8px;
  transition: color 0.2s, transform 0.1s;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.icon-btn:hover {
  color: #f8fafc;
  background-color: rgba(255, 255, 255, 0.1);
}

.icon-btn:active {
  transform: scale(0.9);
}

.share-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.tooltip {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 10px;
  background-color: #dc2626;
  color: white;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  z-index: 999;
  pointer-events: none;
  animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.tooltip::before {
  content: '';
  position: absolute;
  top: -6px;
  right: 14px;
  border-width: 0 6px 6px 6px;
  border-style: solid;
  border-color: transparent transparent #dc2626 transparent;
}

@keyframes popIn {
  from { opacity: 0; transform: translateY(-10px) scale(0.9); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.messages-area {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
  background: url('data:image/svg+xml;utf8,<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M0 0h40v40H0V0zm20 20h20v20H20V20zM0 20h20v20H0V20z" fill="%231a0000" fill-opacity="0.6" fill-rule="evenodd"/></svg>');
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
  background-color: #7f1d1d; /* Dark Red */
  color: white;
  border-bottom-right-radius: 4px;
}

.received .bubble {
  background-color: #1c1917; /* Very Dark Stone/Blackish */
  color: #f8fafc;
  border-bottom-left-radius: 4px;
  border: 1px solid #3f0000;
}

.system .bubble {
  background-color: transparent;
  color: #dc2626;
  font-size: 0.8rem;
  text-align: center;
  box-shadow: none;
  border: 1px solid #3f0000;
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
  background-color: #1c1917;
  color: #cbd5e1;
  font-weight: bold;
  letter-spacing: 2px;
  border: 1px solid #3f0000;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.input-area {
  display: flex;
  padding: 15px;
  background-color: #0a0000;
  border-top: 1px solid #3f0000;
  gap: 10px;
}

input {
  flex: 1;
  background-color: #000000;
  border: 1px solid #3f0000;
  color: white;
  border-radius: 24px;
  padding: 12px 20px;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s;
}

input:focus {
  border-color: #dc2626; /* Red focus */
}

.send-btn {
  background-color: #991b1b; /* Red bg */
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
  background-color: #b91c1c; /* Lighter red hover */
}

.send-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.send-btn:disabled {
  background-color: #2c0b0b;
  color: #7f1d1d;
  cursor: not-allowed;
}
</style>
