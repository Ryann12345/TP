<template>
  <div class="history-container glass-card">
    <div class="history-header">
      <h2 class="section-title">历史记录</h2>
      <div class="header-actions">
        <span class="history-count">共 {{ history.length }} 张图片</span>
        <button class="clear-btn btn-secondary" @click="showClearConfirm = true" v-if="history.length > 0">
          清空全部
        </button>
      </div>
    </div>

    <div class="history-grid">
      <div 
        v-for="(item, index) in history" 
        :key="item.timestamp + '-' + index"
        class="history-item glass-card"
      >
        <div class="history-image" @click="previewItem(item)">
          <img 
            :src="item.url" 
            :alt="item.prompt"
            class="thumbnail"
            loading="lazy"
          />
          <div class="image-overlay">
            <span class="preview-hint">点击预览</span>
          </div>
        </div>
        
        <div class="history-info">
          <p class="history-prompt">{{ item.prompt }}</p>
          <div class="history-meta">
            <span class="meta-item">📐 {{ item.options?.ratio || '1:1' }}</span>
            <span class="meta-item">🎨 {{ getStyleName(item.options?.style) }}</span>
            <span class="meta-item">{{ formatTime(item.timestamp) }}</span>
          </div>
        </div>
        
        <div class="history-actions">
          <button class="action-btn" @click="downloadItem(item)" title="下载">
            💾 下载
          </button>
          <button class="action-btn" @click="$emit('regenerate', item)" title="重新生成">
            🔄 重生成
          </button>
          <button class="action-btn delete-btn" @click="$emit('delete', index)" title="删除">
            🗑️ 删除
          </button>
        </div>
      </div>
    </div>

    <div class="clear-confirm" v-if="showClearConfirm">
      <div class="confirm-modal glass-card">
        <p class="confirm-text">确定要清空所有历史记录吗？</p>
        <div class="confirm-buttons">
          <button class="cancel-btn btn-secondary" @click="showClearConfirm = false">取消</button>
          <button class="confirm-btn" @click="clearAll">确定清空</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  history: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['delete', 'regenerate', 'preview'])

const showClearConfirm = ref(false)

const styleNames = {
  'none': '无',
  'photographic': '摄影',
  'digital-art': '数字艺术',
  'anime': '动漫',
  'cinematic': '电影',
  'fantasy': '奇幻',
  'pixel-art': '像素',
  'oil-painting': '油画'
}

const getStyleName = (style) => {
  return styleNames[style] || '无'
}

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
  
  return date.toLocaleDateString('zh-CN')
}

const previewItem = (item) => {
  emit('preview', item)
}

const downloadItem = async (item) => {
  try {
    const response = await fetch(item.url)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `ai-generated-${item.timestamp}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('下载失败:', error)
    window.open(item.url, '_blank')
  }
}

const clearAll = () => {
  props.history.forEach((_, index) => {
    emit('delete', 0)
  })
  showClearConfirm.value = false
}
</script>

<style scoped>
.history-container {
  padding: 30px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.section-title {
  font-size: 24px;
  font-weight: 600;
  color: #f1f5f9;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.history-count {
  font-size: 14px;
  color: #94a3b8;
}

.clear-btn {
  font-size: 13px;
  padding: 8px 16px;
}

.history-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.history-item {
  display: flex;
  gap: 16px;
  padding: 16px;
  align-items: center;
  transition: all 0.3s ease;
}

.history-item:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateX(4px);
}

.history-image {
  position: relative;
  width: 120px;
  height: 120px;
  min-width: 120px;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
}

.thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.history-image:hover .thumbnail {
  transform: scale(1.1);
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.history-image:hover .image-overlay {
  opacity: 1;
}

.preview-hint {
  color: white;
  font-size: 13px;
  font-weight: 500;
}

.history-info {
  flex: 1;
  min-width: 0;
}

.history-prompt {
  font-size: 15px;
  color: #e2e8f0;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
}

.history-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.meta-item {
  font-size: 13px;
  color: #94a3b8;
}

.history-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: #cbd5e1;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.delete-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.3);
  color: #fca5a5;
}

.clear-confirm {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.confirm-modal {
  padding: 30px;
  max-width: 400px;
  width: 90%;
  text-align: center;
}

.confirm-text {
  font-size: 16px;
  color: #e2e8f0;
  margin-bottom: 24px;
}

.confirm-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.cancel-btn,
.confirm-btn {
  padding: 10px 24px;
  font-size: 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.confirm-btn {
  background: rgba(239, 68, 68, 0.8);
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: white;
}

.confirm-btn:hover {
  background: rgba(239, 68, 68, 1);
}

@media (max-width: 768px) {
  .history-container {
    padding: 16px;
  }
  
  .history-item {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .history-image {
    width: 100%;
    height: 200px;
    min-width: auto;
  }
  
  .history-actions {
    flex-direction: row;
    width: 100%;
  }
  
  .history-actions .action-btn {
    flex: 1;
    text-align: center;
  }
  
  .section-title {
    font-size: 20px;
  }
}
</style>
