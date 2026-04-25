<template>
  <div class="generator-container glass-card">
    <h2 class="section-title">生成图片</h2>
    
    <div class="form-section">
      <label class="form-label">提示词</label>
      <textarea
        v-model="prompt"
        class="textarea-box"
        placeholder="描述你想要生成的图片内容..."
        :disabled="isLoading"
      ></textarea>
      
      <div class="error-message" v-if="showError">
        {{ errorMessage }}
      </div>

      <div class="examples-section" v-if="!prompt">
        <span class="examples-label">试试这些示例：</span>
        <div class="examples-list">
          <button
            v-for="(example, index) in examplePrompts"
            :key="index"
            class="example-btn btn-secondary"
            @click="useExample(example)"
            :disabled="isLoading"
          >
            {{ example }}
          </button>
        </div>
      </div>
    </div>

    <div class="options-grid">
      <div class="option-item">
        <label class="form-label">图片比例</label>
        <select v-model="selectedRatio" class="select-box" :disabled="isLoading">
          <option value="1:1">1:1 (方形)</option>
          <option value="16:9">16:9 (横屏)</option>
          <option value="9:16">9:16 (竖屏)</option>
          <option value="4:3">4:3 (标准)</option>
          <option value="3:4">3:4 (竖版)</option>
        </select>
      </div>

      <div class="option-item">
        <label class="form-label">风格</label>
        <select v-model="selectedStyle" class="select-box" :disabled="isLoading">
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
        <select v-model="selectedQuality" class="select-box" :disabled="isLoading">
          <option value="standard">标准 (1024px)</option>
          <option value="high">高清 (1536px)</option>
          <option value="ultra">超清 (2048px)</option>
        </select>
      </div>

      <div class="option-item">
        <label class="form-label">生成数量</label>
        <select v-model="count" class="select-box" :disabled="isLoading">
          <option :value="1">1 张</option>
          <option :value="2">2 张</option>
          <option :value="3">3 张</option>
          <option :value="4">4 张</option>
        </select>
      </div>
    </div>

    <div class="action-buttons">
      <button class="generate-btn btn-primary" @click="generateImages" :disabled="isLoading || !prompt.trim()">
        <span v-if="isLoading" class="loading-text">
          <span class="spinner"></span>
          生成中...
        </span>
        <span v-else>🎨 生成图片</span>
      </button>
    </div>

    <div class="results-grid" v-if="generatedImages.length > 0">
      <h3 class="results-title">生成结果 ({{ generatedImages.length }} 张)</h3>
      <div class="images-grid">
        <div v-for="(image, index) in generatedImages" :key="image.id" class="image-card glass-card">
          <img :src="image.url" :alt="image.prompt" class="generated-image" />
          <div class="image-overlay">
            <div class="image-actions">
              <button class="action-btn" @click="openInNewTab(image)">🔗 打开</button>
              <button class="action-btn" @click="downloadImage(image)">💾 下载</button>
              <button class="action-btn" @click="regenerateSingle(image)" :disabled="isLoading">🔄 重生成</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['generated'])

const prompt = ref('')
const selectedRatio = ref('1:1')
const selectedStyle = ref('none')
const selectedQuality = ref('standard')
const count = ref(1)
const isLoading = ref(false)
const generatedImages = ref([])
const showError = ref(false)
const errorMessage = ref('')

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

const useExample = (example) => {
  prompt.value = example
}

const calculateDimensions = () => {
  const baseSize = {
    'standard': 1024,
    'high': 1536,
    'ultra': 2048
  }[selectedQuality.value]
  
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
  params.append('model', 'flux')
  params.append('nologo', 'true')
  
  if (options.seed !== undefined && options.seed !== '') {
    params.append('seed', String(options.seed))
  }
  
  const queryString = params.toString()
  if (queryString) {
    url += `?${queryString}`
  }
  
  return url
}

const testImageWithTimeout = (url, timeoutMs = 30000) => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    let timer = null
    
    const cleanup = () => {
      if (timer) clearTimeout(timer)
      img.onload = null
      img.onerror = null
    }
    
    timer = setTimeout(() => {
      cleanup()
      reject(new Error('图片加载超时'))
    }, timeoutMs)
    
    img.onload = () => {
      cleanup()
      resolve(true)
    }
    
    img.onerror = () => {
      cleanup()
      reject(new Error('图片加载失败'))
    }
    
    img.src = url
  })
}

const generateImages = async () => {
  if (!prompt.value.trim()) {
    showError.value = true
    errorMessage.value = '请输入提示词'
    return
  }
  
  showError.value = false
  isLoading.value = true
  generatedImages.value = []
  
  const newImages = []
  
  try {
    for (let i = 0; i < count.value; i++) {
      const imageSeed = Math.floor(Math.random() * 1000000)
      const imageUrl = generateImageUrl({ seed: imageSeed })
      
      console.log(`生成图片 ${i + 1}/${count.value}:`, imageUrl)
      
      const imageData = {
        id: Date.now() + '-' + i,
        url: imageUrl,
        prompt: prompt.value,
        timestamp: Date.now(),
        seed: imageSeed,
        options: {
          ratio: selectedRatio.value,
          style: selectedStyle.value,
          quality: selectedQuality.value
        }
      }
      
      newImages.push(imageData)
      generatedImages.value = [...newImages]
      
      try {
        await testImageWithTimeout(imageUrl, 30000)
        emit('generated', { ...imageData })
      } catch (err) {
        console.warn(`图片 ${i + 1} 验证失败，但仍会显示:`, err.message)
        emit('generated', { ...imageData })
      }
      
      if (i < count.value - 1) {
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    }
  } catch (error) {
    console.error('生成失败:', error)
    showError.value = true
    errorMessage.value = '生成失败: ' + (error.message || '未知错误')
  } finally {
    isLoading.value = false
  }
}

const regenerateSingle = async (image) => {
  isLoading.value = true
  
  try {
    const newSeed = Math.floor(Math.random() * 1000000)
    const imageUrl = generateImageUrl({
      seed: newSeed,
      prompt: image.prompt + (stylePrompts[image.options?.style] || '')
    })
    
    console.log('重新生成:', imageUrl)
    
    const newImageData = {
      id: Date.now(),
      url: imageUrl,
      prompt: image.prompt,
      timestamp: Date.now(),
      seed: newSeed,
      options: image.options
    }
    
    generatedImages.value.push(newImageData)
    emit('generated', { ...newImageData })
    
  } catch (error) {
    console.error('重新生成失败:', error)
    showError.value = true
    errorMessage.value = '重新生成失败'
  } finally {
    isLoading.value = false
  }
}

const openInNewTab = (image) => {
  window.open(image.url, '_blank')
}

const downloadImage = async (image) => {
  try {
    const response = await fetch(image.url)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `ai-generated-${Date.now()}.jpg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('下载失败:', error)
    window.open(image.url, '_blank')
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

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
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
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.image-card {
  position: relative;
  overflow: hidden;
  border-radius: 12px;
  aspect-ratio: 1 / 1;
  padding: 0;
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

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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
}
</style>
