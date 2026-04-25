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

    <div class="advanced-options" v-if="showAdvanced">
      <div class="option-item">
        <label class="form-label">随机种子 (可选)</label>
        <input
          type="number"
          v-model="seed"
          class="select-box"
          placeholder="留空使用随机值"
          :disabled="isLoading"
          min="0"
        />
      </div>
      
      <div class="option-item">
        <label class="form-label">模型</label>
        <select v-model="selectedModel" class="select-box" :disabled="isLoading">
          <option value="flux">Flux (推荐)</option>
          <option value="turbo">Turbo (快速)</option>
        </select>
      </div>

      <div class="option-item checkbox-item">
        <label class="checkbox-label">
          <input
            type="checkbox"
            v-model="enhancePrompt"
            :disabled="isLoading"
          />
          <span class="checkbox-text">智能增强提示词</span>
        </label>
      </div>
    </div>

    <div class="action-buttons">
      <button class="advanced-toggle btn-secondary" @click="showAdvanced = !showAdvanced">
        {{ showAdvanced ? '隐藏高级选项' : '显示高级选项' }}
      </button>
      <button 
        class="generate-btn btn-primary" 
        @click="generateImages"
        :disabled="isLoading || !prompt.trim()"
      >
        <span v-if="isLoading" class="loading-text">
          <span class="spinner"></span>
          生成中... ({{ currentProgress }}/{{ count }})
        </span>
        <span v-else>🎨 生成图片</span>
      </button>
    </div>

    <div class="loading-progress" v-if="isLoading">
      <div class="progress-bar">
        <div 
          class="progress-fill" 
          :style="{ width: (currentProgress / count * 100) + '%' }"
        ></div>
      </div>
      <p class="progress-text">正在生成图片，请稍候...</p>
    </div>

    <div class="results-grid" v-if="generatedImages.length > 0">
      <h3 class="results-title">生成结果</h3>
      <div class="images-grid">
        <div 
          v-for="(image, index) in generatedImages" 
          :key="index"
          class="image-card glass-card"
        >
          <img 
            :src="image.url" 
            :alt="'Generated image ' + (index + 1)"
            class="generated-image"
            loading="lazy"
          />
          <div class="image-overlay">
            <div class="image-actions">
              <button class="action-btn" @click="previewImage(image)" title="预览">
                👁️ 预览
              </button>
              <button class="action-btn" @click="downloadImage(image)" title="下载">
                💾 下载
              </button>
              <button 
                class="action-btn" 
                @click="regenerateSingle(image.prompt, image.options)"
                title="重新生成"
                :disabled="isLoading"
              >
                🔄 重生成
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const emit = defineEmits(['generated'])

const prompt = ref('')
const selectedRatio = ref('1:1')
const selectedStyle = ref('none')
const selectedQuality = ref('standard')
const count = ref(1)
const seed = ref('')
const selectedModel = ref('flux')
const enhancePrompt = ref(false)
const showAdvanced = ref(false)
const isLoading = ref(false)
const currentProgress = ref(0)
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

const ratioSizes = {
  '1:1': { standard: 1024, high: 1536, ultra: 2048, multiplier: 1 },
  '16:9': { standard: 1024, high: 1536, ultra: 2048, multiplier: 9/16 },
  '9:16': { standard: 1024, high: 1536, ultra: 2048, multiplier: 16/9 },
  '4:3': { standard: 1024, high: 1536, ultra: 2048, multiplier: 3/4 },
  '3:4': { standard: 1024, high: 1536, ultra: 2048, multiplier: 4/3 }
}

const useExample = (example) => {
  prompt.value = example
}

