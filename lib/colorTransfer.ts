/**
 * Reinhard Color Transfer Algorithm
 * 将参考图的色彩统计特征迁移到目标图
 */

// RGB 到 Lab 颜色空间转换
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  // 1. RGB -> XYZ
  let R = r / 255;
  let G = g / 255;
  let B = b / 255;

  // Gamma 校正
  R = R > 0.04045 ? Math.pow((R + 0.055) / 1.055, 2.4) : R / 12.92;
  G = G > 0.04045 ? Math.pow((G + 0.055) / 1.055, 2.4) : G / 12.92;
  B = B > 0.04045 ? Math.pow((B + 0.055) / 1.055, 2.4) : B / 12.92;

  R *= 100;
  G *= 100;
  B *= 100;

  // XYZ 使用 D65 光源
  const X = R * 0.4124564 + G * 0.3575761 + B * 0.1804375;
  const Y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750;
  const Z = R * 0.0193339 + G * 0.1191920 + B * 0.9503041;

  // 2. XYZ -> Lab
  const refX = 95.047;
  const refY = 100.000;
  const refZ = 108.883;

  let x = X / refX;
  let y = Y / refY;
  let z = Z / refZ;

  x = x > 0.008856 ? Math.pow(x, 1 / 3) : (7.787 * x) + (16 / 116);
  y = y > 0.008856 ? Math.pow(y, 1 / 3) : (7.787 * y) + (16 / 116);
  z = z > 0.008856 ? Math.pow(z, 1 / 3) : (7.787 * z) + (16 / 116);

  const L = (116 * y) - 16;
  const a = 500 * (x - y);
  const b_ = 200 * (y - z);

  return [L, a, b_];
}

// Lab 到 RGB 颜色空间转换
export function labToRgb(L: number, a: number, b: number): [number, number, number] {
  // 1. Lab -> XYZ
  let y = (L + 16) / 116;
  let x = a / 500 + y;
  let z = y - b / 200;

  const x3 = Math.pow(x, 3);
  const y3 = Math.pow(y, 3);
  const z3 = Math.pow(z, 3);

  x = x3 > 0.008856 ? x3 : (x - 16 / 116) / 7.787;
  y = y3 > 0.008856 ? y3 : (y - 16 / 116) / 7.787;
  z = z3 > 0.008856 ? z3 : (z - 16 / 116) / 7.787;

  const refX = 95.047;
  const refY = 100.000;
  const refZ = 108.883;

  x *= refX;
  y *= refY;
  z *= refZ;

  // 2. XYZ -> RGB
  x /= 100;
  y /= 100;
  z /= 100;

  let R = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  let G = x * -0.9692660 + y * 1.8760108 + z * 0.0415560;
  let B = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

  // Gamma 校正
  R = R > 0.0031308 ? 1.055 * Math.pow(R, 1 / 2.4) - 0.055 : 12.92 * R;
  G = G > 0.0031308 ? 1.055 * Math.pow(G, 1 / 2.4) - 0.055 : 12.92 * G;
  B = B > 0.0031308 ? 1.055 * Math.pow(B, 1 / 2.4) - 0.055 : 12.92 * B;

  // 限制到 [0, 255]
  const r = Math.max(0, Math.min(255, Math.round(R * 255)));
  const g = Math.max(0, Math.min(255, Math.round(G * 255)));
  const b_ = Math.max(0, Math.min(255, Math.round(B * 255)));

  return [r, g, b_];
}

// 计算均值
function mean(data: number[]): number {
  return data.reduce((sum, val) => sum + val, 0) / data.length;
}

// 计算标准差
function stdDev(data: number[], meanVal: number): number {
  const variance = data.reduce((sum, val) => sum + Math.pow(val - meanVal, 2), 0) / data.length;
  return Math.sqrt(variance);
}

/**
 * Reinhard Color Transfer 主函数
 * @param targetImageData 目标图像数据
 * @param referenceImageData 参考图像数据
 * @returns 处理后的图像数据
 */
