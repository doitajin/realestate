import React from 'react'

export const Header = () => (
  <header style={{ padding: '1rem', borderBottom: '1px solid #ccc', display: 'flex', gap: '1rem' }}>
    <nav>
      <a href="/">Home</a>
      <a href="/properties">Properties</a>
    </nav>
  </header>
)
