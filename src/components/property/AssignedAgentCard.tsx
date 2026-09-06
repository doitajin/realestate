import React from 'react'

export function AssignedAgentCard({
  agentName,
  agentPhone,
  title,
  reference,
  agentAvatarUrl,
}: {
  agentName: string
  agentPhone?: string | null
  title: string
  reference?: string | null
  agentAvatarUrl?: string | null
}) {
  const initials = typeof agentName === 'string' ? agentName.slice(0, 2).toUpperCase() : 'AG'
  return (
    <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
      <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-5">
        <div className="flex items-center gap-3.5">
          {agentAvatarUrl ? (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl overflow-hidden">
              <img src={agentAvatarUrl} alt={agentName} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-lg font-bold text-primary">
              {initials}
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Listing Advisor</span>
            <h3 className="truncate font-display text-base font-bold text-base-content">{agentName}</h3>
            <span className="text-xs text-base-content/60">Verified Licensed Partner</span>
          </div>
        </div>

        {agentPhone && (
          <a
            href={`https://api.whatsapp.com/send?phone=${agentPhone.replace(/[^0-9]/g, '')}&text=Hi%20${encodeURIComponent(
              agentName,
            )},%20I%20am%20interested%20in%20${encodeURIComponent(title)}%20(Ref:%20${reference || ''})`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm w-full gap-1.5 rounded-xl text-xs font-semibold"
          >
            <span>Contact via WhatsApp</span>
            <span>↗</span>
          </a>
        )}
      </div>
    </div>
  )
}
