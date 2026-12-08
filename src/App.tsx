import { QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { RedirectIfSignedIn } from '@/components/auth/RedirectIfSignedIn'
import { RequireSession } from '@/components/auth/RequireSession'
import { AppFrame } from '@/components/shell/AppFrame'
import { AppShell } from '@/components/shell/AppShell'
import { RouteErrorPage } from '@/components/shell/RouteErrorPage'
import { queryClient } from '@/lib/query-client'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { ProposalPage } from '@/pages/ProposalPage'
import { ProposalsPage } from '@/pages/ProposalsPage'
import { ReviewPage } from '@/pages/ReviewPage'
import { SignUpPage } from '@/pages/SignUpPage'

const router = createBrowserRouter([
  {
    element: <AppFrame />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <RedirectIfSignedIn />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignUpPage /> },
        ],
      },
      {
        element: <RequireSession />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <HomePage /> },
              { path: '/proposals', element: <ProposalsPage /> },
              { path: '/proposals/:id', element: <ProposalPage /> },
              { path: '/proposals/:id/review', element: <ReviewPage /> },
              { path: '/profile', element: <ProfilePage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

export default App
