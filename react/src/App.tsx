// src/App.tsx
import { useState } from 'react'
import { Button, Card, Input } from '@ui-organized/react'
import { currentMode, toggleMode } from './mode'

export default function App() {
  const [mode, setMode] = useState(currentMode)

  return (
    <>
      <header className="site-header">
        <span className="text-strong-body-large">My app</span>
        <Button
          intent="ghost"
          icon={mode === 'dark' ? 'sun' : 'moon'}
          aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setMode(toggleMode())}
        />
      </header>

      <main className="site-main">
        <h1 className="text-strong-heading-large">Welcome</h1>
        <p className="text-default-body-medium">
          Edit src/App.tsx to build your app. To restyle all of it, replace src/theme/ with a
          Theme Builder export.
        </p>

        <Card>
          <Input label="Email" placeholder="you@example.com" />
          <Button intent="primary">Save</Button>
        </Card>
      </main>
    </>
  )
}
