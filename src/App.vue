<template>
  <div class="app-container">
    <HiddenChat />
  </div>
</template>

<script setup>
import HiddenChat from './components/HiddenChat.vue';
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  position: relative;
}
</style>
