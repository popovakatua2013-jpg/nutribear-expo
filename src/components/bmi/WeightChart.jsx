

import { memo } from 'react'
import { SvgAreaChart } from '../ui/SvgAreaChart'
import { fmtDecimal } from '@/lib/data/bmi'

function WeightChartImpl({ data, goalKg = null, lastBadge = false, height = 150, color = '#4ade80' }) {
  return (
    <SvgAreaChart
      data={data.map((d) => ({ label: d.label, value: d.kg }))}
      color={color}
      height={height}
      yFmt={(v) => `${Math.round(v)}`}
      goalLine={goalKg}
      lastBadge={lastBadge}
    />
  )
}

export const WeightChart = memo(WeightChartImpl)
