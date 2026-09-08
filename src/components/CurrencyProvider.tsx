'use client'

import React from 'react'

// Client-side currency context. This file MUST stay free of any server-only
// imports (no @/lib/format, which pulls in payload + Node built-ins). The
// resolved currency is computed on the server (in the root layouts, which call
// loadCurrencyConfig) and passed in as a `value` prop. That keeps Payload's
// Node-only deps out of the client bundle.

export interface ResolvedCurrency {
  code: string
  country: string
  symbol: string
  position: 'before' | 'after'
  decimals: number
  thousandSep: string
  decimalSep: string
}

const FALLBACK: ResolvedCurrency = {
  code: 'OMR',
  country: '',
  symbol: '',
  position: 'before',
  decimals: 0,
  thousandSep: ',',
  decimalSep: '.',
}

const CurrencyContext = React.createContext<ResolvedCurrency>(FALLBACK)

/**
 * Client component. Provides the Site Settings currency (already resolved on the
 * server) to all descendants — including other client components like
 * PropertyCard — so browser-rendered prices match the server. Render it around
 * <body> content in the root layouts, passing the warmed `value`.
 */
export function CurrencyProvider({
  children,
  value,
}: {
  children: React.ReactNode
  value: ResolvedCurrency
}) {
  return React.createElement(CurrencyContext.Provider, { value: value ?? FALLBACK }, children)
}

/** Read the resolved currency inside a client component. */
export function useCurrency(): ResolvedCurrency {
  return React.useContext(CurrencyContext)
}

/**
 * Context-aware price formatter for use inside client components. Uses the
 * resolved Site Settings currency from the provider, so browser-rendered prices
 * match server-rendered ones. Must be called like a hook (top-level, not inside
 * conditions/loops) because it reads React context.
 */
export function useFormatPrice(
  amount: number,
  currency?: string,
  locale = 'en',
): string {
  const cfg = useCurrency()
  const code = cfg.code || currency || 'OMR'
  try {
    const parts = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
      useGrouping: true,
    }).format(amount)
    const symbol = cfg.symbol
    if (!symbol) return `${code} ${parts}`
    return cfg.position === 'after' ? `${parts} ${symbol}` : `${symbol} ${parts}`
  } catch {
    return `${amount.toLocaleString()} ${code}`
  }
}
