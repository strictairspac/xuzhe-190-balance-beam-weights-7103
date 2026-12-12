import type { Finding, Item, Snapshot } from '../core/types'

export type RodStatus = 'issue' | 'cede' | 'stop'
export type RodAllocation = {
  id: string
  name: string
  status: RodStatus
  position: string
  reason: string
}

const separator = ' · '
const stopReasons = [
  '空盘零点超出有效挂位范围。',
  '目标载荷的理想砣位超出有效挂位范围。',
  '零点的刻度舍入超过允许估差。',
  '加载后的刻度舍入超过允许估差。',
  '尺槽末位低于首位。',
]

// 演算输入以「名称 · id」记录，这里还原出样杆 id 与名称。
function parseInput(input: string) {
  const at = input.lastIndexOf(separator)
  return at < 0 ? { name: input, id: input } : { name: input.slice(0, at), id: input.slice(at + separator.length) }
}

// 同一上课日（本地日历）的试配单才会同时争杆；历史单各自落在不同日期，互不影响。
export function dayKey(at: string) {
  const date = new Date(at)
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

function stopReason(finding: Finding | undefined) {
  if (!finding) return '演算结论里缺少这根样杆。'
  return stopReasons.find(reason => finding.detail.includes(reason)) ?? '刻度舍入超过允许估差。'
}

type Need = {
  run: Snapshot
  id: string
  name: string
  qualified: boolean
  position: string
  reason: string
  companions: number
}

// 争杆优先级：同组杆对照（缺一不可）> 用杆数量 > 载荷 > 先到 > id，完全由演算数据决定，
// 与签发先后、点击次数无关，因此重复提交不会改变器材员已经看到的归属。
function compareNeeds(a: Need, b: Need) {
  return b.companions - a.companions
    || b.run.inputs.length - a.run.inputs.length
    || Number(b.run.parameters.load) - Number(a.run.parameters.load)
    || a.run.at.localeCompare(b.run.at)
    || a.run.id.localeCompare(b.run.id)
}

export function cohortOf(run: Snapshot, runs: Snapshot[]) {
  const key = dayKey(run.at)
  return runs.filter(other => dayKey(other.at) === key)
}

export function allocationFor(run: Snapshot, runs: Snapshot[], items: Item[]): RodAllocation[] {
  const cohort = cohortOf(run, runs)
  const groupOf = new Map(items.map(item => [item.id, item.group]))
  const needs = new Map<string, Need[]>()
  for (const entry of cohort) {
    const list: Need[] = entry.inputs.map(input => {
      const { name, id } = parseInput(input)
      const finding = entry.result.findings.find(row => row.id === id)
      const qualified = !!finding && finding.tone !== 'warn'
      return {
        run: entry, id, name, qualified,
        position: qualified && finding ? finding.value : '',
        reason: qualified ? '' : stopReason(finding),
        companions: 0,
      }
    })
    for (const need of list) {
      const group = groupOf.get(need.id)
      need.companions = group ? list.filter(other => other.id !== need.id && groupOf.get(other.id) === group).length : 0
    }
    needs.set(entry.id, list)
  }
  const winners = new Map<string, Need>()
  for (const list of needs.values()) {
    for (const need of list) {
      if (!need.qualified) continue
      const holder = winners.get(need.id)
      if (!holder || compareNeeds(need, holder) < 0) winners.set(need.id, need)
    }
  }
  return (needs.get(run.id) ?? []).map(need => {
    if (!need.qualified) return { id: need.id, name: need.name, status: 'stop' as const, position: '', reason: need.reason }
    const winner = winners.get(need.id)
    if (winner && winner.run.id !== run.id) {
      const use = winner.companions ? '同载荷对照' : '配砣演示'
      return { id: need.id, name: need.name, status: 'cede' as const, position: '', reason: `全库仅一根，优先发给「${winner.run.scenario}」${use}；本班小组轮用。` }
    }
    return { id: need.id, name: need.name, status: 'issue' as const, position: need.position, reason: '合格，照单发放。' }
  })
}
