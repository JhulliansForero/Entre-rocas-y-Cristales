import { fmtCOP, calcTotal } from '../utils/format'

export default function PriceBreakdown({ cabin, nights, guests, totalLabel = 'Total' }) {
  const t = calcTotal(cabin, nights, guests)
  const noches   = `${nights} ${nights === 1 ? 'noche' : 'noches'}`
  const personas = cabin.price_per_person ? ` × ${guests} ${guests === 1 ? 'persona' : 'personas'}` : ''
  const rows = [
    [`${fmtCOP(cabin.price_per_night)} × ${noches}${personas}`, t.subtotal],
    t.cleaning > 0 && ['Limpieza', t.cleaning],
    t.taxes    > 0 && ['Impuestos', t.taxes],
  ].filter(Boolean)
  return (
    <dl className="price-rows">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{fmtCOP(v)}</dd></div>)}
      <div className="price-total"><dt>{totalLabel}</dt><dd>{fmtCOP(t.total)}</dd></div>
      <p>Impuestos, desayuno, caminata y fogata incluidos.</p>
    </dl>
  )
}
