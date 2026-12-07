@echo off
chcp 65001 >nul
title 记单词 - 一键装环境 + 启动（Windows）
color 0A
setlocal

REM ==================== 可调设置 ====================
REM Electron 45 要求 Node >= 22.12，所以这里必须是 22.x，不能用 20.x
set "WANT_NODE=22.23.5"
set "REG_MAIN=https://registry.npmmirror.com"
set "REG_BAK1=https://mirrors.huaweicloud.com/repository/npm/"
set "REG_BAK2=https://mirrors.cloud.tencent.com/npm/"
set "NODE_MIRROR=https://npmmirror.com/mirrors/node/"
set "NPM_MIRROR=https://npmmirror.com/mirrors/npm/"
set "ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/"
set "ELECTRON_BUILDER_BINARIES_MIRROR=https://registry.npmmirror.com/-/binary/electron-builder-binaries/"
set "NVM_URL1=https://ghfast.top/https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_URL2=https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_URL3=https://ghproxy.net/https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_EXE=%TEMP%\word-memo-nvm-setup.exe"

REM 关键：切到脚本所在目录，避免从别处双击时装错地方
cd /d "%~dp0"

REM 某些环境会把 Electron 当成普通 Node 跑，导致窗口打不开，这里清掉
set "ELECTRON_RUN_AS_NODE="

echo.
echo  ============================================
echo     记单词 - Windows 一键装环境 + 启动
echo  ============================================
echo.
echo  本脚本会自动完成：
echo    1. 检查/安装 Node.js 22 LTS（Electron 45 要求 >= 22.12）
echo    2. 检查/安装 npm
echo    3. 检查/安装 pnpm
echo    4. 安装项目依赖
echo    5. 校验并补下载 Electron 主程序（关键！）
echo    6. 启动软件
echo.
echo  全程走国内镜像。哪一步失败都会停下来让你选。
echo.

REM ---- 检查管理员权限 ----
net session >nul 2>&1
if errorlevel 1 (
  echo  [提醒] 建议右键本文件 -^> 以管理员身份运行，
  echo         否则 nvm / pnpm 全局安装可能失败。
  echo.
  pause
  exit /b 1
)

echo  --------------------------------------------
echo  [1/6] 检查 Node.js ...
call :CHECK_NODE
if "%NODE_OK%"=="1" (
  echo         当前 Node %NODE_VER% 已满足要求（^>= 22.12），跳过安装。
  goto AFTER_NODE
)
echo         当前 Node 版本 %NODE_VER% 不满足要求，需要 Node %WANT_NODE% ...
where nvm >nul 2>&1
if errorlevel 1 (
  echo         没装 nvm，开始自动下载安装 ...
  call :INSTALL_NVM
  if "%NVM_RESTART%"=="1" (
    echo.
    echo         nvm 装好了，但要重新打开窗口才能用。
    echo         请重新双击这个脚本，继续后面的步骤。
    pause
    exit /b 0
  )
  if "%NVM_DONE%"=="1" goto HAVE_NVM
  echo.
  echo         自动装 nvm 失败。手动安装方法：
  echo         打开 https://github.com/coreybutler/nvm-windows/releases
  echo         下载 nvm-setup.exe 双击装好，再重新双击本脚本。
  call :ASK
  if "%GO%"=="S" exit /b 1
  echo         已跳过 nvm。
  goto AFTER_NODE
)
:HAVE_NVM
echo         正在通过 nvm 安装 Node %WANT_NODE% ...
call nvm node_mirror %NODE_MIRROR% >nul 2>&1
call nvm npm_mirror %NPM_MIRROR% >nul 2>&1
call nvm install %WANT_NODE%
call nvm use %WANT_NODE%
call :CHECK_NODE
if "%NODE_OK%"=="1" (
  echo         Node 装好了：%NODE_VER%
  goto AFTER_NODE
)
echo         Node 安装失败。
call :ASK
if "%GO%"=="S" exit /b 1
:AFTER_NODE

echo  --------------------------------------------
echo  [2/6] 检查 npm ...
where npm >nul 2>&1
if not errorlevel 1 (
  echo         已有 npm，跳过。
  goto AFTER_NPM
)
echo         npm 没找到，一般是 Node 没装好导致的。
call :ASK
if "%GO%"=="S" exit /b 1
:AFTER_NPM

REM 不管 nrm 在不在，都用 npm 直接设一次国内源
call npm config set registry %REG_MAIN% >nul 2>&1

echo  --------------------------------------------
echo  [3/6] 检查 pnpm ...
where pnpm >nul 2>&1
if not errorlevel 1 (
  echo         已有 pnpm，跳过。
  goto AFTER_PNPM
)
echo         没装 pnpm，正在安装（自动用国内源）...
call npm install -g pnpm --registry=%REG_MAIN% >nul 2>&1
if not errorlevel 1 goto PNPM_CHECK
call npm install -g pnpm --registry=%REG_BAK1% >nul 2>&1
if not errorlevel 1 goto PNPM_CHECK
call npm install -g pnpm --registry=%REG_BAK2% >nul 2>&1
:PNPM_CHECK
where pnpm >nul 2>&1
if not errorlevel 1 (
  echo         pnpm 装好了。
  goto AFTER_PNPM
)
echo         pnpm 没装上。
call :ASK
if "%GO%"=="S" exit /b 1
:AFTER_PNPM

