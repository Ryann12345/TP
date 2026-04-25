<template>
  <div class="app-container">
    <header class="app-header">
      <div class="logo">
        <span class="logo-icon">✨</span>
        <h1 class="logo-text">AI 文生图系统</h1>
      </div>
      <p class="subtitle">基于 Pollinations.ai 免费模型</p>
    </header>

    <main class="main-content">
      <ImageGenerator @generated="onImageGenerated" />
      <HistoryGallery 
        v-if="history.length > 0" 
        :history="history"
        @delete="deleteHistory"
        @regenerate="regenerateImage"
      />
    </main>

    <ImagePreview 
      v-if="previewImage" 
      :image="previewImage" 
      @close="closePreview"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import ImageGenerator from './components/ImageGenerator.vue'
import HistoryGallery from './components/HistoryGallery.vue'
import ImagePreview from './components/ImagePreview.vue'

const history = ref([])
const previewImage = ref(null)

const onImageGenerated = (imageData) => {
  history.value.unshift(imageData)
  saveHistory()
}

const saveHistory = () => {
  localStorage.setItem('imageHistory', JSON.stringify(history.value.slice(0, 50)))
}

const loadHistory = () => {
  const saved = localStorage.getItem('imageHistory')
  if (saved) {
    try {
      history.value = JSON.parse(saved)
    } catch (e) {
      history.value = []
    }
  }
}

const deleteHistory = (index) => {
  history.value.splice(index, 1)
  saveHistory()
}

const regenerateImage = (item) => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const closePreview = () => {
  previewImage.value = null
}

onMounted(() => {
  loadHistory()
})
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  padding: 20px;
}

.app-header {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 8px;
}

.logo-icon {
  font-size: 36px;
}

.logo-text {
  font-size: 32px;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  color: #94a3b8;
  font-size: 14px;
}

.main-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 30px;
}

@media (max-width: 768px) {
  .logo-text {
    font-size: 24px;
  }
  
  .logo-icon {
    font-size: 28px;
  }
  
  .app-container {
    padding: 10px;
  }
}
</style>
