# BJT ビジネス日本語能力テスト | CBT 全真模擬試験システム

专为备考 **BJT 商务日语能力考试** 打造的本地全真 CBT 模拟测试系统，支持 **外置本地 JSON 题库**、**多角色日语神经网络 MP3** 与 **单文件手机离线便携版**。

## 核心架构与特性

1. **外置本地 JSON 题库（完全解耦，不写死在代码中）**
   - 题库目录：`public/question-banks/`
     - `manifest.json`：题库包索引文件
     - `set1-official-mock.json`：第 1 套 80 题官方规格完整卷（25 聴解 + 25 聴読解 + 30 読解）
     - `set2-official-mock.json`：第 2 套 80 题官方规格强化卷（25 聴解 + 25 聴読解 + 30 読解）
     - `extra-j1-challenge.json`：40 题 J1/J1+ 高频难点专项库
   - **总计 200 道真题级商务题**（含 120 道听力/听读解题 + 80 道读解题），支持**全库随机 80 题 IRT 抽卷**，并可在页面内随时 **导入 / 导出本地 JSON 题库文件**。

2. **两种运行形态**
   - **电脑本机高精度版（`npm run dev` → 仅限本机 `http://127.0.0.1:5173`）：**
     - 动态加载 `public/question-banks/*.json`
     - 播放全部 121 段预合成多角色日语神经网络 MP3（`public/audio/*.mp3`）
   - **单文件手机/电脑离线便携版（`portable/BJT-CBT-Mobile-Offline.html`，仅约 980 KB）：**
     - 无需服务器、无需安装、不开放任何端口给外界，直接把这一个 `.html` 文件发给朋友即可离线运行！
     - 内置全部 200 题库与完整 CBT 交互、图表、草稿板、IRT 算分与错题本，并自动调用手机/电脑系统自带的日语多角色语音引擎（Web Speech API `ja-JP`）朗读听力题。

## 常用命令

```bash
# 本地启动（仅本机 127.0.0.1 访问，安全无外部入口）
npm run dev

# 新增 JSON 题库后增量生成多角色日语 MP3 音频
npx tsx scripts/generate-audio.ts

# 重新打包单文件手机便携版（输出至 portable/BJT-CBT-Mobile-Offline.html）
npm run build:portable
```
