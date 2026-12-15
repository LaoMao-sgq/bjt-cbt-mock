# BJT ビジネス日本語能力テスト | CBT 全真模擬試験システム (v3.0)

专为备考 **BJT 商务日语能力考试** 打造的全真 CBT 模拟考试与商务听力强化平台，托管于 GitHub Pages（含全部多角色日语原声 MP3 语音包）并支持本地 JSON 题库自由扩充。

👉 **在线访问：** https://laomao-sgq.github.io/bjt-cbt-mock/

## 核心特性 (v3.0)

1. **280 题外置 JSON 题库（完全解耦，非写死）**
   - `public/question-banks/set1-official-mock.json`：第 1 套 80 题官方规格标准卷
   - `public/question-banks/set2-official-mock.json`：第 2 套 80 题强化卷（参考官方样题与经典教材高频陷阱）
   - `public/question-banks/set3-official-mock.json`：第 3 套 80 题实战卷（新增「一对话连考两题（連問）」与电话/日期/盈亏平衡点数值专练）
   - `public/question-banks/extra-j1-challenge.json`：40 题 J1 / J1+ 高频难点专项库
   - `public/question-banks/keigo-flashcards.json`：64 张听觉敬语与高频商务词闪卡
   - 支持**全库随机 80 题 IRT 抽卷**与页面内一键**导入 / 导出 JSON 题库**。

2. **171 段 24kHz 纯净多角色日语神经网络 MP3**
   - 经逐帧 MPEG-2 Layer 3 24kHz 帧对齐与 LAME 头帧剥离处理，杜绝停顿杂音、跳频与卡顿，贴近真实 BJT 商务语速。

3. **99% 还原 Pearson VUE 真实机考体验**
   - 考前试音 + 播完 15 秒紧迫作答节奏可选（警示 / 自动切题魔鬼模式 / 关闭）
   - 第 1 部纯盲听（隐去选项文字 + 仅播 1 遍 + 不可返回 + 右侧草稿白板 + 发言听解情境卡 + 连问题组）
   - 第 2 部听读解（10–14 秒资料先读倒计时 + 商务图表/邮件/平面图/席次图/甘特图）
   - 第 3 部读解（30 分钟共享 + 自由跳题 + 見直しフラグ + **Pearson VUE 复查总览页 Review Screen**）

4. **深度提分工具**
   - **听觉敬语 & 商务高频词闪卡：** 支持盲听翻卡记忆与极速 4 选 1 听辨连击测验
   - **逐句点读精听（Shadowing）：** 考后复盘与专项练习中点击任意一句对话即可单独播放、调速（0.85x–1.15x）或单句循环跟读
   - **即时 IRT 0–800 诊断报告：** 标注日本高度人才签证 400 分（+10 分）与 480 分（+15 分）达标状态

## 常用命令

```bash
npm run dev                     # 启动本地开发预览 (127.0.0.1:5173)
npm run build                   # 类型检查与生产构建
npm run build:portable          # 打包单文件离线便携版 (portable/BJT-CBT-Mobile-Offline.html)
npx tsx scripts/generate-audio.ts --force   # 重新合成纯净 24kHz MP3
node scripts/verify-mp3.mjs     # 逐帧校验全部 MP3 文件完整性
```
