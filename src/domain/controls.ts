import type { Field, Scenario } from '../core/types'

export const controls: Field[] = [
  {
    "key": "load",
    "label": "目标载荷",
    "unit": "g",
    "min": 0,
    "max": 1000,
    "step": 1,
    "type": "number"
  },
  {
    "key": "zeroError",
    "label": "零点允许估差",
    "unit": "g",
    "min": 0,
    "max": 100,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "maxError",
    "label": "加载允许估差",
    "unit": "g",
    "min": 0,
    "max": 100,
    "step": 0.1,
    "type": "number"
  }
]

export const scenarios: Scenario[] = [
  {
    "name": "一百克配砣",
    "description": "适用于备课装盘。",
    "values": {
      "load": 150,
      "zeroError": 8,
      "maxError": 8
    }
  },
  {
    "name": "较大演示档",
    "description": "同一根杆增加载荷。",
    "values": {
      "load": 420,
      "zeroError": 8,
      "maxError": 8
    }
  },
  {
    "name": "精刻尺核验",
    "description": "仅保留误差在两克内的杆。",
    "values": {
      "load": 190,
      "zeroError": 2,
      "maxError": 2
    }
  }
]
