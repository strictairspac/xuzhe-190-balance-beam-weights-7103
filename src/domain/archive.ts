import type { Handoff, Item, Snapshot, State } from '../core/types'
import { evaluate } from './analysis'
import { scenarios } from './controls'
import { seedRecords } from './records'

// 历史交接单与试配单全部使用固定标识和固定时间，保证同一浏览器的多个标签页
// 首次打开时生成完全一致的种子，合并时按标识去重后结果不变。
const archiveCount = 800
const archiveBase = Date.UTC(2024, 0, 8, 1, 0, 0) // 2024-01-08 09:00（东八区）
const dayMs = 24 * 60 * 60 * 1000

const inputOf = (item: Item) => item.name + ' · ' + item.id
const byId = (id: string) => seedRecords.find(item => item.id === id) as Item

function archiveRuns(): { runs: Snapshot[]; handoffs: Handoff[] } {
  const runs: Snapshot[] = []
  const handoffs: Handoff[] = []
  for (let index = 0; index < archiveCount; index++) {
    const scenario = scenarios[index % scenarios.length]
    const at = new Date(archiveBase + index * dayMs).toISOString()
    const id = 'arch-' + String(index + 1).padStart(4, '0')
    runs.push({
      id,
      at,
      scenario: scenario.name,
      parameters: { ...scenario.values },
      inputs: seedRecords.map(inputOf),
      result: evaluate(seedRecords, scenario.values),
    })
    handoffs.push({ runId: id, at, note: '课后六根样杆已全部归还。' })
  }
  return { runs, handoffs }
}

// 本节课的两张试配单：实验班 150 g，演示班 420 g，零点与加载各允许 8 g。
function trialRuns(): Snapshot[] {
  const classes = [
    { id: 'run-trial-exp', at: '2026-12-12T00:10:00.000Z', scenario: '实验班 · 一百克配砣', rods: ['190-1', '190-4'], values: { load: 150, zeroError: 8, maxError: 8 } },
    { id: 'run-trial-demo', at: '2026-12-12T00:20:00.000Z', scenario: '演示班 · 较大演示档', rods: ['190-1', '190-2', '190-5'], values: { load: 420, zeroError: 8, maxError: 8 } },
  ]
  return classes
    .map(entry => {
      const items = entry.rods.map(byId)
      return {
        id: entry.id,
        at: entry.at,
        scenario: entry.scenario,
        parameters: { ...entry.values },
        inputs: items.map(inputOf),
        result: evaluate(items, entry.values),
      }
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}

export function seedState(): State {
  const archive = archiveRuns()
  return {
    items: structuredClone(seedRecords),
    runs: [...trialRuns(), ...archive.runs.reverse()],
    handoffs: archive.handoffs.reverse(),
    role: 'operator',
  }
}
