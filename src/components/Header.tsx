import Link from 'next/link'
import React from 'react'

export const Header = () => (
  <header className="site-header">
    <div className="container site-header-inner">
      <Link href="/" className="brand">
        RealEstate<span>.om</span>
      </Link>
      <nav className="site-nav">
        <Link href="/properties">Buy</Link>
        <Link href="/properties?purpose=rent">Rent</Link>
        <Link href="/projects">Projects</Link>
        <Link href="/developers">Developers</Link>
        <Link href="/locations">Locations</Link>
        <Link href="/agents">Agents</Link>
        <Link href="/become-an-agent">Become an agent</Link>
        <Link href="/favorites">Favorites</Link>
      </nav>
      <div className="site-header-actions">
        <Link href="/login" className="btn-ghost">
          Login
        </Link>
        <Link href="/register" className="btn-primary">
          Sign up
        </Link>
      </div>
    </div>
  </header>
)