import { NavLink, Outlet } from 'react-router-dom'
import { Orbit, ArrowUpRight, Menu } from 'lucide-react'
import { useState } from 'react'

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Aller au contenu</a>
      <header className="site-header">
        <NavLink to="/" className="brand" aria-label="FlexEdu, accueil">
          <span className="brand-mark"><Orbit size={22} strokeWidth={1.8} /></span>
          <span>flex<span className="brand-accent">edu</span></span>
        </NavLink>
        <button className="mobile-menu" aria-label="Ouvrir le menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Menu /></button>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navigation principale">
          <NavLink to="/courses" onClick={() => setMenuOpen(false)}>Explorer les cours</NavLink>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>Comment ça marche</a>
          <NavLink to="/login" className="nav-login" onClick={() => setMenuOpen(false)}>Connexion <ArrowUpRight size={15} /></NavLink>
        </nav>
      </header>
      <main id="main"><Outlet /></main>
      <footer className="site-footer">
        <NavLink to="/" className="brand"><span className="brand-mark"><Orbit size={19} /></span><span>flex<span className="brand-accent">edu</span></span></NavLink>
        <p>Apprendre, pratiquer, progresser.</p>
        <span>© {new Date().getFullYear()} FlexEdu</span>
      </footer>
    </div>
  )
}