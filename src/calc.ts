import type { Payment } from './types.ts'

type Money = Pick<Payment, 'kind' | 'amount' | 'minutes' | 'hourly_rate' | 'taxed' | 'tax_rate' | 'net_override'>

/** 세전·세금·실수령액. 실수령액을 직접 넣었으면 그 값이 우선이고 세금은 거꾸로 계산해요. */
export function calc(p: Money) {
  const gross = p.kind === 'hourly' ? Math.round((p.minutes * p.hourly_rate) / 60) : p.amount
  if (p.net_override != null) return { gross, tax: gross - p.net_override, net: p.net_override }
  // 세율을 0.01% 단위 정수로 바꿔 부동소수점 오차를 없애고, 원천징수처럼 10원 미만은 버려요.
  const tax = p.taxed ? Math.floor((gross * Math.round(p.tax_rate * 100)) / 100000) * 10 : 0
  return { gross, tax, net: gross - tax }
}

export const won = (n: number) => n.toLocaleString('ko-KR')
