import { MotionProvider } from '@frontend/contexts/MotionProvider'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from 'react-error-boundary'
import { ApiProvider } from './contexts/ApiProvider'
import { ErrorPage } from './routes/Error'
import Home from './routes/Home'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')
createRoot(root).render(
  <StrictMode>
    <MotionProvider>
      <ApiProvider>
        <ErrorBoundary FallbackComponent={ErrorPage}>
          <Home />
        </ErrorBoundary>
      </ApiProvider>
    </MotionProvider>
  </StrictMode>
)
