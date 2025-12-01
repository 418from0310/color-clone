# AI 偷色师 (Color Transfer App)

一个基于 Web 的图像色彩迁移应用，使用 **Reinhard Color Transfer 算法**将参考图片的色调风格迁移到目标图片上。

## ✨ 特性

- 🎨 **纯前端实现** - 无需后端 API，所有处理在浏览器中完成
- 🔬 **Reinhard 算法** - 基于 Lab 色彩空间的科学色彩迁移
- 🎚️ **丝滑调节体验** - 使用 CSS opacity 实现 60fps 的实时强度调整
- ⚡ **极致性能优化** - 算法仅计算一次，滑块拖动利用 GPU 加速
- 📱 **移动端友好** - 自动缩放到 1080px，确保流畅运行
- 💾 **一键下载** - 轻松保存当前强度的处理结果
- 🎯 **现代 UI** - 使用 Tailwind CSS 和 Lucide Icons 打造美观界面

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

### 3. 打开浏览器

访问 [http://localhost:3000](http://localhost:3000) 开始使用！

## 📖 使用方法

1. **上传目标图片** - 点击左侧上传区域，选择你想要修改色调的图片
2. **上传参考图片** - 点击右侧上传区域，选择提供色调风格的图片
3. **自动处理** - 应用会自动执行色彩迁移
4. **调整强度** - 使用滑块调整色彩迁移的强度 (0% = 原图，100% = 完全迁移)
5. **下载结果** - 点击"下载图片"按钮保存处理后的图片

## 🔧 技术栈

- **Next.js 14** - 使用 App Router
- **React 18** - 前端框架
- **TypeScript** - 类型安全
- **Tailwind CSS** - 样式框架
- **Lucide React** - 图标库
- **Canvas API** - 图像处理

## 🧮 算法原理

### Reinhard Color Transfer 算法流程：

1. **RGB → Lab 转换** - 将图片从 RGB 色彩空间转换到 Lab 色彩空间
2. **统计计算** - 计算参考图和目标图在 Lab 空间的均值和标准差
3. **线性变换** - 对目标图进行线性变换，匹配参考图的统计特征
4. **Lab → RGB 转换** - 将处理后的图片转换回 RGB 色彩空间

### 核心公式：

```
L' = (L - μ_target) × (σ_ref / σ_target) + μ_ref
```

其中：
- `L'` 为变换后的 Lab 值
- `μ` 为均值
- `σ` 为标准差
- 对 a、b 通道执行相同操作

## 📁 项目结构

```
color-clone/
├── app/
│   ├── layout.tsx          # 应用布局
│   ├── page.tsx            # 主页面
│   └── globals.css         # 全局样式
├── lib/
│   └── colorTransfer.ts    # Reinhard 算法实现
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

## 🎯 核心功能实现

### 色彩空间转换

在 `lib/colorTransfer.ts` 中实现了完整的 RGB ↔ Lab 转换：

- `rgbToLab()` - RGB 转 Lab
- `labToRgb()` - Lab 转 RGB

### 图像处理

- `reinhardColorTransfer()` - 执行 Reinhard 算法
- `resizeImage()` - 缩放图片以优化性能

### 性能优化策略

应用采用了智能的渲染策略来实现丝滑的滑块体验：

1. **一次性计算** - 算法仅在上传图片时执行一次，生成 100% 强度的处理结果
2. **CSS 层叠** - 使用两层重叠的 `<img>` 元素：
   - 底层显示原始图片
   - 顶层显示处理后的图片
3. **GPU 加速** - 滑块直接控制顶层的 CSS `opacity` 属性，利用浏览器 GPU 加速
4. **60fps 体验** - 避免了每次拖动滑块时重新计算像素，实现流畅的实时预览

## 🌟 未来计划

- [ ] 添加更多色彩迁移算法 (如 Monge-Kantorovitch)
- [ ] 支持批量处理
- [ ] 添加预设色调风格库
- [ ] 支持局部色彩迁移
- [ ] PWA 支持，支持离线使用

## 📄 许可证

MIT License

## 👨‍💻 作者

使用 Next.js 14 和 Reinhard 算法构建 ❤️
