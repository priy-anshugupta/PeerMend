import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Home } from './Home'
import './styles.css'
import './studio.css'
import './workspace.css'
import './home.css'
import './console.css'

const Workspace = lazy(() =>
  import('./Workspace')
    .then(({ Workspace }) => ({ default: Workspace }))
    .catch(() => ({ default: Reload })),
)

function Reload() {
  return (
    <p className="pmLoading" role="alert">
      Couldn’t load this screen.{' '}
      <a
        href={location.href}
        onClick={(event) => {
          event.preventDefault()
          location.reload()
        }}
      >
        Reload
      </a>
    </p>
  )
}

function Site() {
  const [hash, update] = useState(location.hash)
  useEffect(() => {
    const route = () => {
      update(location.hash)
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', route)
    return () => removeEventListener('hashchange', route)
  }, [])
  return hash.startsWith('#/') && hash.length > 2 ? (
    <Suspense
      fallback={
        <p role="status" className="pmLoading">
          Opening workspace…
        </p>
      }
    >
      <Workspace />
    </Suspense>
  ) : (
    <Home />
  )
}

const root = createRoot(document.getElementById('root')!)
if (new URLSearchParams(location.search).has('demo')) {
  root.render(
    <p role="status" className="pmLoading">
      Opening Playground…
    </p>,
  )
  import('./main').then(({ start }) => start(root)).catch(() => root.render(<Reload />))
} else {
  root.render(<Site />)
}
