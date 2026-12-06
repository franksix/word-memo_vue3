// 帮助中心 5 篇文档的内容。
// 原 Flutter 项目里这 5 篇正文都是"内容待补充"（只有目录和标题），
// 这里按我们已经做好的功能，填上真实、简短的说明，未做的如实标注。

export interface HelpArticle {
  slug: string
  title: string
  // 段落：普通文字 / 小标题 / 步骤列表 / 提示框
  blocks: HelpBlock[]
}

export type HelpBlock =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'steps'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'code'; text: string }

export const helpArticles: HelpArticle[] = [
  {
    slug: 'concept',
    title: '产品理念',
    blocks: [
      { type: 'p', text: '记单词应该是一件安静的事。没有排行榜，没有连续打卡的压力，也不用和网络较劲。' },
      { type: 'p', text: '你的词书和进度都保存在这台电脑里，离线也能用。想记的时候翻开，不想记的时候放下，它都在这里。' },
      { type: 'p', text: '慢一点没关系。每天和几个单词打个照面，日子久了自然就记住了。' },
      { type: 'note', text: '「慢慢来，比较快。」' },
    ],
  },
  {
    slug: 'create',
    title: '手动创建词书',
    blocks: [
      { type: 'p', text: '从零做一本自己的词书，适合词量不多、想精确控制每条内容的情况。' },
      { type: 'h', text: '怎么做' },
      {
        type: 'steps',
        items: [
          '在首页点右上角的 +，选「创建」。',
          '填上词书名称，比如「雅思核心词」。',
          '在下面逐条填单词和释义，点「添加词条」可以继续加。',
          '填完点右下角的保存按钮，回到首页就能看到这本词书。',
        ],
      },
      { type: 'note', text: '名称必填，而且至少要有一条填完整的单词和释义，才能保存。' },
    ],
  },
  {
    slug: 'cloud',
    title: '连接云端词库',
    blocks: [
      { type: 'p', text: '云端词库让你用一个网址绑定一份词表，词表更新后，在软件里点一下同步就能拿到最新版，不用重新导入。' },
      { type: 'h', text: '词表格式' },
      { type: 'p', text: '一份 JSON 格式的词表，长这样：' },
      { type: 'code', text: '[\n  { "word": "apple", "meaning": "苹果" },\n  { "word": "banana", "meaning": "香蕉" }\n]' },
      { type: 'note', text: '这个功能正在完善中，界面入口已经留好（首页 + → 云端），完整同步能力会在后续版本接入。' },
    ],
  },
  {
    slug: 'local',
    title: '从本地导入',
    blocks: [
      { type: 'p', text: '如果你已经有一份词表文件，可以直接导进来，不用一条条手敲。' },
      { type: 'h', text: '支持的格式' },
      { type: 'p', text: 'JSON 文件，内容和云端词表一样，是一个包含 word 和 meaning 的数组。词书管理页顶部可以把现有的词书导出成这个文件，再导入到别的电脑。' },
      { type: 'note', text: '这个功能正在完善中，导入入口会在后续版本接入。' },
    ],
  },
  {
    slug: 'practice',
    title: '单词练习',
    blocks: [
      { type: 'p', text: '练习是这款软件的核心。点首页的任意一本词书，先选一种模式就能开始。' },
      { type: 'h', text: '两种模式' },
      {
        type: 'steps',
        items: [
          '看单词写意译：屏幕给单词，你输入它的意思。',
          '看意译写单词：屏幕给意思，你输入对应的单词。',
        ],
      },
      { type: 'h', text: '答题小细节' },
      {
        type: 'steps',
        items: [
          '顶部的波浪进度条会跟着答题进度往前走。',
          '答错了卡片会抖一下，然后继续下一题。',
          '连错 3 次会问你要不要「答错后显示答案」；再错 2 次，就能直接查看答案。',
        ],
      },
      { type: 'h', text: '答案怎么算对' },
      { type: 'p', text: '一个词有多个意思时，用分号或逗号隔开，输入其中任意一个都算对。括号里的小补充（比如「苹果(水果)」）会被忽略，只写「苹果」也对。英文不分大小写。' },
    ],
  },
]

export function getArticle(slug: string): HelpArticle | undefined {
  return helpArticles.find((a) => a.slug === slug)
}
