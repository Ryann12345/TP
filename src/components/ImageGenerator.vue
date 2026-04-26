<template>
  <div class="generator-container glass-card">
    <h2 class="section-title">生成图片</h2>
    
    <div class="form-section">
      <label class="form-label">提示词</label>
      <textarea
        v-model="prompt"
        class="textarea-box"
        placeholder="描述你想要生成的图片内容..."
        :disabled="isGenerating"
      ></textarea>
      
      <div class="error-message" v-if="showError">
        {{ errorMessage }}
      </div>

      <div class="examples-section" v-if="!prompt && !isGenerating">
        <span class="examples-label">试试这些示例：</span>
        <div class="examples-list">
          <button
            v-for="(example, index) in examplePrompts"
            :key="index"
            class="example-btn btn-secondary"
            @click="useExample(example)"
            :disabled="isGenerating"
          >
            {{ example }}
          </button>
        </div>
      </div>
    </div>

    <div class="options-grid">
      <div class="option-item">
        <label class="form-label">图片比例</label>
        <select v-model="selectedRatio" class="select-box" :disabled="isGenerating">
          <option value="1:1">1:1 (方形)</option>
          <option value="16:9">16:9 (横屏)</option>
          <option value="9:16">9:16 (竖屏)</option>
          <option value="4:3">4:3 (标准)</option>
          <option value="3:4">3:4 (竖版)</option>
        </select>
      </div>

      <div class="option-item">
        <label class="form-label">风格</label>
        <select v-model="selectedStyle" class="select-box" :disabled="isGenerating">
          <option value="none">无 (使用提示词)</option>
          <option value="photographic">摄影风格</option>
          <option value="digital-art">数字艺术</option>
          <option value="anime">动漫风格</option>
          <option value="cinematic">电影风格</option>
          <option value="fantasy">奇幻风格</option>
          <option value="pixel-art">像素风格</option>
          <option value="oil-painting">油画风格</option>
        </select>
      </div>

      <div class="option-item">
        <label class="form-label">清晰度</label>
        <select v-model="selectedQuality" class="select-box" :disabled="isGenerating">
          <option value="standard">标准 (1024px)</option>
          <option value="high">高清 (1536px)</option>
          <option value="ultra">超清 (2048px)</option>
        </select>
      </div>

      <div class="option-item">
        <label class="form-label">生成数量</label>
        <select v-model="count" class="select-box" :disabled="isGenerating">
          <option :value="1">1 张</option>
          <option :value="2">2 张</option>
          <option :value="3">3 张</option>
          <option :value="4">4 张</option>
        </select>
      </div>
    </div>

    <div class="action-buttons">
      <button 
        class="generate-btn btn-primary" 
        @click="startGeneration"
        :disabled="isGenerating || !prompt.trim()"
      >
        <span v-if="isGenerating" class="loading-text">
          <span class="spinner"></span>
          生成中... ({{ completedCount }}/{{ totalToGenerate }})
        </span>
        <span v-else>🎨 生成图片</span>
      </button>
    </div>

    <div class="loading-progress" v-if="isGenerating">
      <div class="progress-bar">
        <div 
          class="progress-fill" 
          :style="{ width: (completedCount / totalToGenerate * 100) + '%' }"
        ></div>
      </div>
      <p class="progress-text">正在生成图片，请稍候... (单张图片最多等待 45 秒)</p>
    </div>

    <div class="results-grid" v-if="generatedImages.length > 0">
      <h3 class="results-title">生成结果 ({{ generatedImages.length }} 张)</h3>
      <div class="images-grid">
        <div 
          v-for="(image, index) in generatedImages" 
          :key="image.id"
          class="image-card glass-card"
        >
          <div class="image-wrapper" :class="{ 'has-error': image.status === 'error' }">
            <template v-if="image.status === 'loading'">
              <div class="image-loading">
                <span class="spinner large"></span>
                <p class="loading-text">正在生成图片...</p>
                <p class="loading-hint">Pollinations.ai 正在处理中</p>
              </div>
            </template>
            
            <template v-else-if="image.status === 'error'">
              <div class="image-error">
                <div class="error-icon">⚠️</div>
                <p class="error-title">图片生成失败</p>
                <p class="error-detail">{{ image.errorMessage || '网络错误或API响应超时' }}</p>
                <div class="error-actions">
                  <button class="retry-btn" @click="retryImage(index)">
                    🔄 重试
                  </button>
                  <button class="copy-url-btn" @click="copyImageUrl(image)" title="复制链接">
                    📋 复制链接
                  </button>
                </div>
              </div>
            </template>
            
            <template v-else>
              <img 
                :src="image.blobUrl || image.proxyUrl" 
                :alt="image.prompt"
                class="generated-image"
                @click="previewImage(image)"
              />
              <div class="image-overlay">
                <div class="image-actions-top">
                  <button 
                    class="favorite-btn" 
                    :class="{ 'is-favorite': isFavorite(image.id) }"
                    @click.stop="toggleFavorite(image)"
                    :title="isFavorite(image.id) ? '取消收藏' : '收藏'"
                  >
                    {{ isFavorite(image.id) ? '❤️' : '🤍' }}
                  </button>
                </div>
                <div class="image-actions">
                  <button class="action-btn" @click="previewImage(image)" title="大图预览">
                    🔍 预览
                  </button>
                  <button class="action-btn" @click="downloadImage(image)" title="下载">
                    💾 下载
                  </button>
                  <button class="action-btn" @click="copyImageUrl(image)" title="复制链接">
                    📋 复制
                  </button>
                  <button class="action-btn" @click="regenerateSingle(image)" title="重新生成">
                    🔄 重生成
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
    
    <div class="toast" v-if="showToast">
      {{ toastMessage }}
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['generated', 'preview', 'favorite'])

