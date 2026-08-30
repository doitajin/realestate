import Image from 'next/image'

export const AgentCard = ({ agent }: { agent: any }) => {
  const name: string =
    typeof agent.name === 'string' ? agent.name : String((agent.name as any)?.en ?? '')
  const initials = name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const phone = agent.phone || ''
  const email = agent.email || ''

  return (
    <div className="card group bg-base-100 shadow-sm ring-1 ring-base-300/60 transition-all duration-300 hover:shadow-md hover:ring-primary/40">
      <div className="card-body items-center text-center gap-4">
        <div className="relative">
          <div className="avatar">
            <div className="w-24 ring-4 ring-base-200 group-hover:ring-primary transition-colors">
              {agent.avatar?.url ? (
                <Image
                  src={agent.avatar.url}
                  alt={name}
                  width={96}
                  height={96}
                  className="object-cover"
                />
              ) : (
                <span className="font-display font-bold text-2xl text-primary bg-primary/10 flex items-center justify-center h-full w-full">
                  {initials}
                </span>
              )}
            </div>
          </div>
          <span className="absolute -bottom-0 right-0 size-6 bg-success border-2 border-base-100 flex items-center justify-center text-white text-[10px]" title="Online / Active">
            ✓
          </span>
        </div>

        <span className="badge badge-soft badge-success gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          Verified Specialist
        </span>

        <div>
          <h3 className="card-title justify-center text-xl">{name}</h3>
          <p className="text-xs text-base-content/60 font-medium">
            Oman Real Estate Advisory Partner
          </p>
        </div>

        <div className="card-actions w-full flex-col mt-1">
          {phone && (
            <a
              href={`https://api.whatsapp.com/send?phone=${phone.replace(/[^0-9]/g, '')}&text=Hi%20${encodeURIComponent(name)},%20I%20found%20your%20profile%20on%20RealEstate%20Portal.`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm w-full gap-1.5"
            >
              <span>WhatsApp Advisor</span>
            </a>
          )}
          {email && (
            <a
              href={`mailto:${email}`}
              className="btn btn-outline btn-sm w-full"
            >
              <span>Send Email</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
