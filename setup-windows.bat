@echo off
chcp 65001 >nul
title 记单词 - 环境准备（半自动）
color 0A
setlocal

REM ====== 下面这些是可以改的设置 ======
set "WANT_NODE=20.20.2"
set "REG_MAIN=https://registry.npmmirror.com"
set "REG_BAK1=https://mirrors.huaweicloud.com/repository/npm/"
set "REG_BAK2=https://mirrors.cloud.tencent.com/npm/"
set "NODE_MIRROR=https://npmmirror.com/mirrors/node/"
set "NPM_MIRROR=https://npmmirror.com/mirrors/npm/"
set "NVM_URL1=https://ghfast.top/https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_URL2=https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_URL3=https://ghproxy.net/https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe"
set "NVM_EXE=%TEMP%\word-memo-nvm-setup.exe"

echo.
echo  ============================================
echo     记单词 - Windows 环境准备（半自动）
echo  ============================================
echo.
echo  这个脚本会自动检查、自动安装下面这些东西：
echo.
echo    1. nvm       ---- 用来安装不同版本的 Node
echo    2. nrm       ---- 用来切换国内/国外下载源
echo    3. Node.js   ---- 运行软件必须的环境（优先 20.20.2）
echo    4. npm       ---- 装软件包的工具（装 Node 会自带）
echo    5. pnpm      ---- 装项目依赖的工具（比 npm 快）
echo    6. 项目依赖  ---- 最后自动装好
echo.
echo  如果哪一项装不上，脚本会停下来问你：
echo     停下来  还是  跳过继续。
echo.

REM ---- 检查管理员权限 ----
net session >nul 2>&1
if errorlevel 1 (
  echo  [提醒] 请先关掉这个窗口，然后右键本文件，
  echo         选"以管理员身份运行"，再重新打开。
  echo         不这样的话 nvm 可能装不上。
  echo.
  pause
  exit /b 1
)

echo  --------------------------------------------
echo  [1/6] 检查 nvm ...
where nvm >nul 2>&1
if not errorlevel 1 (
  echo         已有 nvm，跳过。
  goto AFTER_NVM
)
echo         没装 nvm，开始自动下载安装 ...
call :INSTALL_NVM
if "%NVM_RESTART%"=="1" (
  echo.
  echo         nvm 装好了，但要重新打开窗口才能用。
  echo         请重新双击这个脚本，继续后面的步骤。
  pause
  exit /b 0
)
if "%NVM_DONE%"=="1" goto AFTER_NVM
echo.
echo         自动装 nvm 失败。手动安装方法：
echo         打开 https://github.com/coreybutler/nvm-windows/releases
echo         下载 nvm-setup.exe 双击装好，再重新双击本脚本。
call :ASK
if "%GO%"=="S" exit /b 1
echo         已跳过 nvm。
:AFTER_NVM

echo  --------------------------------------------
echo  [2/6] 检查 nrm ...
where nrm >nul 2>&1
if not errorlevel 1 (
  echo         已有 nrm，跳过。
  goto AFTER_NRM
)
echo         没装 nrm，正在安装（自动用国内源）...
call npm install -g nrm --registry=%REG_MAIN% >nul 2>&1
if not errorlevel 1 goto NRM_CHECK
call npm install -g nrm --registry=%REG_BAK1% >nul 2>&1
if not errorlevel 1 goto NRM_CHECK
call npm install -g nrm --registry=%REG_BAK2% >nul 2>&1
:NRM_CHECK
where nrm >nul 2>&1
if not errorlevel 1 (
  echo         nrm 装好了。
  goto NRM_CONF
)
echo         nrm 没装上。
call :ASK
if "%GO%"=="S" exit /b 1
echo         已跳过 nrm。
goto AFTER_NRM
:NRM_CONF
call nrm add word-memo %REG_MAIN% >nul 2>&1
call nrm use word-memo >nul 2>&1
echo         已把下载源切到国内（npmmirror）。
:AFTER_NRM

REM 不管 nrm 在不在，都用 npm 直接设一次主源，保证能国内下载
call npm config set registry %REG_MAIN% >nul 2>&1

echo  --------------------------------------------
echo  [3/6] 检查 Node.js ...
where node >nul 2>&1
if errorlevel 1 goto NO_NODE
for /f %%v in ('node -v') do set "CUR_NODE=%%v"
echo         当前版本：%CUR_NODE%
if /i "%CUR_NODE%"=="v%WANT_NODE%" (
  echo         正好是推荐的 %WANT_NODE%。
  goto AFTER_NODE
)
where nvm >nul 2>&1
if errorlevel 1 (
  echo         建议用 %WANT_NODE%，但你没装 nvm，就先用现在的版本。
  goto AFTER_NODE
)
echo         正在切换到推荐的 %WANT_NODE% ...
call nvm install %WANT_NODE%
call nvm use %WANT_NODE%
for /f %%v in ('node -v') do set "CUR_NODE=%%v"
echo         现在是：%CUR_NODE%
goto AFTER_NODE
:NO_NODE
echo         没装 Node.js，开始安装 ...
where nvm >nul 2>&1
if errorlevel 1 (
  echo         没有 nvm，装不了 Node。
  call :ASK
  if "%GO%"=="S" exit /b 1
  goto AFTER_NODE
)
call nvm node_mirror %NODE_MIRROR% >nul 2>&1
call nvm npm_mirror %NPM_MIRROR% >nul 2>&1
echo         优先装 %WANT_NODE% ...
call nvm install %WANT_NODE%
call nvm use %WANT_NODE%
where node >nul 2>&1
if not errorlevel 1 (
  echo         Node.js 装好了（%WANT_NODE%）。
  goto AFTER_NODE
)
echo         %WANT_NODE% 没装上，换一个稳定版试试 ...
call nvm install lts
call nvm use lts
where node >nul 2>&1
if not errorlevel 1 (
  echo         Node.js 装好了（稳定版）。
  goto AFTER_NODE
)
echo         Node.js 实在装不上。
call :ASK
if "%GO%"=="S" exit /b 1
:AFTER_NODE

echo  --------------------------------------------
echo  [4/6] 检查 npm ...
where npm >nul 2>&1
if not errorlevel 1 (
  echo         已有 npm（跟着 Node 一起的）。
  goto AFTER_NPM
)
echo         npm 没找到，一般是 Node 没装好导致的。
call :ASK
if "%GO%"=="S" exit /b 1
:AFTER_NPM

echo  --------------------------------------------
echo  [5/6] 检查 pnpm ...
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
echo  [6/6] 安装项目依赖（第一次会慢，请耐心等）...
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

echo.
echo  ============================================
echo     全部搞定！接下来这样打开软件：
echo.
echo     1. 在这个文件夹地址栏输入 cmd，回车
echo     2. 输入：pnpm dev
echo.
echo     想打包成 exe，输入：pnpm build:win
echo     安装包会在 release 文件夹里。
echo  ============================================
echo.
pause
exit /b 0


REM ==================== 下面是几个小工具（主流程走到上面就结束了） ====================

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
set "PATH=%ProgramFiles%\nvm-windows\nvm;%ProgramFiles%\nodejs;%PATH%"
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
