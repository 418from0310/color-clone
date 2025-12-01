'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { Upload, Image as ImageIcon, Download, Sparkles } from 'lucide-react'
import { reinhardColorTransfer, resizeImage } from '@/lib/colorTransfer'

export default function Home() {
  const [targetImage, setTargetImage] = useState<string | null>(null)
  const [referenceImage, setReferenceImage] = useState<string | null>(null)
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null)
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null)
  const [intensity, setIntensity] = useState<number>(100)
  const [isProcessing, setIsProcessing] = useState<boolean>(false)

  const targetCanvasRef = useRef<HTMLCanvasElement>(null)
  const referenceCanvasRef = useRef<HTMLCanvasElement>(null)
  const originalCanvasRef = useRef<HTMLCanvasElement>(null)
  const processedCanvasRef = useRef<HTMLCanvasElement>(null)

  // 加载图片到 Canvas
  const loadImageToCanvas = (
    imageSrc: string,
    canvas: HTMLCanvasElement
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('无法获取 Canvas 上下文'))
          return
        }

        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        resolve()
      }
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = imageSrc
    })
  }

  // 处理图片上传
  const handleImageUpload = useCallback(
    (
      event: React.ChangeEvent<HTMLInputElement>,
      setImage: (image: string) => void
    ) => {
      const file = event.target.files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          const result = e.target?.result as string
          setImage(result)
        }
        reader.readAsDataURL(file)
      }
    },
    []
  )

  // 执行色彩迁移
  const processColorTransfer = useCallback(async () => {
    if (!targetImage || !referenceImage || !targetCanvasRef.current || !referenceCanvasRef.current || !originalCanvasRef.current || !processedCanvasRef.current) {
      return
    }

    setIsProcessing(true)

    try {
      // 加载图片到 Canvas
      await loadImageToCanvas(targetImage, targetCanvasRef.current)
      await loadImageToCanvas(referenceImage, referenceCanvasRef.current)

      // 缩放图片以提升性能
      const resizedTargetCanvas = resizeImage(targetCanvasRef.current, 1080)
      const resizedRefCanvas = resizeImage(referenceCanvasRef.current, 1080)

      const targetCtx = resizedTargetCanvas.getContext('2d')
      const refCtx = resizedRefCanvas.getContext('2d')

      if (!targetCtx || !refCtx) {
        throw new Error('无法获取 Canvas 上下文')
      }

      const targetImageData = targetCtx.getImageData(
        0,
        0,
        resizedTargetCanvas.width,
        resizedTargetCanvas.height
      )
      const refImageData = refCtx.getImageData(
        0,
        0,
        resizedRefCanvas.width,
        resizedRefCanvas.height
      )

      // 执行 Reinhard 算法 (一次性计算 100% 强度)
      const processedData = reinhardColorTransfer(targetImageData, refImageData)

      // 保存原始图片到 Canvas (用于底层显示)
      const originalCanvas = originalCanvasRef.current
      originalCanvas.width = targetImageData.width
      originalCanvas.height = targetImageData.height
      const originalCtx = originalCanvas.getContext('2d')
      if (originalCtx) {
        originalCtx.putImageData(targetImageData, 0, 0)
        setOriginalImageUrl(originalCanvas.toDataURL())
      }

      // 保存处理后的图片到 Canvas (用于顶层显示)
      const processedCanvas = processedCanvasRef.current
      processedCanvas.width = processedData.width
      processedCanvas.height = processedData.height
      const processedCtx = processedCanvas.getContext('2d')
      if (processedCtx) {
        processedCtx.putImageData(processedData, 0, 0)
        setProcessedImageUrl(processedCanvas.toDataURL())
      }
    } catch (error) {
      console.error('处理失败:', error)
      alert('图片处理失败，请重试')
    } finally {
      setIsProcessing(false)
    }
  }, [targetImage, referenceImage])

  // 当两张图片都上传后自动处理
  useEffect(() => {
    if (targetImage && referenceImage) {
      processColorTransfer()
    }
  }, [targetImage, referenceImage, processColorTransfer])

  // 下载结果图片 (下载当前强度的混合结果)
  const handleDownload = () => {
    if (!originalImageUrl || !processedImageUrl) return

    // 创建临时 Canvas 来生成当前强度的最终图片
    const downloadCanvas = document.createElement('canvas')
    const originalImg = new Image()
    const processedImg = new Image()

    originalImg.src = originalImageUrl
    processedImg.src = processedImageUrl

    originalImg.onload = () => {
      processedImg.onload = () => {
        downloadCanvas.width = originalImg.width
        downloadCanvas.height = originalImg.height
        const ctx = downloadCanvas.getContext('2d')
        
        if (ctx) {
          // 绘制原图
          ctx.drawImage(originalImg, 0, 0)
          
          // 绘制处理后的图片，带透明度
          ctx.globalAlpha = intensity / 100
          ctx.drawImage(processedImg, 0, 0)
          
          // 下载
          const link = document.createElement('a')
          link.href = downloadCanvas.toDataURL('image/png')
          link.download = `color-transfer-${intensity}.png`
          link.click()
        }
      }
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4 flex items-center justify-center gap-3">
            <Sparkles className="text-purple-600" size={40} />
            AI 偷色师
          </h1>
          <p className="text-gray-600 text-lg">
            使用 Reinhard 算法，轻松迁移图片色彩风格
          </p>
        </div>

        {/* Upload Section */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {/* Target Image Upload */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <ImageIcon size={24} className="text-blue-600" />
              目标图片 (Target)
            </h2>
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, setTargetImage)}
              />
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 hover:border-blue-500 transition-colors">
                {targetImage ? (
                  <img
                    src={targetImage}
                    alt="Target"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                ) : (
                  <div className="text-center">
                    <Upload className="mx-auto text-gray-400 mb-4" size={48} />
                    <p className="text-gray-600">点击上传目标图片</p>
                    <p className="text-sm text-gray-400 mt-2">
                      支持 JPG, PNG, WebP
                    </p>
                  </div>
                )}
              </div>
            </label>
          </div>

          {/* Reference Image Upload */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <ImageIcon size={24} className="text-purple-600" />
              参考图片 (Reference)
            </h2>
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, setReferenceImage)}
              />
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 hover:border-purple-500 transition-colors">
                {referenceImage ? (
                  <img
                    src={referenceImage}
                    alt="Reference"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                ) : (
                  <div className="text-center">
                    <Upload className="mx-auto text-gray-400 mb-4" size={48} />
                    <p className="text-gray-600">点击上传参考图片</p>
                    <p className="text-sm text-gray-400 mt-2">
                      支持 JPG, PNG, WebP
                    </p>
                  </div>
                )}
              </div>
            </label>
          </div>
        </div>

        {/* Result Section */}
        {isProcessing && (
          <div className="text-center mb-8">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">正在处理中...</p>
          </div>
        )}

        {originalImageUrl && processedImageUrl && !isProcessing && (
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-800 flex items-center gap-2">
                <Sparkles size={28} className="text-purple-600" />
                处理结果
              </h2>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
              >
                <Download size={20} />
                下载图片
              </button>
            </div>

            {/* 双层重叠图片容器 - 使用 CSS opacity 实现性能优化 */}
            <div className="mb-6 relative inline-block max-w-full mx-auto">
              {/* 底层：原始图片 */}
              <img
                src={originalImageUrl}
                alt="Original"
                className="block max-w-full rounded-xl shadow-lg"
              />
              {/* 顶层：处理后的图片，通过 opacity 控制混合 */}
              <img
                src={processedImageUrl}
                alt="Processed"
                className="absolute top-0 left-0 w-full h-full rounded-xl shadow-lg transition-opacity duration-75"
                style={{ opacity: intensity / 100 }}
              />
            </div>

            {/* Intensity Slider */}
            <div className="mt-8">
              <label className="block text-gray-700 font-medium mb-3">
                强度调整 (Intensity): {intensity}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-sm text-gray-500 mt-2">
                <span>原图</span>
                <span>完全迁移</span>
              </div>
            </div>
          </div>
        )}

        {/* Hidden Canvases */}
        <canvas ref={targetCanvasRef} className="hidden" />
        <canvas ref={referenceCanvasRef} className="hidden" />
        <canvas ref={originalCanvasRef} className="hidden" />
        <canvas ref={processedCanvasRef} className="hidden" />
      </div>
    </main>
  )
}
