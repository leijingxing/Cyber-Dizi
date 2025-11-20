# 🏮 Cyber Dizi - 赛博笛韵

![License](https://img.shields.io/badge/license-MIT-green) ![Three.js](https://img.shields.io/badge/Three.js-r160-000000) ![Style](https://img.shields.io/badge/Style-Cyberpunk-00ffcc)

> **“当千年竹韵遇见赛博未来。”**

这是一个基于 **WebGL (Three.js)** 和 **Web Audio API** 构建的沉浸式 3D 网页体验。它不仅是一个酷炫的笛子模型展示，更是一个可交互的、实时的虚拟乐器。

## ✨ 核心特性 (Features)

* **💎 赛博玉石美学**: 结合了深色物理材质（PBR）与“荧光玉绿”的高能辉光（Unreal Bloom）特效。
* **🎵 实时音频合成**: 不依赖任何 MP3 文件，使用浏览器原生 `AudioContext` 实时合成笛声，拥有 ADSR 包络控制。
* **🌊 音画同步系统**: 
    * **粒子冲击波**: 每次演奏，音孔都会爆发光圈冲击波。
    * **笛膜震动**: 笛膜随时间与音乐频率发生物理形变。
    * **UI 频谱**: 底部 HUD 界面实时响应。
* **🤖 自动演奏模式**: 内置随机旋律生成器，点击按钮即可欣赏自动演示。
* **🚀 纯前端技术**: 无需后端，基于 ES Modules 构建。

## 📂 文件结构

```text
Cyber-Dizi/
├── index.html    # 页面结构与 HUD 界面
├── style.css     # 赛博朋克风格样式表
├── main.js       # 核心逻辑：3D渲染、音频合成、粒子系统
└── README.md     # 项目说明文档