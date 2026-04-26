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
      <ImageGenerator 
        @generated="onImageGenerated" 
        @preview="openPreview"
        @favorite="onFavorite"
      />
      <HistoryGallery 
        v-if="history.length > 0" 
        :history="history"
        @delete="deleteHistory"
        @regenerate="regenerateImage"
        @preview="openPreview"
        @favorite="onFavorite"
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
const favorites = ref(new Set())

const onImageGenerated = (imageData) => {
  history.value.unshift(imageData)
  saveHistory()
}

const saveHistory = () => {
  localStorage.setItem('imageHistory', JSON.stringify(history.value.slice(0, 50)))
}

const saveFavorites = () => {
  localStorage.setItem('imageFavorites', JSON.stringify(Array.from(favorites.value)))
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

const loadFavorites = () => {
  const saved = localStorage.getItem('imageFavorites')
  if (saved) {
    try {
      const favArray = JSON.parse(saved)
      favorites.value = new Set(favArray)
    } catch (e) {
      favorites.value = new Set()
    }
  }
}

const deleteHistory = (index) => {
  const deletedItem = history.value[index]
  if (deletedItem && deletedItem.id) {
    favorites.value.delete(deletedItem.id)
    saveFavorites()
  }
  history.value.splice(index, 1)
  saveHistory()
}

const regenerateImage = (item) => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const openPreview = (image) => {
  previewImage.value = image
}

const closePreview = () => {
  previewImage.value = null
}

const onFavorite = ({ image, isFavorite }) => {
  if (isFavorite) {
    favorites.value.add(image.id)
  } else {
    favorites.value.delete(image.id)
  }
  saveFavorites()
}

onMounted(() => {
  loadHistory()
  loadFavorites()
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