echo  --------------------------------------------
echo  [4/6] 安装项目依赖（第一次会慢，请耐心等）...
call pnpm install
if not errorlevel 1 goto DEPS_OK
echo         第一次没成功，换备用源再试一次 ...
call pnpm install --registry=%REG_BAK1%
if not errorlevel 1 goto DEPS_OK
echo         项目依赖没装好。
call :ASK
if "%GO%"=="S" exit /b 1
:DEPS_OK
echo         项目依赖装好了。

echo  --------------------------------------------
echo  [5/6] 校验 Electron 主程序 ...
REM 这一步是重点：pnpm install 有时只装了 electron 的 JS 壳，
REM 真正的 electron.exe（约 250MB）没下载，运行时就会报 "Electron uninstall"
if exist "node_modules\electron\dist\electron.exe" goto ELECTRON_OK
echo         没找到 Electron 主程序，正在单独补下载（走国内镜像）...
set "npm_config_electron_mirror=%ELECTRON_MIRROR%"
if exist "node_modules\electron\install.js" (
  node "node_modules\electron\install.js"
)
if exist "node_modules\electron\dist\electron.exe" goto ELECTRON_OK
echo.
echo         Electron 主程序下载失败。可以手动补装：
echo         在本文件夹打开 cmd，依次输入：
echo           set ELECTRON_MIRROR=%ELECTRON_MIRROR%
echo           node node_modules\electron\install.js
call :ASK
if "%GO%"=="S" exit /b 1
:ELECTRON_OK
echo         Electron 主程序已就绪。

echo  --------------------------------------------
echo  [6/6] 准备启动 ...
echo.
echo  ============================================
echo     环境全部搞定！
echo.
echo     以后开发只需要：在本文件夹打开 cmd / PowerShell，
echo     输入 pnpm dev 即可（PowerShell 里如果提示脚本被禁止，
echo     改用 pnpm.cmd dev）。
echo.
echo     想打包成 exe：pnpm build:win
echo     安装包会在 release 文件夹里。
echo  ============================================
echo.
set "GO="
set /p "GO=现在就启动软件吗？Y=启动 / 其他=稍后自己启动："
if /i "%GO%"=="Y" call pnpm dev
pause
exit /b 0


REM ==================== 子过程 ====================

:CHECK_NODE
set "NODE_OK=0"
set "NODE_VER=未安装"
set "NODE_MAJOR="
set "NODE_MINOR="
for /f "tokens=1,2 delims=v." %%a in ('node -v 2^>nul') do (
  set "NODE_MAJOR=%%a"
  set "NODE_MINOR=%%b"
)
if not defined NODE_MAJOR exit /b 0
set "NODE_VER=v%NODE_MAJOR%.%NODE_MINOR%"
if %NODE_MAJOR% GTR 22 (
  set "NODE_OK=1"
  exit /b 0
)
if %NODE_MAJOR% EQU 22 (
  if not defined NODE_MINOR exit /b 0
  if %NODE_MINOR% GEQ 12 set "NODE_OK=1"
)
exit /b 0

:ASK
echo.
echo    [!] 这一项没成功。你想怎么办？
echo        S = 停下来（推荐，先检查网络再重来）
echo        K = 跳过这一项，继续往下
set "GO="
set /p "GO=请输入 S 或 K，然后回车："
if /i "%GO%"=="S" (
  echo  已选择：停下来。
  exit /b 0
)
if /i "%GO%"=="K" (
  echo  已选择：跳过，继续。
  exit /b 0
)
echo  没看懂你的输入，请重新输入 S 或 K。
goto ASK

:INSTALL_NVM
set "NVM_DONE=0"
set "NVM_RESTART=0"
echo         正在下载 nvm（走国内加速，可能要等一会）...
del /f /q "%NVM_EXE%" >nul 2>&1
curl -L --connect-timeout 15 --max-time 180 -o "%NVM_EXE%" "%NVM_URL1%" >nul 2>&1
call :NVM_SIZE_OK
if "%NVM_OK%"=="1" goto NVM_GOT
echo         第一个地址不行，换备用地址 ...
del /f /q "%NVM_EXE%" >nul 2>&1
curl -L --connect-timeout 15 --max-time 180 -o "%NVM_EXE%" "%NVM_URL2%" >nul 2>&1
call :NVM_SIZE_OK
if "%NVM_OK%"=="1" goto NVM_GOT
echo         备用地址也不行，再换一个 ...
del /f /q "%NVM_EXE%" >nul 2>&1
curl -L --connect-timeout 15 --max-time 180 -o "%NVM_EXE%" "%NVM_URL3%" >nul 2>&1
call :NVM_SIZE_OK
if "%NVM_OK%"=="1" goto NVM_GOT
echo         三个地址都下载失败了。
exit /b 0
:NVM_GOT
echo         下载好了，正在安装（如果弹窗，请一路下一步）...
"%NVM_EXE%" /VERYSILENT /NORESTART
set "PATH=%APPDATA%\nvm;%ProgramFiles%\nvm-windows\nvm;%ProgramFiles%\nodejs;%PATH%"
where nvm >nul 2>&1
if errorlevel 1 (
  set "NVM_RESTART=1"
  exit /b 0
)
set "NVM_DONE=1"
exit /b 0

:NVM_SIZE_OK
set "NVM_OK=0"
if not exist "%NVM_EXE%" exit /b 0
for %%F in ("%NVM_EXE%") do if %%~zF GTR 100000 set "NVM_OK=1"
exit /b 0
