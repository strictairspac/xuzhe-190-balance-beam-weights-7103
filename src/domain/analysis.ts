import type { Item, Parameters, Result } from '../core/types'

const decimal = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const format = (value: number) => decimal.format(value)
const tolerance = 1e-9

export function evaluate(items: Item[], parameters: Parameters): Result {
  const load = Number(parameters.load)
  const zeroError = Number(parameters.zeroError)
  const maxError = Number(parameters.maxError)
  const rows = items.map(item => {
    const arm = Number(item.values.arm)
    const tray = Number(item.values.tray)
    const weight = Number(item.values.weight)
    const start = Number(item.values.start)
    const end = Number(item.values.end)
    const step = Number(item.values.step)
    if (start > end) return { item, analysis: null, reason: '尺槽末位低于首位。' }
    const zeroIdeal = tray * arm / weight
    const loadIdeal = (tray + load) * arm / weight
    const last = start + Math.floor((end - start + tolerance) / step) * step
    const nearest = (ideal: number) => Math.min(last, Math.max(start, start + Math.round((ideal - start) / step) * step))
    const zeroPosition = nearest(zeroIdeal)
    const loadPosition = nearest(loadIdeal)
    const zeroResidual = zeroPosition * weight / arm - tray
    const loadResidual = loadPosition * weight / arm - tray - load
    const outside = (ideal: number) => ideal < start - tolerance || ideal > last + tolerance
    const zeroOutside = outside(zeroIdeal)
    const loadOutside = outside(loadIdeal)
    const reason = zeroOutside ? '空盘零点超出有效挂位范围。'
      : loadOutside ? '目标载荷的理想砣位超出有效挂位范围。'
      : Math.abs(zeroResidual) > zeroError + tolerance ? '零点的刻度舍入超过允许估差。'
      : Math.abs(loadResidual) > maxError + tolerance ? '加载后的刻度舍入超过允许估差。' : ''
    return { item, reason, analysis: { zeroIdeal, loadIdeal, zeroPosition, loadPosition, zeroResidual, loadResidual, zeroOutside, loadOutside, last, start } }
  })
  const blocked = rows.filter(row => row.reason).length
  const outOfRange = rows.filter(row => row.analysis?.loadOutside || row.analysis?.zeroOutside).length
  const errors = rows.flatMap(row => row.analysis ? [Math.abs(row.analysis.loadResidual)] : [])
  const peak = errors.length ? Math.max(...errors) : null
  return {
    headline: !rows.length ? '请登记样杆后选砣' : outOfRange ? '存在尺槽越界' : blocked ? '挂位需重新选档' : '各样杆砣位可用',
    summary: `本轮载荷 ${format(load)} g，零点与加载误差按各自阈值复核。可用区间以实际最后一个离散挂位结束；越界时保留最近挂位及其差值供换砣参考。`,
    metrics: [
      { label: '可用样杆', value: `${rows.length - blocked} / ${rows.length}`, detail: '空盘及加载砣位均可达，且刻度误差合格' },
      { label: '尺槽越界', value: `${outOfRange} 根`, detail: '理想零点或载荷位置超出有效范围' },
      { label: '最大加载误差', value: peak === null ? '—' : format(peak) + ' g', detail: `最近挂位实时估算，本轮允许 ${format(maxError)} g` },
    ],
    findings: rows.map(row => {
      const entry = row.analysis
      return { id: row.item.id, title: row.item.name, value: entry ? format(entry.loadPosition) + ' cm' : '尺槽待修正',
        detail: entry ? `有效尺槽 ${format(entry.start)}–${format(entry.last)} cm。空盘 ${format(entry.zeroIdeal)} → ${format(entry.zeroPosition)} cm，误差 ${format(entry.zeroResidual)} g。加载 ${format(entry.loadIdeal)} → ${format(entry.loadPosition)} cm，误差 ${format(entry.loadResidual)} g。${row.reason}` : row.reason,
        tone: row.reason ? 'warn' : 'good' }
    }),
    plot: { title: '目标载荷偏差的绝对值', unit: 'g', variant: 'bars',
      marks: rows.flatMap(row => row.analysis ? [{ label: row.item.name, value: Math.abs(row.analysis.loadResidual), limit: maxError }] : []) },
  }
}
