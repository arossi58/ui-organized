// src/App.tsx
import { useState } from 'react'
import { Button, Card, Input } from '@ui-organized/react'
import { currentMode, toggleMode } from './mode'
// uiorg:with table
import { TableDemo } from './extras/TableDemo'
// uiorg:end
// uiorg:with charts
import { ChartsDemo } from './extras/ChartsDemo'
// uiorg:end
// uiorg:with blocks
import { BlocksDemo } from './extras/BlocksDemo'
// uiorg:end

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
        {/* uiorg:with table */}

        <TableDemo />
        {/* uiorg:end */}
        {/* uiorg:with charts */}

        <ChartsDemo />
        {/* uiorg:end */}
        {/* uiorg:with blocks */}

        <BlocksDemo />
        {/* uiorg:end */}
      </main>
    </>
  )
}