const prompt = ref('')
const selectedRatio = ref('1:1')
const selectedStyle = ref('none')
const selectedQuality = ref('standard')
const count = ref(1)

const isGenerating = ref(false)
const completedCount = ref(0)
const totalToGenerate = ref(0)
const generatedImages = ref([])
const showError = ref(false)
const errorMessage = ref('')
const showToast = ref(false)
const toastMessage = ref('')
const favorites = ref(new Set())

const examplePrompts = [
  '一只可爱的猫咪在樱花树下',
  '赛博朋克风格的未来城市夜景',
  '梦幻般的星空下的宁静湖泊',
  '复古风格的咖啡馆内部',
  '科幻风格的太空站控制中心'
]

const stylePrompts = {
  'photographic': ', 专业摄影, 8K, 高清, 写实, 自然光, 高细节',
  'digital-art': ', 数字艺术, 4K, 概念艺术, 渲染, 艺术站风格',
  'anime': ', 动漫风格, 吉卜力风格, 二次元, 动画, 精美画风',
  'cinematic': ', 电影风格, 杜比视界, 电影灯光, 镜头光晕, 史诗感',
  'fantasy': ', 奇幻风格, 魔法, 幻想, 史诗, 神秘, 神话生物',
  'pixel-art': ', 像素风格, 8位, 复古游戏, 像素艺术, 游戏美学',
  'oil-painting': ', 油画风格, 笔触, 绘画, 艺术, 古典, 博物馆级'
}

const qualitySizes = {
  'standard': 1024,
  'high': 1536,
  'ultra': 2048
}

const useExample = (example) => {
  prompt.value = example
}

const calculateDimensions = () => {
  const baseSize = qualitySizes[selectedQuality.value]
  const ratio = selectedRatio.value.split(':').map(Number)
  const [w, h] = ratio
  
  if (w >= h) {
    return {
      width: baseSize,
      height: Math.round(baseSize * h / w)
    }
  } else {
    return {
      width: Math.round(baseSize * w / h),
      height: baseSize
    }
  }
}

const buildFullPrompt = () => {
  let fullPrompt = prompt.value.trim()
  if (selectedStyle.value !== 'none' && stylePrompts[selectedStyle.value]) {
    fullPrompt += stylePrompts[selectedStyle.value]
  }
  return fullPrompt
}

