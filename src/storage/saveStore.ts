import type { GameState } from '../engine/types'

function errorName(error: unknown) {
  return error && typeof error === 'object' && 'name' in error ? String(error.name) : ''
}
export function saveErrorMessage(error: unknown, reading = false) {
  switch (errorName(error)) {
    case 'QuotaExceededError':
      return '裝置儲存空間不足，請清出空間後再存檔。'
    case 'SecurityError':
    case 'NotAllowedError':
      return '瀏覽器未允許儲存資料，請檢查網站權限。'
    case 'InvalidStateError':
    case 'AbortError':
      return '存檔連線中斷，請稍後再試。'
    case 'VersionError':
      return '存檔版本不相容，請更新遊戲後再試。'
    default:
      return reading ? '讀取存檔失敗，請重新載入。' : '寫入存檔失敗，請稍後再試。'
  }
}
export class SaveStore {
  private db?: IDBDatabase
  private opening?: Promise<IDBDatabase>
  constructor(private readonly name = 'piggy-and-gili') {}
  private invalidate(db: IDBDatabase) {
    if (this.db === db) this.db = undefined
    db.close()
  }
  close() {
    if (this.db) this.invalidate(this.db)
  }
  private open() {
    if (this.db) return Promise.resolve(this.db)
    if (!this.opening) {
      this.opening = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(this.name, 1)
        request.onupgradeneeded = () => request.result.createObjectStore('saves')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          this.db = db
          db.onclose = db.onversionchange = () => this.invalidate(db)
          resolve(db)
        }
      }).finally(() => {
        this.opening = undefined
      })
    }
    return this.opening
  }
  private async run<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      let db: IDBDatabase | undefined
      try {
        db = await this.open()
        const connection = db
        return await new Promise<T>((resolve, reject) => {
          const tx = connection.transaction('saves', mode)
          const request = operation(tx.objectStore('saves'))
          // 等整筆交易提交後才能清除待存標記。
          tx.oncomplete = () => resolve(request.result)
          tx.onabort = () => reject(tx.error ?? new DOMException('存檔連線中斷', 'InvalidStateError'))
        })
      } catch (error) {
        const disconnected =
          errorName(error) === 'InvalidStateError' ||
          errorName(error) === 'AbortError' ||
          (db && db !== this.db)
        if (!disconnected) throw error
        if (db) this.invalidate(db)
        if (attempt) throw error
      }
    }
  }
  async save(state: GameState) {
    await this.run('readwrite', (store) => store.put(state, 'world'))
  }
  async load(): Promise<GameState | undefined> {
    const data = await this.run<GameState | undefined>('readonly', (store) => store.get('world'))
    if (
      data !== undefined &&
      (!data ||
        data.version !== 1 ||
        !data.players?.Piggy ||
        !data.players.GiLi ||
        !data.pity ||
        !Number.isSafeInteger(data.coins) ||
        !Array.isArray(data.pieces) ||
        !Array.isArray(data.orders) ||
        !Array.isArray(data.pets) ||
        !Array.isArray(data.processedTxIds) ||
        !Array.isArray(data.unlockedMenus))
    )
      throw new DOMException('無法辨識存檔格式', 'VersionError')
    return data
  }
}

export class AutoSaveController {
  private dirty = false
  private paused = false
  private timer?: ReturnType<typeof setTimeout>
  private writing?: Promise<boolean>
  private reports = new Map<string, number>()
  constructor(
    private readonly write: () => Promise<void>,
    private readonly report: (message: string) => void,
    private readonly delay = 3000,
  ) {}
  private cancel() {
    if (this.timer !== undefined) clearTimeout(this.timer)
    this.timer = undefined
  }
  private schedule() {
    if (this.paused || !this.dirty || this.timer !== undefined || this.writing) return
    this.timer = setTimeout(() => {
      void this.flush()
    }, this.delay)
  }
  markDirty() {
    this.dirty = true
    this.schedule()
  }
  setPaused(paused: boolean) {
    this.paused = paused
    if (paused) this.cancel()
    else this.schedule()
  }
  flush(): Promise<boolean> {
    this.cancel()
    if (this.paused) return Promise.resolve(false)
    if (this.writing) return this.writing.then((ok) => (ok ? this.flush() : false))
    if (!this.dirty) return Promise.resolve(true)
    this.dirty = false
    this.writing = Promise.resolve()
      .then(async () => {
        if (this.paused) {
          this.dirty = true
          return false
        }
        await this.write()
        return true
      })
      .catch((error: unknown) => {
        this.dirty = true
        const message = saveErrorMessage(error)
        const now = Date.now()
        if (now - (this.reports.get(message) ?? -Infinity) >= 15000) {
          this.reports.set(message, now)
          this.report(message)
        }
        return false
      })
      .finally(() => {
        this.writing = undefined
        this.schedule()
      })
    return this.writing
  }
}
