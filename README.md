# 记单词（Windows 接手指南）

一个用 Vue 3 做的「记单词」桌面软件，可以打包成 Windows 的 exe 安装包。

这份文档是给**第一次接手这个项目的 Windows 用户**看的，照着做就行，不用懂技术名词。

---

## 一、先准备 Git

去 https://git-scm.com/download/win 或者 https://mirrors.tuna.tsinghua.edu.cn/github-release/git-for-windows/git/ 下载 Windows 版，双击安装、一路点「下一步」即可。它是用来下载代码的。

> nvm、nrm、Node、npm、pnpm 这些**都不用你手动装**，脚本会帮你检查并自动装好。
> 另外运行脚本时，记得右键 →「以管理员身份运行」，不然 nvm 可能装不上。

---

## 二、下载代码

在你想放项目的文件夹里，按住 `Shift` + 鼠标右键 → 点「在此处打开 PowerShell 窗口」，粘贴这行回车：

```
git clone https://github.com/franksix/word-memo_vue3.git
```

它会下载一个叫 `word-memo_vue3` 的文件夹。然后进去：

```
cd word-memo_vue3
```

---

## 三、双击脚本配环境

在 `word-memo_vue3` 文件夹里找到 **`setup-windows.bat`**，**右键 → 以管理员身份运行**。

脚本会先列出一张环境清单，然后一项一项自动检查、自动安装：

| 顺序 | 检查什么 | 它负责干嘛 |
|---|---|---|
| 1 | nvm | 管理 Node 版本的小工具 |
| 2 | nrm | 切换国内/国外下载源的小工具 |
| 3 | Node.js | 运行软件必须的环境（**必须是 22.12 及以上**，脚本装 22.23.5） |
| 4 | npm | 装软件包的工具（装 Node 会自带） |
| 5 | pnpm | 装项目依赖的工具，比 npm 快 |
| 6 | Electron 主程序 + 项目依赖 | 最后自动装好，并校验 Electron 有没有真的下下来 |

几点说明（都很重要）：

- **全程走国内下载源**（默认用 npmmirror，连不上会自动换华为、腾讯的源）。
- **装不上的时候脚本会停下来问你**，二选一：
  - 输 `S` = 停下来（推荐，先检查网络再重来）
  - 输 `K` = 跳过这一项、继续往下
- **Node 版本必须 ≥ 22.12**：项目用的 Electron 45 明确要求这个版本，装 20.x 会在启动时报 `Electron uninstall`。脚本会自动检测，版本不够就用 nvm 装 22.23.5。
- **脚本最后一步会专门校验 Electron 主程序**（`node_modules/electron/dist/electron.exe`）。因为 pnpm 安装时经常只装了 JS 壳、真正的 exe（约 250MB）没下下来；发现缺失会自动走国内镜像补下载。
- 如果 nvm 装不上，脚本会给你一个手动下载的网址；按提示装好后，再重新双击脚本即可。
- nvm 第一次装完，脚本会请你**重新双击一次**（Windows 要重开窗口才认新装的东西），这是正常的。
- 全部装完后脚本会问你要不要**直接启动软件**，输 `Y` 回车即可。

看到「全部搞定」就成了。

---

## 四、启动软件

在 `word-memo_vue3` 文件夹的地址栏输入 `cmd` 后回车，会打开命令行。输入：

```
pnpm dev
```

等几秒，软件窗口就弹出来了。

---

## 五、打包成 exe

同样在这个命令行里输入：

```
pnpm build:win
```

等它跑完（第一次要下载组件，几分钟正常），到 `release` 文件夹里找：

**`记单词 Setup 0.0.0.exe`** —— 这就是能装到 Windows 电脑上的安装包。

---

## 常见问题

**Q：双击 bat 后一闪而过 / 提示要管理员身份？**
右键 `setup-windows.bat` →「以管理员身份运行」。nvm 必须这样才装得上。

**Q：脚本中途停下来，让我输 S 或 K，输什么？**
网络问题就输 `S`，先停下、检查网络后重新双击；不着急就输 `K` 跳过，最后再去解决。建议先解决网络再重来，成功率更高。

**Q：提示「nvm 装好了，请重新双击脚本」？**
正常的，不是报错。重新双击一次脚本，继续后面的步骤就行。

**Q：`pnpm dev` 提示找不到命令？**
说明环境没配成功。右键 → 以管理员身份重新跑一次 `setup-windows.bat`。

**Q：在 PowerShell 里输入 `pnpm dev` 提示"禁止运行脚本"？**
这是 PowerShell 的默认执行策略拦了 `pnpm.ps1`。两个办法任选其一：
- 改用 `pnpm.cmd dev`（最省事，推荐）；
- 或者执行一次 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` 后，就能直接用 `pnpm dev`。

**Q：启动时报 `Electron uninstall`？**
Electron 主程序（exe）没下载下来。右键 → 以管理员身份重新跑一次 `setup-windows.bat`，第 5 步会自动补下载。手动补装也可以：在项目目录打开 cmd，依次执行
`set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 和 `node node_modules/electron/install.js`。

**Q：安装 exe 时 Windows 提示「未知发布者」？**
正常的（没买签名证书），点「仍要运行」即可。

**Q：改了代码想看效果？**
改完保存，软件窗口会自动刷新。

---

## 项目是怎么组织的（想改代码再看）

- `src/views/` —— 各个页面（首页、练习、管理等）
- `src/components/` —— 弹窗、进度条等小组件
- `src/db/` —— 词书和单词的数据存在哪
- `src/theme/` —— 4 套配色
- `electron/` —— 桌面软件的系统功能（通知、文件、开机自启动）
