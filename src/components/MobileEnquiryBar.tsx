'use client'

export function MobileEnquiryBar({
  priceLabel,
  pricePeriodLabel,
}: {
  priceLabel: string
  pricePeriodLabel: string | null
}) {
  const handleEnquire = () => {
    const panel = document.getElementById('enquiry-panel')
    const enquiryTab = document.getElementById('tab-enquiry') as HTMLButtonElement | null
    if (enquiryTab && !enquiryTab.classList.contains('is-active')) enquiryTab.click()
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="mobile-cta-bar" role="region" aria-label="Quick enquiry">
      <div className="mobile-cta-price">
        <span className="mobile-cta-value">{priceLabel}</span>
        {pricePeriodLabel && <span className="mobile-cta-period">{pricePeriodLabel}</span>}
      </div>
      <button type="button" className="btn btn-primary mobile-cta-btn" onClick={handleEnquire}>
        Enquire
      </button>
    </div>
  )
}
