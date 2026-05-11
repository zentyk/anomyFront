<template>
  <div class="app-container">
    <WasmDemo v-if="showDemo" />
    <GeoPopGame v-else-if="!showChat" @toggle-chat="onToggleChat" />
    <HiddenChat v-else @close-chat="showChat = false" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import GeoPopGame from './components/GeoPopGame.vue';
import HiddenChat from './components/HiddenChat.vue';
import WasmDemo from './components/WasmDemo.vue';
import { parseMatchHash } from './services/crypto';

const showChat = ref(false);
const showDemo = ref(false);

onMounted(() => {
  // Read URL for #match=BASE64_KEY or #demo
  const hash = window.location.hash;
  
  if (hash === '#demo') {
    showDemo.value = true;
    return;
  }
  
  const matchData = parseMatchHash();
  if (matchData) {
    console.log('Room ID and Secret key detected in hash');
    sessionStorage.setItem('room_id', matchData.roomId);
    sessionStorage.setItem('crypto_key', matchData.keyBase64);
    // Clear the hash from the URL to avoid suspicion
    window.history.replaceState(null, null, ' ');
  }
});

const onToggleChat = () => {
  showChat.value = true;
};
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  position: relative;
}
</style>
