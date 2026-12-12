import { meta } from './workspace'
import type { Handoff, Item, Snapshot, State } from './types'

export const storageKey = meta.slug + ':workspace:v1'

export function readState(): State | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.runs) || !Array.isArray(data.handoffs)) return
    if (!['operator', 'reviewer', 'reader'].includes(data.role)) return
    return data
  } catch {
    return undefined
  }
}

export function writeState(state: State) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出交接凭证。'
  }
}

const newestFirst = (a: { at: string }, b: { at: string }) => b.at.localeCompare(a.at)

// 合并两个标签页各自提交的状态：演算按 id 求并集，交接凭证按 runId 求并集。
// persisted 是已经落库的一方，冲突时保留先写入者（先发先签）；items 以本地
// 最近编辑为准；身份是各标签页自己的，不随合并改变。
export function mergeStates(persisted: State, local: State): State {
  const runs = new Map<string, Snapshot>()
  for (const run of persisted.runs) runs.set(run.id, run)
  for (const run of local.runs) if (!runs.has(run.id)) runs.set(run.id, run)
  const handoffs = new Map<string, Handoff>()
  for (const handoff of persisted.handoffs) handoffs.set(handoff.runId, handoff)
  for (const handoff of local.handoffs) if (!handoffs.has(handoff.runId)) handoffs.set(handoff.runId, handoff)
  const items = new Map<string, Item>()
  for (const item of persisted.items) items.set(item.id, item)
  for (const item of local.items) items.set(item.id, item)
  return {
    items: [...items.values()],
    runs: [...runs.values()].sort(newestFirst),
    handoffs: [...handoffs.values()].sort(newestFirst),
    role: local.role,
  }
}
