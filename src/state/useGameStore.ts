import { create } from 'zustand'
import type { Point } from '../data/mapLayout'
import { drawGacha, exchangePet, interact } from '../engine/gacha'
import { buyFurniture, definition, placeFurniture, sellFurniture, storeFurniture } from '../engine/layout'
import { processOrder, setBusinessPaused, unlockMenu } from '../engine/orders'
import type { GameState, Interaction, Lighting, OrderCommand, Result } from '../engine/types'
import { createInitialState, movePlayer, quickTravel, switchPlayer, tickWorld } from '../engine/world'
import { AutoSaveController, SaveStore, saveErrorMessage } from '../storage/saveStore'

type Selection = { id: string; rotated: boolean; target?: Point; reason?: string }
type Persistence = Pick<SaveStore, 'load' | 'save'>
type Snapshot = { world: GameState; selection: Selection | null; error: string | null; loading: boolean }
export function createGameStore(storage: Persistence = new SaveStore(), seed = Date.now()) {
  const initial: Snapshot = { world: createInitialState(seed), selection: null, error: null, loading: false }
  function actions(get: () => Snapshot, set: (patch: Partial<Snapshot>) => void) {
    let loadFailed = false
    let paused = false
    const world = () => get().world
    const autosave = new AutoSaveController(
      () => storage.save(world()),
      (error) => set({ error }),
    )
    function update(next: GameState, clearError = true) {
      if (loadFailed || get().loading || next === world()) return
      set({ world: next, error: clearError ? null : get().error })
      autosave.markDirty()
    }
    function commit(result: Result) {
      if (loadFailed || get().loading) return false
      if (!result.ok) {
        set({ error: result.reason })
        return false
      }
      update(result.state)
      return true
    }
    function order(id: string, action: OrderCommand['action']) {
      return commit(processOrder(world(), { id, action, player: world().active }))
    }
    function preview(selection: Selection) {
      const { id, target, rotated } = selection
      const check = target && placeFurniture(world(), id, { ...target, rotated })
      set({ selection: { ...selection, reason: check && !check.ok ? check.reason : undefined }, error: null })
    }
    async function load() {
      if (get().loading) return false
      set({ loading: true })
      try {
        if (!loadFailed && !(await autosave.flush())) return false
        const saved = await storage.load()
        loadFailed = false
        autosave.setPaused(paused)
        set({ world: saved ?? createInitialState(seed), selection: null, error: null })
        return true
      } catch (error) {
        loadFailed = true
        autosave.setPaused(true)
        set({ error: saveErrorMessage(error, true) })
        return false
      } finally {
        set({ loading: false })
      }
    }
    return {
      load,
      async reset() {
        if (get().loading) return false
        loadFailed = false
        autosave.setPaused(paused)
        update(createInitialState(Date.now()))
        set({ selection: null })
        return autosave.flush()
      },
      flush: () => autosave.flush(),
      pauseSaving: (value: boolean) => {
        paused = value
        autosave.setPaused(loadFailed || paused)
      },
      tick: (seconds: number, nowMs: number) => update(tickWorld(world(), seconds, nowMs), false),
      switchPlayer: () => update(switchPlayer(world())),
      move: (point: Point) => commit(movePlayer(world(), point)),
      enterHouse: () => update(quickTravel(world(), 'house')),
      returnToBar: () => update(quickTravel(world(), 'bar')),
      setLighting: (lighting: Lighting) => {
        if (world().lighting !== lighting) update({ ...world(), lighting })
      },
      pauseBusiness: (paused: boolean) => update(setBusinessPaused(world(), paused)),
      acceptOrder: (id: string) => order(id, 'accept'),
      prepareOrder: (id: string) => order(id, 'prepare'),
      serveOrder: (id: string) => order(id, 'serve'),
      unlockMenu: (id: string) => commit(unlockMenu(world(), id)),
      buyFurniture: (type: string, key = 'buy:' + world().serial) => commit(buyFurniture(world(), type, key)),
      selectFurniture(id: string | null) {
        const piece = world().pieces.find((p) => p.id === id)
        set({
          selection: piece ? { id: piece.id, rotated: piece.placement?.rotated ?? false } : null,
          error: id && !piece ? '找不到這件傢俱' : null,
        })
      },
      previewFurniture(target: Point) {
        const selection = get().selection
        if (selection) preview({ ...selection, target })
      },
      rotateFurniture() {
        const selection = get().selection
        const piece = world().pieces.find((p) => p.id === selection?.id)
        if (!selection || !piece) return
        if (!definition(piece.type)?.rotatable) {
          set({ error: '這件傢俱無法旋轉' })
          return
        }
        preview({ ...selection, rotated: !selection.rotated })
      },
      confirmFurniture() {
        const choice = get().selection
        if (!choice?.target) {
          set({ error: '請先選擇傢俱與格位' })
          return false
        }
        const ok = commit(placeFurniture(world(), choice.id, { ...choice.target, rotated: choice.rotated }))
        if (ok) set({ selection: null })
        return ok
      },
      storeFurniture(id: string) {
        const ok = commit(storeFurniture(world(), id))
        if (ok) set({ selection: null })
        return ok
      },
      sellFurniture(id: string) {
        const ok = commit(sellFurniture(world(), id))
        if (ok) set({ selection: null })
        return ok
      },
      draw(key = 'draw:' + world().pity.draws) {
        const result = drawGacha(world(), key)
        if (commit(result) && result.ok)
          return { id: result.id, isNew: result.isNew, fragments: result.fragments }
      },
      exchangePet: (id: string) => commit(exchangePet(world(), id)),
      interact: (id: string, action: Interaction) => commit(interact(world(), id, action)),
    }
  }
  return create<Snapshot & ReturnType<typeof actions>>()((set, get) => ({ ...initial, ...actions(get, set) }))
}
export const useGameStore = createGameStore()