const generateImageUrl = (options = {}) => {
  const fullPrompt = options.prompt || buildFullPrompt()
  const { width, height } = options.dimensions || calculateDimensions()
  
  let url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}`
  
  const params = new URLSearchParams()
  params.append('width', width)
  params.append('height', height)
  params.append('model', 'turbo')
  params.append('nologo', 'true')
  params.append('seed', options.seed || Date.now())
  
  const queryString = params.toString()
  if (queryString) {
    url += `?${queryString}`
  }
  
  return url
}

const getProxyUrl = (originalUrl) => {
  try {
    const encoded = btoa(unescape(encodeURIComponent(originalUrl)))
    return `/api/fetch-image?b64=${encoded}`
  } catch (e) {
    return originalUrl
  }
}

const fetchImageAsBlob = async (proxyUrl, timeout = 30000) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)
  
  try {
    console.log(`[FetchImage] 正在获取: ${proxyUrl.substring(0, 80)}...`)
    
    const response = await fetch(proxyUrl, {
      method: 'GET',
      credentials: 'same-origin',
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    
    const contentType = response.headers.get('Content-Type') || ''
    console.log(`[FetchImage] 响应状态: ${response.status}, Content-Type: ${contentType}`)
    
    if (!contentType.startsWith('image/') && !contentType.startsWith('application/octet-stream')) {
      throw new Error(`无效的 Content-Type: ${contentType}`)
    }
    
    const blob = await response.blob()
    console.log(`[FetchImage] 图片大小: ${blob.size} bytes, type: ${blob.type}`)
    
    if (blob.size < 100) {
      throw new Error('图片数据过小，可能是占位图')
    }
    
    const blobUrl = URL.createObjectURL(blob)
    return { success: true, blobUrl, blob }
    
  } catch (error) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('请求超时')
    }
    throw error
  }
}

const waitForImage = async (imageData, options = {}) => {
  const maxWaitTime = options.maxWaitTime || 90000
  const startTime = Date.now()
  const proxyUrl = getProxyUrl(imageData.url)
  
  let retryCount = 0
  const maxRetries = 15
  const initialDelay = 8000
  const retryDelay = 5000
  
  imageData.proxyUrl = proxyUrl
  
  console.log(`[WaitForImage] 开始等待图片生成，初始延迟 ${initialDelay/1000}秒...`)
  await new Promise(resolve => setTimeout(resolve, initialDelay))
  
  const attemptLoad = async () => {
    const elapsed = Date.now() - startTime
    
    if (elapsed > maxWaitTime) {
      imageData.status = 'error'
      imageData.errorMessage = '生成超时，请稍后重试'
      throw new Error('生成超时')
    }
    
    try {
      console.log(`[WaitForImage] 尝试获取图片 (${retryCount + 1}/${maxRetries}): ${proxyUrl.substring(0, 60)}...`)
      
      const result = await fetchImageAsBlob(proxyUrl, Math.min(20000, maxWaitTime - elapsed))
      
      if (result.success) {
        imageData.status = 'success'
        imageData.errorMessage = null
        imageData.blobUrl = result.blobUrl
        imageData.blob = result.blob
        imageData.displayUrl = result.blobUrl
        console.log(`[WaitForImage] 图片加载成功! blobUrl: ${result.blobUrl.substring(0, 40)}...`)
        return true
      }
    } catch (error) {
      console.log(`[WaitForImage] 尝试 ${retryCount + 1} 失败:`, error.message)
      
      retryCount++
      
      if (retryCount >= maxRetries) {
        imageData.status = 'error'
        imageData.errorMessage = error.message || '图片生成失败，请重试'
        throw error
      }
      
      console.log(`[WaitForImage] ${retryDelay/1000}秒后重试...`)
      await new Promise(resolve => setTimeout(resolve, retryDelay))
      return attemptLoad()
    }
  }
  
  return attemptLoad()
}

const createImageData = (options = {}) => {
  const imageSeed = options.seed || Math.floor(Math.random() * 1000000)
  const imageUrl = generateImageUrl({
    seed: imageSeed,
    prompt: options.prompt,
    dimensions: options.dimensions
  })
  
  return {
    id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
    url: imageUrl,
    prompt: options.prompt || prompt.value,
    status: 'loading',
    errorMessage: null,
    seed: imageSeed,
    options: {
      ratio: selectedRatio.value,
      style: selectedStyle.value,
      quality: selectedQuality.value
    },
    retryCount: 0,
    timestamp: Date.now()
  }
}

const showToastMessage = (message) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}

const startGeneration = async () => {
  if (!prompt.value.trim()) {
    showError.value = true
    errorMessage.value = '请输入提示词'
    return
  }
  
  showError.value = false
  isGenerating.value = true
  completedCount.value = 0
  totalToGenerate.value = count.value
  generatedImages.value = []
  
  const dimensions = calculateDimensions()
  const fullPrompt = buildFullPrompt()
  
  const newImages = []
  
  for (let i = 0; i < count.value; i++) {
    const imageData = createImageData({
      prompt: fullPrompt,
      dimensions: dimensions
    })
    
    newImages.push(imageData)
    generatedImages.value = [...newImages]
    
    try {
      console.log(`正在生成第 ${i + 1}/${count.value} 张图片...`)
      console.log('URL:', imageData.url)
      
      await waitForImage(imageData, { maxWaitTime: 45000 })
      
      completedCount.value = i + 1
      emit('generated', { ...imageData })
      
    } catch (error) {
      console.error(`第 ${i + 1} 张图片生成失败:`, error.message)
      completedCount.value = i + 1
    }
    
    generatedImages.value = [...newImages]
    
    if (i < count.value - 1) {
      await new Promise(resolve => setTimeout(resolve, 500))
    }
  }
  
  isGenerating.value = false
}

const retryImage = async (index) => {
  const image = generatedImages.value[index]
  if (!image) return
  
  image.status = 'loading'
  image.errorMessage = null
  image.retryCount = (image.retryCount || 0) + 1
  
  generatedImages.value = [...generatedImages.value]
  
  try {
    const newSeed = Math.floor(Math.random() * 1000000)
    const newUrl = generateImageUrl({
      seed: newSeed,
      prompt: image.prompt + (stylePrompts[image.options?.style] || ''),
      dimensions: calculateDimensions()
    })
    
    image.url = newUrl
    image.seed = newSeed
    generatedImages.value = [...generatedImages.value]
    
    await waitForImage(image, { maxWaitTime: 45000 })
    
    emit('generated', { ...image })
    
  } catch (error) {
    console.error('重试失败:', error)
  }
  
  generatedImages.value = [...generatedImages.value]
}

const regenerateSingle = async (image) => {
  const newSeed = Math.floor(Math.random() * 1000000)
  const newUrl = generateImageUrl({
    seed: newSeed,
    prompt: image.prompt + (stylePrompts[image.options?.style] || ''),
    dimensions: calculateDimensions()
  })
  
  const newImageData = {
    id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
    url: newUrl,
    prompt: image.prompt,
    status: 'loading',
    errorMessage: null,
    seed: newSeed,
    options: image.options,
    retryCount: 0,
    timestamp: Date.now()
  }
  
  generatedImages.value.push(newImageData)
  generatedImages.value = [...generatedImages.value]
  
  try {
    await waitForImage(newImageData, { maxWaitTime: 45000 })
    emit('generated', { ...newImageData })
  } catch (error) {
    console.error('重新生成失败:', error)
  }
  
  generatedImages.value = [...generatedImages.value]
}

const previewImage = (image) => {
  emit('preview', image)
}

const isFavorite = (imageId) => {
  return favorites.value.has(imageId)
}

const toggleFavorite = (image) => {
  if (favorites.value.has(image.id)) {
    favorites.value.delete(image.id)
    showToastMessage('已取消收藏')
  } else {
    favorites.value.add(image.id)
    showToastMessage('已添加到收藏')
  }
  emit('favorite', { image, isFavorite: favorites.value.has(image.id) })
}

const copyImageUrl = async (image) => {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(image.url)
      showToastMessage('链接已复制到剪贴板')
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = image.url
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      showToastMessage('链接已复制到剪贴板')
    }
  } catch (error) {
    console.error('复制失败:', error)
    showToastMessage('复制失败，请手动复制')
  }
}

const openInNewTab = (image) => {
  window.open(image.url, '_blank')
}

const downloadImage = async (image) => {
  try {
    showToastMessage('正在准备下载...')
    
    const response = await fetch(image.proxyUrl || getProxyUrl(image.url), {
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
    a.download = `ai-generated-${image.timestamp || Date.now()}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(blobUrl)
    
    showToastMessage('下载已开始')
  } catch (error) {
    console.error('下载失败:', error)
    showToastMessage('下载中...')
    setTimeout(() => {
      window.open(image.url, '_blank')
    }, 500)
  }
}
</script>

