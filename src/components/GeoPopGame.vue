<template>
  <div class="game-container" @click="handleMiss">
    <h1 class="score" :class="{ 'score-pop': scorePop }">Score: {{ score }}</h1>
    
    <div 
      v-for="shape in shapes" 
      :key="shape.id"
      :class="['shape', shape.type]"
      :style="{ 
        top: shape.y + '%', 
        left: shape.x + '%',
        width: shape.size + 'px',
        height: shape.type !== 'triangle' ? shape.size + 'px' : '0',
        borderLeftWidth: shape.type === 'triangle' ? (shape.size/2) + 'px' : '0',
        borderRightWidth: shape.type === 'triangle' ? (shape.size/2) + 'px' : '0',
        borderBottomWidth: shape.type === 'triangle' ? shape.size + 'px' : '0',
        backgroundColor: shape.type !== 'triangle' ? shape.color : 'transparent',
        borderBottomColor: shape.type === 'triangle' ? shape.color : 'transparent',
        animationDuration: shape.duration + 's'
      }"
      @click.stop="popShape(shape.id)"
    ></div>

    <div class="version" @click.stop="handleVersionClick">v1.0.3</div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

const emit = defineEmits(['toggle-chat']);

const score = ref(0);
const shapes = ref([]);
const scorePop = ref(false);
let shapeIdCounter = 0;
let gameInterval;

const colors = ['#ff0055', '#00ffaa', '#00d4ff', '#ffaa00', '#bf00ff'];
const types = ['circle', 'square', 'triangle'];

const spawnShape = () => {
  if (shapes.value.length > 15) return;
  
  shapes.value.push({
    id: shapeIdCounter++,
    type: types[Math.floor(Math.random() * types.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    x: 10 + Math.random() * 80, // Keep away from edges
    y: 10 + Math.random() * 80,
    size: 40 + Math.random() * 60,
    duration: 1 + Math.random() * 3
  });
};

const popShape = (id) => {
  shapes.value = shapes.value.filter(s => s.id !== id);
  score.value += 10;
  
  // Animate score
  scorePop.value = true;
  setTimeout(() => {
    scorePop.value = false;
  }, 300);
  
  spawnShape();
};

const handleMiss = () => {
  // Optional: play miss sound
};

// Secret trigger logic
let clickCount = 0;
let lastClickTime = 0;

const handleVersionClick = () => {
  const now = Date.now();
  if (now - lastClickTime > 2000) {
    clickCount = 1;
  } else {
    clickCount++;
  }
  
  lastClickTime = now;

  if (clickCount >= 5) {
    clickCount = 0; // Reset
    emit('toggle-chat');
  }
};

// Game loop
onMounted(() => {
  gameInterval = setInterval(() => {
    spawnShape();
    // Randomly remove old shapes to keep it dynamic
    if (shapes.value.length > 5 && Math.random() > 0.5) {
      shapes.value.shift();
    }
  }, 1000);
});

onUnmounted(() => {
  clearInterval(gameInterval);
});
</script>

<style scoped>
.game-container {
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at center, #1a1a2e 0%, #16213e 100%);
  position: relative;
  overflow: hidden;
  user-select: none;
}

.score {
  position: absolute;
  top: 20px;
  left: 0;
  width: 100%;
  text-align: center;
  color: #fff;
  font-family: 'Outfit', 'Inter', sans-serif;
  font-size: 2rem;
  letter-spacing: 2px;
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
  pointer-events: none;
  transition: transform 0.1s ease;
  z-index: 10;
  margin: 0;
}

.score-pop {
  transform: scale(1.2);
  color: #00ffaa;
  text-shadow: 0 0 20px #00ffaa;
}

.shape {
  position: absolute;
  transform: translate(-50%, -50%);
  cursor: pointer;
  animation: pulse infinite alternate ease-in-out;
  box-shadow: 0 0 15px currentColor;
  transition: opacity 0.2s;
}

.shape:active {
  opacity: 0.5;
  transform: translate(-50%, -50%) scale(0.9);
}

.circle {
  border-radius: 50%;
}

.square {
  border-radius: 8px;
}

.triangle {
  width: 0;
  height: 0;
  border-left-style: solid;
  border-right-style: solid;
  border-bottom-style: solid;
  border-left-color: transparent !important;
  border-right-color: transparent !important;
  background-color: transparent !important;
  box-shadow: none;
  filter: drop-shadow(0 0 10px currentColor);
}

@keyframes pulse {
  0% { transform: translate(-50%, -50%) scale(1) rotate(0deg); }
  100% { transform: translate(-50%, -50%) scale(1.1) rotate(15deg); }
}

.version {
  position: absolute;
  bottom: 10px;
  right: 15px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.1);
  cursor: default;
  padding: 15px; /* Larger tap area for mobile */
  z-index: 20;
}
</style>
