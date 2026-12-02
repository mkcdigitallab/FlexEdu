import { Moon, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { usePreferences } from '../lib/state/preferences'
export function ThemeToggle(){
 const {theme,setTheme}=usePreferences()
 useEffect(()=>{document.documentElement.dataset.theme=theme},[theme])
 const next=theme==='dark'?'light':'dark'
 return <button className="theme-toggle" type="button" onClick={()=>setTheme(next)} aria-label={theme==='dark'?'Activer le thème clair':'Activer le thème sombre'} title={theme==='dark'?'Thème clair':'Thème sombre'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button>
}