<style scoped>
.generator-container {
  padding: 30px;
}

.section-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #f1f5f9;
}

.form-section {
  margin-bottom: 24px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #cbd5e1;
  margin-bottom: 8px;
}

.error-message {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  padding: 12px 16px;
  border-radius: 8px;
  margin-top: 12px;
  font-size: 14px;
}

.examples-section {
  margin-top: 12px;
}

.examples-label {
  font-size: 13px;
  color: #94a3b8;
  margin-bottom: 8px;
  display: block;
}

.examples-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.example-btn {
  font-size: 13px;
  padding: 8px 14px;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.option-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-buttons {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.generate-btn {
  padding: 14px 32px;
  font-size: 16px;
  min-width: 200px;
}

.loading-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.spinner.large {
  width: 40px;
  height: 40px;
  border-width: 3px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-progress {
  margin-top: 20px;
  padding: 16px;
  background: rgba(99, 102, 241, 0.1);
  border-radius: 12px;
  border: 1px solid rgba(99, 102, 241, 0.2);
}

.progress-bar {
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 14px;
  color: #cbd5e1;
  text-align: center;
}

.results-grid {
  margin-top: 30px;
}

.results-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #f1f5f9;
}

.images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.image-card {
  position: relative;
  overflow: hidden;
  border-radius: 12px;
  aspect-ratio: 1 / 1;
  padding: 0;
}

.image-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-wrapper.has-error {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(249, 115, 22, 0.1));
}

.image-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 20px;
  text-align: center;
}

