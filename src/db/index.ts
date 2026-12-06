// 数据库：用 Dexie（浏览器里自带的 IndexedDB）代替原项目的 SQLite。
// 两张表：wordBooks（词书）、words（单词）。
import Dexie, { type EntityTable } from 'dexie'
import type {
  WordBook,
  Word,
  WordBookWithCount,
  WordBookSource,
  ImportWord,
} from '../types'

const db = new Dexie('word_memo') as Dexie & {
  wordBooks: EntityTable<WordBook, 'id'>
  words: EntityTable<Word, 'id'>
}

// 建表。[] 里的第一项是主键，其余是"索引"（加快按某列查找的速度）。
// '[wordBookId+orderIndex]' 是联合索引，对应原项目的 idx_words_book_order。
db.version(1).stores({
  wordBooks: 'id, createdAt',
  words: 'id, wordBookId, [wordBookId+orderIndex]',
})

// 生成唯一 ID，用时间戳保证不重复
function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`
}

// ===== 查：所有词书 + 每本的单词数（对应 getWordBooksWithCount）=====
// SQL 里用 JOIN + COUNT，这里没有 SQL，就分两步：先取全部词书，再数每本有多少词。
export async function getWordBooksWithCount(): Promise<WordBookWithCount[]> {
  const books = await db.wordBooks.orderBy('createdAt').toArray()
  const allWords = await db.words.toArray()

  const countMap = new Map<string, number>()
  for (const w of allWords) {
    countMap.set(w.wordBookId, (countMap.get(w.wordBookId) ?? 0) + 1)
  }

  return books.map((book) => ({
    ...book,
    wordCount: countMap.get(book.id) ?? 0,
  }))
}

// ===== 查：某本词书里的所有单词，按 orderIndex 排序（对应 getWordsByBook）=====
export async function getWordsByBook(wordBookId: string): Promise<Word[]> {
  return db.words.where('wordBookId').equals(wordBookId).sortBy('orderIndex')
}

// ===== 增：导入一整本词书（对应 insertImportedBook）=====
// 词书和它的所有单词要一起成功或一起失败，所以放进一个事务里。
export async function insertImportedBook(
  name: string,
  source: WordBookSource,
  words: ImportWord[],
): Promise<string> {
  if (words.length === 0) throw new Error('词书不能为空')

  const now = Date.now()
  const bookId = makeId('book')
  const book: WordBook = { id: bookId, name, source, createdAt: now }

  const wordRows: Word[] = words.map((w, i) => ({
    id: `${bookId}_${String(i).padStart(4, '0')}`,
    wordBookId: bookId,
    word: w.word,
    meaning: w.meaning,
    orderIndex: i,
  }))

  await db.transaction('rw', db.wordBooks, db.words, async () => {
    await db.wordBooks.add(book)
    await db.words.bulkAdd(wordRows)
  })

  return bookId
}

// ===== 增：云端同步时替换整本词书（对应 replaceCloudBook）=====
// 传了旧 ID 就先删掉旧的，再插新的。
export async function replaceCloudBook(
  oldBookId: string | null,
  name: string,
  words: ImportWord[],
): Promise<string> {
  if (words.length === 0) throw new Error('词书不能为空')

  if (oldBookId) {
    await deleteWordBook(oldBookId)
  }

  return insertImportedBook(name, 'cloud', words)
}

// ===== 改：修改一个单词（对应 updateWord）=====
export async function updateWord(
  wordId: string,
  word: string,
  meaning: string,
): Promise<void> {
  await db.words.update(wordId, { word, meaning })
}

// ===== 增：往某本词书里加一个单词（对应 addWordToBook）=====
// 先找出当前最大的 orderIndex，新词排在最后。
export async function addWordToBook(
  wordBookId: string,
  word: string,
  meaning: string,
): Promise<Word> {
  const words = await db.words.where('wordBookId').equals(wordBookId).toArray()
  const maxOrder = words.length ? Math.max(...words.map((w) => w.orderIndex)) : -1

  const newWord: Word = {
    id: makeId('w'),
    wordBookId,
    word,
    meaning,
    orderIndex: maxOrder + 1,
  }
  await db.words.add(newWord)
  return newWord
}

// ===== 删：删除一个单词（对应 deleteWord）=====
export async function deleteWord(wordId: string): Promise<void> {
  await db.words.delete(wordId)
}

// ===== 删：删除整本词书（对应 deleteWordBook）=====
// 原项目靠数据库的"级联删除"自动删掉里面的单词；这里没有，就手动先删词再删书。
export async function deleteWordBook(bookId: string): Promise<void> {
  await db.transaction('rw', db.wordBooks, db.words, async () => {
    await db.words.where('wordBookId').equals(bookId).delete()
    await db.wordBooks.delete(bookId)
  })
}

// ===== 改：重命名词书（对应 updateWordBookName）=====
export async function updateWordBookName(
  bookId: string,
  name: string,
): Promise<void> {
  await db.wordBooks.update(bookId, { name })
}
