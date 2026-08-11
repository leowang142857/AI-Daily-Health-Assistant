# ZenHealth · AI Health Assistant

姿态监测、训练教练与饮食热量估算一体的健康助手。

## Features

- **姿态监测**：MediaPipe Pose 全身关键点实时追踪，EMA 平滑 + 颈/肩/脊/髋角度评分
- **训练教练**：根据目标生成三日计划，并支持动作照片点评
- **饮食管理**：拍照估算热量，本地营养库 + Open Food Facts / 联网检索扩充数据库

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local)
3. Run the app:
   `npm run dev`
