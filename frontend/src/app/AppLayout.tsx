import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { Orbit, ArrowUpRight, Menu, LogOut, LayoutDashboard, Settings, BookOpen, RadioTower, Award, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../features/auth/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import { LanguageToggle } from '../components/LanguageToggle'
import { useTranslation } from 'react-i18next'
import { PWAUpdatePrompt } from '../components/PWAUpdatePrompt'

type WorkspaceItem = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }
const learnerItems: WorkspaceItem[] = [
  { to: '/dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true },
  { to: '/my-courses', label: 'Mes cours', icon: BookOpen },
  { to: '/certificates', label: 'Certificats', icon: Award },
  { to: '/settings', label: 'Mon profil', icon: Settings },
]
const teacherItems: WorkspaceItem[] = [
  { to: '/teacher', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true },
  { to: '/teacher/courses/new', label: 'Créer un cours', icon: BookOpen },
  { to: '/teacher/lives', label: 'Classes en direct', icon: RadioTower },
]
const adminItems: WorkspaceItem[] = [
  { to: '/admin', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true },
]

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, signOut } = useAuth()
  const { t } = useTranslation()
  const location = useLocation()
  const dashboardPath = user?.role === 'teacher'
    ? '/teacher'
    : user?.role === 'admin'
      ? '/admin'
      : '/dashboard'
  const isTeacherArea = location.pathname.startsWith('/teacher')
  const isAdminArea = location.pathname.startsWith('/admin')
  const isLearnerArea = ['/dashboard', '/my-courses', '/learn', '/quizzes', '/certificates', '/settings', '/live'].some(path => location.pathname.startsWith(path))
  const showWorkspace = Boolean(user) && (isTeacherArea || isAdminArea || isLearnerArea)
  const workspaceTitle = isAdminArea ? 'Administration' : isTeacherArea ? 'Espace enseignant' : 'Espace apprenant'
  const workspaceItems = isAdminArea ? adminItems : isTeacherArea ? teacherItems : learnerItems

  function closeMenu() { setMenuOpen(false) }

  return (
    <div className={`app-shell app-shell-afro ${showWorkspace ? 'app-shell-workspace' : 'app-shell-public'}`}>
      <a className="skip-link" href="#main">Aller au contenu</a>
      <header className="site-header site-header-glass">
        <Link to="/" className="brand" aria-label="FlexEdu, accueil" onClick={closeMenu}>
          <span className="brand-mark"><Orbit size={21} strokeWidth={1.5} /></span>
          <span>FlexEdu</span>
        </Link>
        <div className="header-context" aria-hidden="true"><span className="header-context-dot" /><span>LE SAVOIR EN MOUVEMENT</span></div>
        <button className="mobile-menu" type="button" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={20} strokeWidth={1.5}/> : <Menu size={20} strokeWidth={1.5}/>}
        </button>
        <nav id="primary-navigation" className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Navigation principale">
          <NavLink to="/courses" onClick={closeMenu}>{t('nav.courses')}</NavLink>
          <a href="/#how-it-works" onClick={closeMenu}>{t('nav.how')}</a>
          {user ? <>
            <NavLink to={dashboardPath} onClick={closeMenu} className="nav-workspace"><LayoutDashboard size={15} strokeWidth={1.5}/> Mon espace</NavLink>
            <NavLink to="/settings" onClick={closeMenu} aria-label="Paramètres du compte"><Settings size={16} strokeWidth={1.5}/></NavLink>
            <button className="nav-logout" type="button" onClick={() => { void signOut(); closeMenu() }}><LogOut size={15} strokeWidth={1.5}/> Déconnexion</button>
          </> : <NavLink to="/login" className="nav-login" onClick={closeMenu}>Connexion <ArrowUpRight size={15} strokeWidth={1.5}/></NavLink>}
          <LanguageToggle/><ThemeToggle/>
        </nav>
      </header>
      <PWAUpdatePrompt />
      <div className={showWorkspace ? 'workspace-layout' : 'public-layout'}>
        {showWorkspace && <aside className="workspace-sidebar" aria-label={workspaceTitle}>
          <div className="sidebar-heading"><span className="sidebar-overline">MON ESPACE</span><strong>{workspaceTitle}</strong></div>
          <nav className="sidebar-nav" aria-label="Navigation de l’espace">
            {workspaceItems.map(({to,label,icon:Icon,end}) => <NavLink key={to} to={to} end={end} className={({isActive})=>isActive?'sidebar-link active':'sidebar-link'}><Icon size={17} strokeWidth={1.5}/><span>{label}</span></NavLink>)}
          </nav>
          <div className="sidebar-bottom"><span className="sidebar-avatar">{user?.name?.slice(0,1).toUpperCase() || 'F'}</span><span className="sidebar-user"><strong>{user?.name || 'FlexEdu'}</strong><small>{user?.role === 'admin' ? 'Administrateur' : user?.role === 'teacher' ? 'Enseignant' : 'Apprenant'}</small></span></div>
        </aside>}
        <main id="main" className={showWorkspace ? 'workspace-main' : 'public-main'}><Outlet /></main>
      </div>
      <footer className="site-footer">
        <Link to="/" className="brand" aria-label="FlexEdu, accueil"><span className="brand-mark"><Orbit size={18} strokeWidth={1.5}/></span><span>FlexEdu</span></Link>
        <p>Apprendre, pratiquer, progresser.</p><span>© {new Date().getFullYear()} FlexEdu</span>
      </footer>
    </div>
  )
}
