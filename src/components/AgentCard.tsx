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
    <div className="card bg-base-100 border border-base-200/80 shadow-2xs hover:shadow-lg transition-all duration-300 rounded-3xl p-6 flex flex-col items-center text-center group">
      <div className="relative mb-4">
        {agent.avatar?.url ? (
          <img
            src={agent.avatar.url}
            alt={name}
            className="w-24 h-24 rounded-full object-cover border-4 border-base-200 shadow-sm group-hover:border-primary transition-colors"
          />
        ) : (
          <div className="w-24 h-24 rounded-full bg-primary/10 text-primary font-display font-bold text-2xl flex items-center justify-center border-4 border-base-200 shadow-sm group-hover:border-primary transition-colors">
            {initials}
          </div>
        )}
        <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-success border-2 border-base-100 flex items-center justify-center text-white text-[10px]" title="Online / Active">
          ✓
        </span>
      </div>

      <div className="flex items-center gap-1.5 bg-success/10 text-success px-2.5 py-1 rounded-full text-xs font-semibold mb-2">
        <span>Verified Specialist</span>
      </div>

      <h3 className="text-xl font-display font-bold text-base-content mb-1 tracking-tight">
        {name}
      </h3>
      <p className="text-xs text-base-content/60 font-medium mb-5">
        Oman Real Estate Advisory Partner
      </p>

      <div className="w-full flex flex-col gap-2.5 mt-auto">
        {phone && (
          <a
            href={`https://api.whatsapp.com/send?phone=${phone.replace(/[^0-9]/g, '')}&text=Hi%20${encodeURIComponent(name)},%20I%20found%20your%20profile%20on%20RealEstate%20Portal.`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm rounded-xl text-xs font-semibold gap-1.5 w-full shadow-xs"
          >
            <span>WhatsApp Advisor</span>
          </a>
        )}
        {email && (
          <a
            href={`mailto:${email}`}
            className="btn btn-outline btn-sm rounded-xl text-xs font-semibold gap-1.5 w-full text-base-content/80 hover:text-primary"
          >
            <span>Send Email</span>
          </a>
        )}
      </div>
    </div>
  )
}
