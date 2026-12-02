import { NavLink, Outlet, Link } from 'react-router-dom'
import { Orbit, ArrowUpRight, Menu, LogOut, LayoutDashboard, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../features/auth/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import { LanguageToggle } from '../components/LanguageToggle'
import { useTranslation } from 'react-i18next'
import { PWAUpdatePrompt } from '../components/PWAUpdatePrompt'

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, signOut } = useAuth()
  const { t } = useTranslation()
  const dashboardPath = user?.role === 'teacher'
    ? '/teacher'
    : user?.role === 'admin'
      ? '/admin'
      : '/dashboard'

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="app-shell app-shell-afro">
      <a className="skip-link" href="#main">Aller au contenu</a>
      <header className="site-header site-header-glass">
        <Link to="/" className="brand" aria-label="FlexEdu, accueil" onClick={closeMenu}>
          <span className="brand-mark"><Orbit size={22} strokeWidth={1.8} /></span>
          <span>flex<span className="brand-accent">edu</span><span className="brand-spark">✳</span></span>
        </Link>

        <div className="header-context" aria-hidden="true">
          <span className="header-context-dot" />
          <span>LE SAVOIR EN MOUVEMENT</span>
        </div>

        <button
          className="mobile-menu"
          type="button"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Menu size={20} />
        </button>

        <nav
          id="primary-navigation"
          className={menuOpen ? 'main-nav is-open' : 'main-nav'}
          aria-label="Navigation principale"
        >
          <NavLink to="/courses" onClick={closeMenu}>{t('nav.courses')}</NavLink>
          <a href="/#how-it-works" onClick={closeMenu}>{t('nav.how')}</a>
          {user ? (
            <>
              <NavLink to={dashboardPath} onClick={closeMenu} className="nav-workspace">
                <LayoutDashboard size={15} /> Mon espace
              </NavLink>
              <NavLink to="/settings" onClick={closeMenu} aria-label="Paramètres du compte">
                <Settings size={16} />
              </NavLink>
              <button
                className="nav-logout"
                type="button"
                onClick={() => {
                  void signOut()
                  closeMenu()
                }}
              >
                <LogOut size={15} /> Déconnexion
              </button>
            </>
          ) : (
            <NavLink to="/login" className="nav-login" onClick={closeMenu}>
              {t('nav.login')} <ArrowUpRight size={15} />
            </NavLink>
          )}
          <LanguageToggle />
          <ThemeToggle />
        </nav>
      </header>

      <PWAUpdatePrompt />
      <main id="main"><Outlet /></main>

      <footer className="site-footer">
        <Link to="/" className="brand" aria-label="FlexEdu, accueil">
          <span className="brand-mark"><Orbit size={19} /></span>
          <span>flex<span className="brand-accent">edu</span></span>
        </Link>
        <p><Sparkles size={13} /> Apprendre, pratiquer, progresser.</p>
        <span>© {new Date().getFullYear()} FlexEdu</span>
      </footer>
    </div>
  )
}