.image-loading .loading-text {
  font-size: 16px;
  color: #e2e8f0;
  font-weight: 500;
}

.image-loading .loading-hint {
  font-size: 12px;
  color: #94a3b8;
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  text-align: center;
  height: 100%;
}

.error-icon {
  font-size: 48px;
}

.error-title {
  font-size: 16px;
  color: #fca5a5;
  font-weight: 600;
  margin: 0;
}

.error-detail {
  font-size: 13px;
  color: #94a3b8;
  margin: 0;
  line-height: 1.5;
}

.error-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.retry-btn,
.copy-url-btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
}

.retry-btn {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
}

.retry-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}

.copy-url-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.copy-url-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.generated-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.image-card:hover .generated-image {
  transform: scale(1.05);
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent 50%);
  opacity: 0;
  transition: opacity 0.3s ease;
  display: flex;
  align-items: flex-end;
  padding: 16px;
}

.image-card:hover .image-overlay {
  opacity: 1;
}

.image-actions {
  display: flex;
  gap: 8px;
  width: 100%;
}

.action-btn {
  flex: 1;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: white;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.25);
}

.generated-image.hidden {
  display: none;
}

.generated-image {
  cursor: pointer;
}

.image-actions-top {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
}

.favorite-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  backdrop-filter: blur(4px);
}

.favorite-btn:hover {
  background: rgba(0, 0, 0, 0.7);
  transform: scale(1.1);
}

.favorite-btn.is-favorite {
  background: rgba(239, 68, 68, 0.3);
}

.toast {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(99, 102, 241, 0.95);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  animation: slideUp 0.3s ease;
  z-index: 1000;
  backdrop-filter: blur(8px);
  box-shadow: 0 4px 20px rgba(99, 102, 241, 0.4);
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

@media (max-width: 768px) {
  .generator-container {
    padding: 16px;
  }
  
  .options-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  
  .images-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  
  .section-title {
    font-size: 20px;
  }
}

@media (max-width: 480px) {
  .options-grid {
    grid-template-columns: 1fr;
  }
  
  .images-grid {
    grid-template-columns: 1fr;
  }
  
  .error-actions {
    flex-direction: column;
    width: 100%;
  }
  
  .retry-btn,
  .copy-url-btn {
    width: 100%;
  }
}
</style>