const calculateDimensions = () => {
  const baseSize = ratioSizes.value[selectedRatio.value][selectedQuality.value]
  const ratio = selectedRatio.value.split(':').map(Number)
  
  if (ratio[0] >= ratio[1]) {
    return {
      width: baseSize,
      height: Math.round(baseSize * ratio[1] / ratio[0])
    }
  } else {
    return {
      width: Math.round(baseSize * ratio[0] / ratio[1]),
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
  params.append('model', options.model || selectedModel.value)
  params.append('nologo', 'true')
  
  if (options.seed !== undefined && options.seed !== '') {
    params.append('seed', options.seed)
  } else if (seed.value) {
    params.append('seed', seed.value)
  }
  
  if (enhancePrompt.value || options.enhance) {
    params.append('enhance', 'true')
  }
  
  const queryString = params.toString()
  if (queryString) {
    url += `?${queryString}`
  }
  
  return url
}

const checkImageLoaded = (url) => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(true)
    img.onerror = () => reject(new Error('图片加载失败'))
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
  currentProgress.value = 0
  generatedImages.value = []
  
  const fullPrompt = buildFullPrompt()
  const dimensions = calculateDimensions()
  const newImages = []
  
  try {
    for (let i = 0; i < count.value; i++) {
      const imageSeed = seed.value || Math.floor(Math.random() * 1000000)
      const options = {
        seed: imageSeed,
        prompt: fullPrompt,
        dimensions: dimensions,
        model: selectedModel.value,
        enhance: enhancePrompt.value
      }
      
      const imageUrl = generateImageUrl(options)
      
      try {
        await checkImageLoaded(imageUrl)
        
        const imageData = {
          url: imageUrl,
          prompt: prompt.value,
          options: {
            ...options,
            style: selectedStyle.value,
            quality: selectedQuality.value,
            ratio: selectedRatio.value
          },
          timestamp: Date.now(),
          seed: imageSeed
        }
        
        newImages.push(imageData)
        generatedImages.value = [...newImages]
        currentProgress.value = i + 1
        
        emit('generated', imageData)
      } catch (error) {
        console.error(`第 ${i + 1} 张图片生成失败:`, error)
        errorMessage.value = `第 ${i + 1} 张图片生成失败，请重试`
        showError.value = true
      }
      
      if (i < count.value - 1) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
  } catch (error) {
    console.error('生成图片时出错:', error)
    errorMessage.value = '生成图片失败: ' + (error.message || '未知错误')
    showError.value = true
  } finally {
    isLoading.value = false
  }
}

const regenerateSingle = async (originalPrompt, originalOptions) => {
  const newSeed = Math.floor(Math.random() * 1000000)
  
  try {
    const imageUrl = generateImageUrl({
      seed: newSeed,
      prompt: originalPrompt + (stylePrompts[originalOptions.style] || ''),
      dimensions: originalOptions.dimensions || calculateDimensions(),
      model: originalOptions.model || selectedModel.value,
      enhance: originalOptions.enhance || enhancePrompt.value
    })
    
    await checkImageLoaded(imageUrl)
    
    const imageData = {
      url: imageUrl,
      prompt: originalPrompt,
      options: {
        ...originalOptions,
        seed: newSeed
      },
      timestamp: Date.now(),
      seed: newSeed
    }
    
    generatedImages.value.push(imageData)
    emit('generated', imageData)
  } catch (error) {
    console.error('重新生成失败:', error)
    errorMessage.value = '重新生成失败，请重试'
    showError.value = true
  }
}

const previewImage = (image) => {
  console.log('预览图片:', image)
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
    errorMessage.value = '下载失败，请重试或右键保存图片'
    showError.value = true
    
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

.advanced-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
  margin-bottom: 24px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.checkbox-item {
  justify-content: center;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #cbd5e1;
}

.checkbox-label input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
  accent-color: #6366f1;
}

.action-buttons {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.advanced-toggle {
  font-size: 14px;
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
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.image-card {
  position: relative;
  overflow: hidden;
  border-radius: 12px;
  aspect-ratio: var(--card-ratio, 1/1);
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
  background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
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
  
  .advanced-options {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .generate-btn {
    width: 100%;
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
