import { NavLink, Outlet, Link } from 'react-router-dom'
import { Orbit, ArrowUpRight, Menu, LogOut, LayoutDashboard, Settings } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../features/auth/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import { LanguageToggle } from '../components/LanguageToggle'
import { useTranslation } from 'react-i18next'
import { PWAUpdatePrompt } from '../components/PWAUpdatePrompt'
export function AppLayout() {
 const [menuOpen,setMenuOpen]=useState(false);const {user,signOut}=useAuth();const {t}=useTranslation()
 const dashboardPath=user?.role==='teacher'?'/teacher':user?.role==='admin'?'/admin':'/dashboard'
 return <div className="app-shell"><a className="skip-link" href="#main">Aller au contenu</a><header className="site-header"><Link to="/" className="brand" aria-label="FlexEdu, accueil"><span className="brand-mark"><Orbit size={22} strokeWidth={1.8}/></span><span>flex<span className="brand-accent">edu</span></span></Link><button className="mobile-menu" aria-label="Ouvrir le menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)}><Menu/></button><nav className={menuOpen?'main-nav is-open':'main-nav'} aria-label="Navigation principale"><NavLink to="/courses" onClick={()=>setMenuOpen(false)} >{t('nav.courses')}</NavLink><a href="/#how-it-works" onClick={()=>setMenuOpen(false)} >{t('nav.how')}</a>{user?<><NavLink to={dashboardPath} onClick={()=>setMenuOpen(false)}><LayoutDashboard size={15}/> Mon espace</NavLink><NavLink to="/settings" onClick={()=>setMenuOpen(false)} aria-label="Paramètres du compte"><Settings size={16}/></NavLink><button className="nav-logout" onClick={()=>{void signOut();setMenuOpen(false)}}><LogOut size={15}/> Déconnexion</button></>:<NavLink to="/login" className="nav-login" onClick={()=>setMenuOpen(false)}>{t('nav.login')} <ArrowUpRight size={15}/></NavLink>}<LanguageToggle/><ThemeToggle/></nav></header><PWAUpdatePrompt/><main id="main"><Outlet/></main><footer className="site-footer"><Link to="/" className="brand"><span className="brand-mark"><Orbit size={19}/></span><span>flex<span className="brand-accent">edu</span></span></Link><p>Apprendre, pratiquer, progresser.</p><span>© {new Date().getFullYear()} FlexEdu</span></footer></div>
}