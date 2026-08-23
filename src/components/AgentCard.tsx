export const AgentCard = ({ agent }: { agent: any }) => {
  const name: string =
    typeof agent.name === 'string' ? agent.name : String((agent.name as any)?.en ?? '')
  const initials = name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="card agent-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
      <div className="agent-profile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
        {agent.avatar?.url ? (
          <img src={agent.avatar.url} alt={name} className="agent-avatar" style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }} />
        ) : (
          <div className="agent-avatar agent-avatar-initials" style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(20, 99, 86, 0.12)', color: 'var(--primary)', fontWeight: 800, fontSize: '1.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {initials}
          </div>
        )}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(20, 99, 86, 0.08)', color: 'var(--primary)', padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
          <span>✓</span> Licensed Advisor
        </div>
        <h3 className="card-title" style={{ fontSize: '1.2rem', margin: '0.2rem 0 0' }}>{name}</h3>
        {agent.phone && (
          <a
            href={`https://wa.me/${agent.phone.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            Contact Advisor
          </a>
        )}
      </div>
    </div>
  )
}