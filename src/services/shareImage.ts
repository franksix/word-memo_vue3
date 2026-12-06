// 完成页分享图片：对照原项目 practice_page.dart 里的 _buildHiddenShareCard + _shareResult。
// 原项目用 Flutter 的 RepaintBoundary 把一张 360x480 的卡片按 3 倍分辨率导成 PNG，
// 这里改用 Canvas 2D 直接画同样内容（不依赖截图库，Electron 里更稳），再交给主进程存文件。
import { themeStyles, type ThemeStyle } from '../stores/theme'

export interface ShareCardData {
  count: number
  message: string
  style: ThemeStyle
  isDark: boolean
}

// 把长文案按像素宽度折行，避免溢出卡片（最多 maxLines 行，超出的塞进最后一行）
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const chars = Array.from(text)
  const lines: string[] = []
  let current = ''
  for (let i = 0; i < chars.length; i++) {
    const test = current + chars[i]
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = chars[i]
      // 已是最后一行：把剩下所有字符都并进来
      if (lines.length === maxLines - 1) {
        current += chars.slice(i + 1).join('')
        break
      }
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

// 生成分享卡片，返回 PNG 的 dataURL
export function renderShareCard(data: ShareCardData): string {
  const W = 360
  const H = 480
  const SCALE = 3 // 3 倍分辨率 → 1080x1440，和原项目一致
  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')!
  ctx.scale(SCALE, SCALE)

  const primary = themeStyles.find((s) => s.value === data.style)?.color ?? '#4a7a73'
  const bg = data.isDark ? '#1E1E1E' : '#FFFFFF'
  const textColor = data.isDark ? '#FFFFFF' : '#212121'

  // 背景：原项目用纯色，保证文字清晰
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const fontFamily = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'

  // 顶部圆形勾图标（对应 check_circle_outlined）
  const cx = W / 2
  const cy = 168
  ctx.beginPath()
  ctx.arc(cx, cy, 44, 0, Math.PI * 2)
  ctx.fillStyle = primary + '1A' // 10% 透明度
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(cx - 18, cy)
  ctx.lineTo(cx - 5, cy + 13)
  ctx.lineTo(cx + 20, cy - 13)
  ctx.strokeStyle = primary
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()

  // 中间大数字 + 「个单词」，基线对齐
  const numText = String(data.count)
  ctx.font = `bold 64px ${fontFamily}`
  const numWidth = ctx.measureText(numText).width
  ctx.font = `18px ${fontFamily}`
  const unitText = '个单词'
  const unitWidth = ctx.measureText(unitText).width
  const groupWidth = numWidth + 8 + unitWidth
  const startX = cx - groupWidth / 2
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = primary
  ctx.font = `bold 64px ${fontFamily}`
  ctx.textAlign = 'left'
  ctx.fillText(numText, startX, 300)
  ctx.fillStyle = textColor + '99' // 60% 透明度
  ctx.font = `18px ${fontFamily}`
  ctx.fillText(unitText, startX + numWidth + 8, 300)

  // 治愈文案（斜体、居中、最多 3 行）
  ctx.font = `italic 16px ${fontFamily}`
  ctx.fillStyle = textColor + 'CC' // 80% 透明度
  ctx.textAlign = 'center'
  const lines = wrapText(ctx, data.message, 296, 3)
  lines.forEach((line, i) => ctx.fillText(line, cx, 344 + i * 24))

  // 底部落款：日期 · 记单词
  const now = new Date()
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`
  ctx.font = `12px ${fontFamily}`
  ctx.fillStyle = textColor + '66' // 40% 透明度
  ctx.fillText(`${dateStr}  ·  记单词`, cx, H - 24)

  return canvas.toDataURL('image/png')
}

// 生成文件名，例如「记单词 12个单词 2026.12.07.png」
export function shareFileName(count: number): string {
  const now = new Date()
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`
  return `记单词 ${count}个单词 ${dateStr}.png`
}
