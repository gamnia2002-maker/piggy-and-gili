import { fail, success, type GameState, type Transaction } from './types'
export const historyLimit = 512
export function transact(state: GameState, { idempotencyKey, amount }: Transaction) {
  if (
    !idempotencyKey.trim() ||
    !Number.isSafeInteger(amount) ||
    amount === 0 ||
    !Number.isSafeInteger(state.coins + amount)
  )
    return fail(state, '交易資料有誤')
  if (state.processedTxIds.includes(idempotencyKey)) return fail(state, '這筆交易已處理')
  if (state.coins + amount < 0) return fail(state, '海灣幣不足')
  return success({
    ...state,
    coins: state.coins + amount,
    processedTxIds: [...state.processedTxIds, idempotencyKey].slice(-historyLimit),
  })
}
