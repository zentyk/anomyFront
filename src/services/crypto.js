import init, { encrypt_message, decrypt_message } from '../../pkg/libanomy.js';

let isInitialized = false;

// Inicialización asíncrona de WebAssembly requerida por el target web
export const setupWasm = async () => {
  if (!isInitialized) {
    try {
      await init();
      isInitialized = true;
      console.log("[Crypto] Wasm module initialized successfully");
    } catch (e) {
      console.error("[Crypto] Failed to initialize Wasm:", e);
      throw e;
    }
  }
};

// Generación de llave criptográfica de 256 bits y codificación a Base64
export const generateSecureKeyBase64 = () => {
  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  
  // Convertir Uint8Array a Base64
  let binaryString = '';
  for (let i = 0; i < randomBytes.byteLength; i++) {
    binaryString += String.fromCharCode(randomBytes[i]);
  }
  return btoa(binaryString);
};

export const encryptMessage = async (text, keyBase64) => {
  await setupWasm();
  try {
    const emojiCipher = encrypt_message(text, keyBase64);
    return emojiCipher;
  } catch (error) {
    console.error("[Crypto Error] Failed to encrypt:", error);
    throw error;
  }
};

export const decryptMessage = async (emojiCipher, keyBase64) => {
  await setupWasm();
  try {
    const plainText = decrypt_message(emojiCipher, keyBase64);
    return plainText;
  } catch (error) {
    console.error("[Crypto Error] Failed to decrypt:", error);
    throw error;
  }
};
