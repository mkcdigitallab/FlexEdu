import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/space-grotesk'
import './lib/i18n'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthContext'
import { router } from './app/router'
import './styles/tokens.css'
import './styles/global.css'
import './styles/afro-futurist.css'
const queryClient=new QueryClient({defaultOptions:{queries:{staleTime:30_000,retry:1,refetchOnWindowFocus:false}}})
async function bootstrap(){
 if(import.meta.env.DEV&&import.meta.env.VITE_API_MODE==='mock'){
  const {worker}=await import('./mocks/browser')
  await worker.start({onUnhandledRequest:'bypass'})
 }
 ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={queryClient}><AuthProvider><RouterProvider router={router}/></AuthProvider></QueryClientProvider></React.StrictMode>)
}
void bootstrap()
