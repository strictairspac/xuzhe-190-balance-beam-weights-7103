import { fields } from '../domain/records'
import { seedState } from '../domain/archive'
import { controls } from '../domain/controls'
import { mergeStates, readState, storageKey, writeState } from './storage'
import { evaluate } from '../domain/analysis'
import { validateFields } from './validation'
import type { Item, Parameters, Role, Snapshot, State } from './types'

export function createWorkspace() {
  const stored = readState()
  let current: State = stored ?? seedState()
  if (!stored) writeState(current) // 首次打开即落库，保证 800 份历史单与两张试配单留在本浏览器
  const observers = new Set<() => void>()

  function notify() {
    for (const refresh of observers) refresh()
  }

  // 读-合并-写：先把别的标签页已落库的内容并进来，再整体写回，
  // 两个标签页同时签发不同的单子时不会互相覆盖。
  function commit(next: State) {
    const persisted = readState()
    const merged = persisted ? mergeStates(persisted, next) : next
    const error = writeState(merged)
    if (!error) {
      current = merged
      notify()
    }
    return error
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => {
      if (event.key !== storageKey || !event.newValue) return
      const incoming = readState()
      if (!incoming) return
      const merged = mergeStates(incoming, current)
      current = merged
      notify()
      // 本地有对方尚未写入的内容（例如两页几乎同时各签了一单），把并集写回修复。
      if (merged.runs.length !== incoming.runs.length
        || merged.handoffs.length !== incoming.handoffs.length
        || merged.items.length !== incoming.items.length) writeState(merged)
    })
  }

  return {
    state: () => current,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role(role: Role) { return commit({ ...current, role }) },
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      if (!item.id) return commit({ ...current, items: [...current.items, { ...item, id: crypto.randomUUID() }] })
      return commit({ ...current, items: current.items.map(existing => existing.id === item.id ? item : existing) })
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      return commit({ ...current, items: current.items.filter(item => item.id !== id) })
    },
    run(parameters: Parameters, scenario: string, selected: string[]) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      const items = current.items.filter(item => selected.includes(item.id))
      if (!items.length) return '请至少选择一条记录。'
      const error = validateFields(controls, parameters)
      if (error) return error
      try {
        const run: Snapshot = {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          scenario,
          parameters: { ...parameters },
          inputs: items.map(item => item.name + ' · ' + item.id),
          result: evaluate(items, parameters),
        }
        return commit({ ...current, runs: [run, ...current.runs] })
      } catch {
        return '演算未完成，请检查当前输入和参数。'
      }
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      if (!note.trim()) return '请填写交接说明。'
      // 签发前重新读库合并，另一标签页已签的同一张单在这里就会被看到。
      const persisted = readState()
      const known = persisted ? mergeStates(persisted, current) : current
      if (!known.runs.some(run => run.id === runId)) return '这份演算记录已经不存在。'
      if (known.handoffs.some(handoff => handoff.runId === runId)) {
        current = known
        notify()
        return '这份记录已签发。'
      }
      const handoffs = [{ runId, at: new Date().toISOString(), note: note.trim() }, ...known.handoffs]
      return commit({ ...known, handoffs })
    },
  }
}

export const workspace = createWorkspace()
