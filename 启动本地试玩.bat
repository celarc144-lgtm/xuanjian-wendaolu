@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动《玄鉴仙族 · 问道录》本地服务...
echo 启动后浏览器将自动打开 http://localhost:5173
start "" http://localhost:5173
npm run dev
pause
