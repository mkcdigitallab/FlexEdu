import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Btn } from './Btn.jsx'
import { BrandMark } from './BrandMark.jsx'
import { Icon } from './Icon.jsx'

export function Header() {
  const { isAuthenticated, user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const userName = user?.name || user?.full_name || user?.first_name || 'Utilisateur'

  function closeMenu() {
    setOpen(false)
  }

  return (
    <header
      className={open ? 'header header-menu-open' : 'header'}
      onKeyDown={(event) => {
        if (event.key === 'Escape') closeMenu()
      }}
    >
      <div className="header-wrap">
        <Link to="/" className="logo" aria-label="FlexEdu, accueil" onClick={closeMenu}>
          <BrandMark />
          <span className="brand-name">
            Flex<strong>Edu</strong>
          </span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <nav
          className={open ? 'nav nav-open' : 'nav'}
          id="primary-navigation"
          aria-label="Navigation principale"
        >
          <NavLink to="/courses" onClick={closeMenu}>
            Explorer les cours
          </NavLink>
          {user?.role === 'learner' && (
            <NavLink to="/my-courses" onClick={closeMenu}>
              Mes formations
            </NavLink>
          )}
          {user?.role === 'teacher' && (
            <NavLink to="/teacher" onClick={closeMenu}>
              Espace formateur
            </NavLink>
          )}
          {!isAuthenticated && (
            <NavLink
              className="nav-mobile-only"
              to="/login"
              onClick={closeMenu}
            >
              Connexion
            </NavLink>
          )}
        </nav>
        <div className="head-actions">
          {isAuthenticated ? (
            <>
              <span className="welcome">{userName}</span>
              <button
                className="logout"
                type="button"
                onClick={logout}
                aria-label="Se déconnecter"
                title="Déconnexion"
              >
                <Icon name="logout" />
              </button>
            </>
          ) : (
            <>
              <Link className="sign-in" to="/login">
                Connexion
              </Link>
              <Btn to="/register">
                Commencer <Icon name="arrow" size={16} />
              </Btn>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