export function reinhardColorTransfer(
  targetImageData: ImageData,
  referenceImageData: ImageData
): ImageData {
  const targetPixels = targetImageData.data;
  const refPixels = referenceImageData.data;
  const resultData = new ImageData(targetImageData.width, targetImageData.height);
  const resultPixels = resultData.data;

  // 1. 转换到 Lab 空间
  const targetLab: [number, number, number][] = [];
  const refLab: [number, number, number][] = [];

  // 转换目标图
  for (let i = 0; i < targetPixels.length; i += 4) {
    const [L, a, b] = rgbToLab(targetPixels[i], targetPixels[i + 1], targetPixels[i + 2]);
    targetLab.push([L, a, b]);
  }

  // 转换参考图
  for (let i = 0; i < refPixels.length; i += 4) {
    const [L, a, b] = rgbToLab(refPixels[i], refPixels[i + 1], refPixels[i + 2]);
    refLab.push([L, a, b]);
  }

  // 2. 计算参考图的均值和标准差
  const refL = refLab.map(lab => lab[0]);
  const refA = refLab.map(lab => lab[1]);
  const refB = refLab.map(lab => lab[2]);

  const refMeanL = mean(refL);
  const refMeanA = mean(refA);
  const refMeanB = mean(refB);

  const refStdL = stdDev(refL, refMeanL);
  const refStdA = stdDev(refA, refMeanA);
  const refStdB = stdDev(refB, refMeanB);

  // 3. 计算目标图的均值和标准差
  const targetL = targetLab.map(lab => lab[0]);
  const targetA = targetLab.map(lab => lab[1]);
  const targetB = targetLab.map(lab => lab[2]);

  const targetMeanL = mean(targetL);
  const targetMeanA = mean(targetA);
  const targetMeanB = mean(targetB);

  const targetStdL = stdDev(targetL, targetMeanL);
  const targetStdA = stdDev(targetA, targetMeanA);
  const targetStdB = stdDev(targetB, targetMeanB);

  // 4. 对目标图进行线性变换
  for (let i = 0; i < targetLab.length; i++) {
    let [L, a, b] = targetLab[i];

    // 减去目标均值
    L -= targetMeanL;
    a -= targetMeanA;
    b -= targetMeanB;

    // 缩放到参考标准差
    if (targetStdL > 0) L = (refStdL / targetStdL) * L;
    if (targetStdA > 0) a = (refStdA / targetStdA) * a;
    if (targetStdB > 0) b = (refStdB / targetStdB) * b;

    // 加上参考均值
    L += refMeanL;
    a += refMeanA;
    b += refMeanB;

    // 5. 转换回 RGB
    const [r, g, b_] = labToRgb(L, a, b);

    const pixelIndex = i * 4;
    resultPixels[pixelIndex] = r;
    resultPixels[pixelIndex + 1] = g;
    resultPixels[pixelIndex + 2] = b_;
    resultPixels[pixelIndex + 3] = targetPixels[pixelIndex + 3]; // 保留 alpha 通道
  }

  return resultData;
}

/**
 * 缩放图片到最大宽度 (保持比例)
 */
export function resizeImage(canvas: HTMLCanvasElement, maxWidth: number = 1080): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;

  if (width <= maxWidth) {
    return canvas;
  }

  const ratio = maxWidth / width;
  const newWidth = maxWidth;
  const newHeight = Math.round(height * ratio);

  const resizedCanvas = document.createElement('canvas');
  resizedCanvas.width = newWidth;
  resizedCanvas.height = newHeight;

  const resizedCtx = resizedCanvas.getContext('2d');
  if (resizedCtx) {
    resizedCtx.drawImage(canvas, 0, 0, newWidth, newHeight);
  }

  return resizedCanvas;
}

/**
 * 混合原图和处理后的图 (用于滑块调整强度)
 */
export function blendImages(
  originalData: ImageData,
  processedData: ImageData,
  intensity: number
): ImageData {
  const result = new ImageData(originalData.width, originalData.height);
  const alpha = intensity / 100;

  for (let i = 0; i < originalData.data.length; i += 4) {
    result.data[i] = Math.round(originalData.data[i] * (1 - alpha) + processedData.data[i] * alpha);
    result.data[i + 1] = Math.round(originalData.data[i + 1] * (1 - alpha) + processedData.data[i + 1] * alpha);
    result.data[i + 2] = Math.round(originalData.data[i + 2] * (1 - alpha) + processedData.data[i + 2] * alpha);
    result.data[i + 3] = originalData.data[i + 3];
  }

  return result;
}
