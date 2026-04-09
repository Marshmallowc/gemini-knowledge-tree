# Gemini Knowledge Tree

Chrome 扩展，用于从 Gemini 对话中提取知识树结构。

## 功能

- 在 Gemini 回复区块注入「🌲 提取为知识树」按钮
- 点击提取当前对话的所有用户提问和 AI 回复
- 数据发送到 Background Service Worker 进行处理
- 支持多个对话同时存在（自动识别当前对话容器）

## 安装

```bash
npm install
npm run build
```

然后在 Chrome 中：
1. 打开 `chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择 `build/chrome-mv3-prod/` 目录

## 开发

```bash
npm run dev    # 开发模式（热重载）
npm run build  # 生产构建
```

## 技术架构

```
Content Script (content.ts)
  ├── 注入按钮到 .response-footer
  ├── 监听 MutationObserver 动态加载
  └── chrome.runtime.sendMessage 发送数据

Background Worker (background/index.ts)
  ├── 接收 EXTRACT_KNOWLEDGE_TREE 消息
  ├── 组装结构化 JSON
  └── saveToFirestore() 预留（Firestore 待接入）
```

## 目标域名

- `https://*.google.com/*`
- `https://gemini.google.com/*`
- `https://adilia.dpdns.org/*`

## 下一步

- [ ] Firebase Firestore 数据持久化
- [ ] 知识树可视化（思维导图）
- [ ] 提取历史记录
