import { ref } from 'vue';

export function useSocket() {
  const socket = ref(null);
  const isConnected = ref(false);
  const error = ref(null);

  const connect = (roomId, onMessageCallback) => {
    if (!roomId) {
      error.value = "Room ID is required to connect";
      return;
    }

    const baseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';
    const wsUrl = `${baseUrl}/ws/${roomId}`;
    socket.value = new WebSocket(wsUrl);

    socket.value.onopen = () => {
      console.log(`[WebSocket] Connected to room: ${roomId}`);
      isConnected.value = true;
      error.value = null;
    };

    socket.value.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'chat' && data.content) {
          if (onMessageCallback) onMessageCallback(data.content);
        }
      } catch (err) {
        console.error('[WebSocket] Failed to parse message', err);
      }
    };

    socket.value.onerror = (err) => {
      console.error('[WebSocket] Error:', err);
      error.value = "WebSocket error occurred";
    };

    socket.value.onclose = () => {
      console.log('[WebSocket] Connection closed');
      isConnected.value = false;
    };
  };

  const sendMessage = (content) => {
    if (socket.value && socket.value.readyState === WebSocket.OPEN) {
      const payload = JSON.stringify({ type: 'chat', content });
      socket.value.send(payload);
    } else {
      console.error('[WebSocket] Cannot send message, not connected');
    }
  };

  const disconnect = () => {
    if (socket.value) {
      socket.value.close();
      socket.value = null;
    }
  };

  return {
    socket,
    isConnected,
    error,
    connect,
    sendMessage,
    disconnect
  };
}
