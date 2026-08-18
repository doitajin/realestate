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
    <div className="card agent-card bg-base-100 shadow">
      <div className="card-body agent-profile">
        {agent.avatar?.url ? (
          <img src={agent.avatar.url} alt={name} className="agent-avatar" />
        ) : (
          <div className="agent-avatar agent-avatar-initials">{initials}</div>
        )}
        <h3 className="card-title">{name}</h3>
        {agent.phone && <p className="card-specs">{agent.phone}</p>}
      </div>
    </div>
  )
}