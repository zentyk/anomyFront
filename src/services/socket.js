// Mock WebSocket Service

class SocketService {
  constructor() {
    this.connected = false;
  }

  connect() {
    this.connected = true;
    console.log('[Socket Mock] Connected securely');
  }

  send(encryptedMessage) {
    if (!this.connected) this.connect();
    console.log(`[Socket Mock] Sending through network: ${encryptedMessage}`);
  }
}

export const socketService = new SocketService();
