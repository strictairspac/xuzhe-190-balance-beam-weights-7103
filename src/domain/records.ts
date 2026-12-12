import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {
    "key": "arm",
    "label": "盘臂",
    "unit": "cm",
    "min": 1,
    "max": 50,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "tray",
    "label": "空盘质量",
    "unit": "g",
    "min": 0,
    "max": 500,
    "step": 1,
    "type": "number"
  },
  {
    "key": "weight",
    "label": "秤砣质量",
    "unit": "g",
    "min": 1,
    "max": 500,
    "step": 1,
    "type": "number"
  },
  {
    "key": "start",
    "label": "首挂位",
    "unit": "cm",
    "min": 0,
    "max": 50,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "end",
    "label": "末挂位",
    "unit": "cm",
    "min": 0,
    "max": 100,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "step",
    "label": "挂位步长",
    "unit": "cm",
    "min": 0.1,
    "max": 20,
    "step": 0.1,
    "type": "number"
  }
]

export const seedRecords: Item[] = [
  {
    "id": "190-1",
    "name": "榉木甲杆",
    "group": "榉木组",
    "note": "挂位沿尺由左向右。",
    "values": {
      "arm": 8,
      "tray": 65,
      "weight": 100,
      "start": 2,
      "end": 46,
      "step": 0.5
    }
  },
  {
    "id": "190-2",
    "name": "榉木乙杆",
    "group": "榉木组",
    "note": "初次装细齿。",
    "values": {
      "arm": 10,
      "tray": 52,
      "weight": 100,
      "start": 2,
      "end": 49,
      "step": 0.5
    }
  },
  {
    "id": "190-3",
    "name": "水曲柳甲杆",
    "group": "水曲柳组",
    "note": "粗尺保留作对照。",
    "values": {
      "arm": 14,
      "tray": 45,
      "weight": 130,
      "start": 2,
      "end": 53,
      "step": 1
    }
  },
  {
    "id": "190-4",
    "name": "水曲柳乙杆",
    "group": "水曲柳组",
    "note": "换用圆形短砣。",
    "values": {
      "arm": 12,
      "tray": 51,
      "weight": 80,
      "start": 2.5,
      "end": 48,
      "step": 0.5
    }
  },
  {
    "id": "190-5",
    "name": "桦木丙杆",
    "group": "桦木组",
    "note": "样杆末位只能挂正。",
    "values": {
      "arm": 11,
      "tray": 42,
      "weight": 90,
      "start": 3,
      "end": 42,
      "step": 0.5
    }
  },
  {
    "id": "190-6",
    "name": "桦木丁杆",
    "group": "桦木组",
    "note": "空盘软线同批。",
    "values": {
      "arm": 9,
      "tray": 63,
      "weight": 105,
      "start": 4,
      "end": 54,
      "step": 0.5
    }
  }
]
