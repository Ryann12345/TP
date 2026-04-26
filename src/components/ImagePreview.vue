<template>
  <div class="preview-overlay" @click.self="$emit('close')">
    <div class="preview-container">
      <button class="close-btn" @click="$emit('close')">
        ✕
      </button>
      
      <div class="preview-content">
        <div class="image-wrapper">
          <img 
            :src="image.blobUrl || getImageSrc(image)" 
            :alt="image.prompt"
            class="preview-image"
          />
        </div>
        
        <div class="preview-sidebar glass-card">
          <h3 class="sidebar-title">图片详情</h3>
          
          <div class="sidebar-section">
            <h4 class="section-subtitle">提示词</h4>
            <p class="prompt-text">{{ image.prompt }}</p>
          </div>
          
          <div class="sidebar-section">
            <h4 class="section-subtitle">参数信息</h4>
            <div class="params-grid">
              <div class="param-item">
                <span class="param-label">比例</span>
                <span class="param-value">{{ image.options?.ratio || '1:1' }}</span>
              </div>
              <div class="param-item">
                <span class="param-label">风格</span>
                <span class="param-value">{{ getStyleName(image.options?.style) }}</span>
              </div>
              <div class="param-item">
                <span class="param-label">模型</span>
                <span class="param-value">{{ image.options?.model || 'flux' }}</span>
              </div>
              <div class="param-item">
                <span class="param-label">种子</span>
                <span class="param-value seed-value">{{ image.seed || '随机' }}</span>
              </div>
            </div>
          </div>
          
          <div class="sidebar-section">
            <h4 class="section-subtitle">生成时间</h4>
            <p class="time-text">{{ formatTime(image.timestamp) }}</p>
          </div>
          
          <div class="sidebar-actions">
            <button class="action-btn primary" @click="downloadImage">
              💾 下载图片
            </button>
            <button class="action-btn" @click="openInNewTab">
              🔗 在新标签页打开
            </button>
            <button class="action-btn" @click="copyImageUrl">
              📋 复制图片链接
            </button>
          </div>
        </div>
      </div>
      
      <div class="toast" v-if="showToast">
        {{ toastMessage }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  image: {
    type: Object,
    required: true
  }
})

const showToast = ref(false)
const toastMessage = ref('')

const getProxyUrl = (originalUrl) => {
  try {
    const encoded = btoa(unescape(encodeURIComponent(originalUrl)))
    return `/api/fetch-image?b64=${encoded}`
  } catch (e) {
    return originalUrl
  }
}

const getImageSrc = (image) => {
  if (image.proxyUrl) {
    return image.proxyUrl
  }
  if (image.url) {
    return getProxyUrl(image.url)
  }
  return ''
}

const styleNames = {
  'none': '无',
  'photographic': '摄影风格',
  'digital-art': '数字艺术',
  'anime': '动漫风格',
  'cinematic': '电影风格',
  'fantasy': '奇幻风格',
  'pixel-art': '像素风格',
  'oil-painting': '油画风格'
}

const getStyleName = (style) => {
  return styleNames[style] || '无'
}

const formatTime = (timestamp) => {
  if (!timestamp) return '未知'
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const showToastMessage = (message) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}

const downloadImage = async () => {
  try {
    showToastMessage('正在准备下载...')
    
    const proxyUrl = getImageSrc(props.image)
    const response = await fetch(proxyUrl, {
      method: 'GET',
      credentials: 'same-origin'
    })
    
    if (!response.ok) {
      throw new Error(`下载失败: ${response.status}`)
    }
    
    const blob = await response.blob()
    const blobUrl = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = `ai-generated-${props.image.timestamp || Date.now()}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(blobUrl)
    
    showToastMessage('下载已开始')
  } catch (error) {
    console.error('下载失败:', error)
    showToastMessage('下载中...')
    setTimeout(() => {
      window.open(props.image.url, '_blank')
    }, 500)
  }
}

const openInNewTab = () => {
  window.open(props.image.url, '_blank')
  showToastMessage('已在新标签页打开')
}

const copyImageUrl = async () => {
  try {
    await navigator.clipboard.writeText(props.image.url)
    showToastMessage('链接已复制到剪贴板')
  } catch (error) {
    console.error('复制失败:', error)
    showToastMessage('复制失败，请手动复制')
  }
}
</script>

<style scoped>
.preview-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
  backdrop-filter: blur(8px);
}

.preview-container {
  position: relative;
  max-width: 1400px;
  width: 100%;
  max-height: 90vh;
}

.close-btn {
  position: absolute;
  top: -50px;
  right: 0;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.close-btn:hover {
  background: rgba(239, 68, 68, 0.8);
  transform: scale(1.1);
}

.preview-content {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 20px;
  height: calc(90vh - 60px);
}

.image-wrapper {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow: hidden;
}

.preview-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.preview-sidebar {
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sidebar-title {
  font-size: 20px;
  font-weight: 600;
  color: #f1f5f9;
  margin: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-subtitle {
  font-size: 13px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0;
}

.prompt-text {
  font-size: 15px;
  color: #e2e8f0;
  line-height: 1.6;
  margin: 0;
  word-break: break-word;
}

.params-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.param-label {
  font-size: 12px;
  color: #94a3b8;
}

.param-value {
  font-size: 14px;
  color: #e2e8f0;
  font-weight: 500;
}

.seed-value {
  font-family: 'Courier New', monospace;
  background: rgba(99, 102, 241, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.time-text {
  font-size: 14px;
  color: #cbd5e1;
  margin: 0;
}

.sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: auto;
}

.action-btn {
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: #cbd5e1;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: center;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.action-btn.primary {
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border: none;
  color: white;
  box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
}

.action-btn.primary:hover {
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
}

.toast {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(99, 102, 241, 0.9);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  animation: slideUp 0.3s ease;
  z-index: 3000;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@media (max-width: 1024px) {
  .preview-content {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr auto;
    height: calc(90vh - 40px);
  }
  
  .image-wrapper {
    max-height: 50vh;
  }
  
  .preview-sidebar {
    max-height: 35vh;
  }
}

@media (max-width: 600px) {
  .preview-overlay {
    padding: 10px;
  }
  
  .close-btn {
    top: -45px;
    right: 10px;
    width: 36px;
    height: 36px;
    font-size: 18px;
  }
  
  .params-grid {
    grid-template-columns: 1fr;
  }
}
</style>
