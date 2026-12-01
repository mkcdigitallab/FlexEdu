import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { Btn } from './Btn.jsx'
import { BrandMark } from './BrandMark.jsx'
import { Icon } from './Icon.jsx'

export function Header() {
  const { isAuthenticated, user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const userName = user?.name || user?.full_name || user?.first_name || 'Mon compte'

  function closeMenu() {
    setOpen(false)
  }

  return (
    <header className={open ? 'header header-menu-open' : 'header'}>
      <div className="header-wrap">
        <Link to="/" className="logo" aria-label="FlexEdu — Accueil" onClick={closeMenu}>
          <BrandMark />
          <span className="brand-name">Flex<strong>Edu</strong></span>
        </Link>

        <button
          className="menu-toggle"
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>

        <nav className={open ? 'nav nav-open' : 'nav'} id="primary-navigation" aria-label="Navigation principale">
          <NavLink to="/courses" onClick={closeMenu}>Formations</NavLink>
          {user?.role === 'learner' && <NavLink to="/my-courses" onClick={closeMenu}>Mon apprentissage</NavLink>}
          {user?.role === 'teacher' && <NavLink to="/teacher" onClick={closeMenu}>Espace formateur</NavLink>}
          {isAuthenticated && <NavLink to="/live" onClick={closeMenu}>Sessions en direct</NavLink>}
          {!isAuthenticated && <NavLink className="nav-mobile-only" to="/login" onClick={closeMenu}>Connexion</NavLink>}
        </nav>

        <div className="head-actions">
          {isAuthenticated ? (
            <>
              <span className="welcome">{userName}</span>
              <button className="logout" type="button" onClick={logout} aria-label="Se déconnecter" title="Se déconnecter">
                <Icon name="logout" />
              </button>
            </>
          ) : (
            <>
              <Link className="sign-in" to="/login" onClick={closeMenu}>Connexion</Link>
              <Btn to="/register" className="btn-motion" onClick={closeMenu}>Créer un compte <Icon name="arrow" size={15} /></Btn>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
