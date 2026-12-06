// 答案校验：原样照搬原项目 answer_checker.dart 的规则。
// 重点：中文释义可以有多个答案（用 ; ； , ， / 分隔），有括号补充说明也算对，标点空格都忽略。

// 去空格（半角 + 全角）
function stripSpaces(s: string): string {
  return s.replace(/[ \u3000]/g, '')
}

// 归一化：去空格 + 去常见中英文标点
function normalize(s: string): string {
  return stripSpaces(s).replace(/[。．.!！?？、]/g, '').trim()
}

// 把一段释义切成多个候选答案，每段同时产出「完整版」和「去掉括号版」
function splitMeanings(s: string): string[] {
  const parts = s.split(/[;；,，/]/)
  const result: string[] = []
  for (const p of parts) {
    const full = normalize(p)
    if (full) result.push(full)

    // 括号里的补充说明可以忽略，比如 "苹果(水果)" 也算 "苹果" 对
    if (p.includes('(') || p.includes('（')) {
      const stripped = p.replace(/[\(（][^\)）]*[\)）]/g, '')
      const noParen = normalize(stripped)
      if (noParen && noParen !== full) result.push(noParen)
    }
  }
  return result
}

// 校验中文释义：用户输入的任一段命中任一候选答案就算对
export function checkMeaning(input: string, answer: string): boolean {
  const candidates = splitMeanings(answer)
  const inputs = splitMeanings(input)
  if (!inputs.length || !candidates.length) return false
  return inputs.some((i) => candidates.includes(i))
}

// 校验英文单词：忽略大小写和首尾空格，完全相等才算对
export function checkWord(input: string, answer: string): boolean {
  const a = input.trim().toLowerCase()
  const b = answer.trim().toLowerCase()
  return a !== '' && a === b
}

// 是否可以提交（按钮是否点亮）
export function canSubmitMeaning(input: string): boolean {
  return stripSpaces(input).length > 0
}
export function canSubmitWord(input: string): boolean {
  return input.length > 0
}
