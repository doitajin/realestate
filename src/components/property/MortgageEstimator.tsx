'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Calculator } from 'lucide-react'
import { Eyebrow } from '@/components/primitives/Eyebrow'

export function MortgageEstimator({
  price,
  currency = 'OMR',
}: {
  price: number
  currency?: string
}) {
  const t = useTranslations('properties')
  const locale = useLocale()

  const [downPaymentPct, setDownPaymentPct] = useState(20)
  const [loanYears, setLoanYears] = useState(20)
  const [interestRate, setInterestRate] = useState(4.5)

  const breakdown = useMemo(() => {
    const downPayment = Math.round((price * downPaymentPct) / 100)
    const principal = Math.max(0, price - downPayment)
    const monthlyRate = interestRate / 100 / 12
    const months = loanYears * 12

    if (principal === 0 || months === 0) {
      return { downPayment, principal, monthlyInstallment: 0 }
    }
    if (monthlyRate === 0) {
      return { downPayment, principal, monthlyInstallment: Math.round(principal / months) }
    }
    const factor = Math.pow(1 + monthlyRate, months)
    const monthlyInstallment = Math.round((principal * (monthlyRate * factor)) / (factor - 1))
    return { downPayment, principal, monthlyInstallment }
  }, [price, downPaymentPct, loanYears, interestRate])

  const formatAmount = (val: number) => {
    const num = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
      maximumFractionDigits: 0,
    }).format(val)
    return `${currency} ${num}`
  }

  return (
    <section
      id="calculator"
      className="scroll-mt-24 flex flex-col gap-5 rounded-xl bg-base-200/80 p-5 shadow-soft ring-1 ring-base-content/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Eyebrow>{t('navCalculator')}</Eyebrow>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-base-content">
            <Calculator className="h-5 w-5 text-primary" />
            <span>{t('mortgageTitle')}</span>
          </h2>
          <p className="text-sm text-base-content/70">{t('mortgageSubtitle')}</p>
        </div>

        <div className="rounded-xl border border-base-200 bg-base-100 px-4 py-3 text-end shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
            {t('estimatedMonthly')}
          </div>
          <div className="mt-0.5 flex items-baseline justify-end gap-1.5 font-display text-2xl font-extrabold text-primary tabular-nums">
            <span>{formatAmount(breakdown.monthlyInstallment)}</span>
            <span className="text-xs font-semibold text-base-content/60">{t('pricePerMonth')}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-base-200 bg-base-100 p-5 sm:grid-cols-3">
        <label className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-base-content">
            <span>{t('downPayment')}</span>
            <span className="font-mono text-primary tabular-nums">{downPaymentPct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={60}
            step={5}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="range range-primary range-xs"
          />
          <span className="text-xs text-base-content/60 tabular-nums">
            {formatAmount(breakdown.downPayment)}
          </span>
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-base-content">
            <span>{t('loanTerm')}</span>
            <span className="font-mono text-primary tabular-nums">
              {t('yearsCount', { years: loanYears })}
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            step={1}
            value={loanYears}
            onChange={(e) => setLoanYears(Number(e.target.value))}
            className="range range-primary range-xs"
          />
          <span className="text-xs text-base-content/60 tabular-nums">
            {t('loanAmount')}: {formatAmount(breakdown.principal)}
          </span>
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-base-content">
            <span>{t('interestRate')}</span>
            <span className="font-mono text-primary tabular-nums">{interestRate.toFixed(2)}%</span>
          </div>
          <input
            type="range"
            min={2}
            max={9}
            step={0.25}
            value={interestRate}
            onChange={(e) => setInterestRate(Number(e.target.value))}
            className="range range-primary range-xs"
          />
          <span className="text-[11px] text-base-content/50">{t('mortgageDisclaimer')}</span>
        </label>
      </div>
    </section>
  )
}
