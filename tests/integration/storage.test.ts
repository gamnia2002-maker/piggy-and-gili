import 'fake-indexeddb/auto'
import { forceCloseDatabase } from 'fake-indexeddb'
import { afterEach, expect, it, vi } from 'vitest'
import { createInitialState } from '../../src/engine/world'
import { AutoSaveController, SaveStore, saveErrorMessage } from '../../src/storage/saveStore'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})
const state = createInitialState()
it.each(['close', 'versionchange'] as const)('收到 %s 後重新連線且資料仍在', async (event) => {
  const open = vi.spyOn(indexedDB, 'open')
  const db = new SaveStore(event)
  expect(await db.load()).toBeUndefined()
  await db.save(state)
  const connection = open.mock.results[0].value.result as IDBDatabase
  if (event === 'close') {
    const closed = new Promise<void>((resolve) => connection.addEventListener('close', () => resolve()))
    forceCloseDatabase(open.mock.results[0].value.result)
    await closed
  } else
    connection.dispatchEvent(new IDBVersionChangeEvent('versionchange', { oldVersion: 1, newVersion: 2 }))
  expect(await db.load()).toEqual(state)
  expect(open).toHaveBeenCalledTimes(2)
  db.close()
})
it.each(['讀取', '寫入'])('%s 遇到失效連線時只重開一次', async (mode) => {
  const open = vi.spyOn(indexedDB, 'open')
  const db = new SaveStore(mode)
  await db.save(state)
  const connection = open.mock.results[0].value.result as IDBDatabase
  connection.close()
  if (mode === '寫入') await db.save({ ...state, coins: 333 })
  expect((await db.load())?.coins).toBe(mode === '寫入' ? 333 : 500)
  expect(open).toHaveBeenCalledTimes(2)
  db.close()
})
it.each([
  ['InvalidStateError', 2],
  ['QuotaExceededError', 1],
] as const)('持續失敗時限制重試次數 %s', async (name, times) => {
  const db = new SaveStore(name)
  await db.load()
  const tx = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
    throw new DOMException('測試錯誤', name)
  })
  await expect(db.save(state)).rejects.toMatchObject({ name })
  expect(tx).toHaveBeenCalledTimes(times)
  db.close()
})
it('未變更與暫停不建立計時器，解除暫停後只寫一次', async () => {
  vi.useFakeTimers()
  const write = vi.fn(async () => {})
  const save = new AutoSaveController(write, vi.fn())
  expect(vi.getTimerCount()).toBe(0)
  await save.flush()
  save.markDirty()
  save.setPaused(true)
  save.markDirty()
  await save.flush()
  expect(vi.getTimerCount()).toBe(0)
  expect(write).not.toHaveBeenCalled()
  save.setPaused(false)
  save.markDirty()
  await vi.advanceTimersByTimeAsync(30000)
  expect(write).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
})
it('寫入中收到的新變更不可被舊交易清除', async () => {
  vi.useFakeTimers()
  let finish!: () => void
  const write = vi
    .fn(async () => {})
    .mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
  const save = new AutoSaveController(write, vi.fn())
  save.markDirty()
  const first = save.flush()
  await Promise.resolve()
  save.markDirty()
  const second = save.flush()
  finish()
  await Promise.all([first, second])
  expect(write).toHaveBeenCalledTimes(2)
  expect(vi.getTimerCount()).toBe(0)
})
it('相同錯誤十五秒內只通知一次，失敗後保留待存狀態', async () => {
  vi.useFakeTimers()
  const report = vi.fn()
  const write = vi.fn(async () => {}).mockRejectedValue(new DOMException('測試錯誤', 'QuotaExceededError'))
  const save = new AutoSaveController(write, report)
  save.markDirty()
  expect(await save.flush()).toBe(false)
  await vi.advanceTimersByTimeAsync(14999)
  expect(report).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('空間不足'))
  await vi.advanceTimersByTimeAsync(1)
  expect(report).toHaveBeenCalledTimes(2)
  write.mockRejectedValueOnce(new DOMException('權限', 'SecurityError'))
  await save.flush()
  expect(report).toHaveBeenCalledTimes(3)
  write.mockResolvedValue(undefined)
  expect(await save.flush()).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
  expect(saveErrorMessage(new Error(), true)).toContain('讀取')
})
it('排入寫入後立即暫停仍保留待存資料', async () => {
  vi.useFakeTimers()
  const write = vi.fn(async () => {})
  const save = new AutoSaveController(write, vi.fn())
  save.markDirty()
  const pending = save.flush()
  save.setPaused(true)
  expect(await pending).toBe(false)
  expect(write).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
  save.setPaused(false)
  await save.flush()
  expect(write).toHaveBeenCalledTimes(1)
})
