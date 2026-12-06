// 这个文件只做一件事：把"词书"和"单词"的数据结构说清楚。
// 相当于原 Flutter 项目里的 word.dart / word_book.dart 那几个模型文件。

// 词书是从哪来的。和原项目保持一致，一共 6 种。
export type WordBookSource =
  | 'builtin' // 自带的
  | 'csv' // 从 CSV 文件导入
  | 'json' // 从 JSON 文件导入
  | 'txt' // 从文本导入
  | 'manual' // 手动创建
  | 'cloud' // 云端链接绑定

// 一本词书
export interface WordBook {
  id: string
  name: string
  source: WordBookSource
  createdAt: number // 创建时间，存的是"从 1970 年到现在的毫秒数"
}

// 一个单词
export interface Word {
  id: string
  wordBookId: string // 属于哪本词书（靠这个字段把单词和词书关联起来）
  word: string
  meaning: string
  orderIndex: number // 在词书里的顺序，从 0 开始
}

// 首页列表要用：词书 + 这本书里有多少个单词
export interface WordBookWithCount extends WordBook {
  wordCount: number
}

// 导入文件时，一个词条只需要单词和释义
export interface ImportWord {
  word: string
  meaning: string
}
