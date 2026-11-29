import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark.jsx'
import { ContactDrawer } from './ContactDrawer.jsx'

const socialLinks = [
  {
    label: 'Instagram',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle className="social-dot" cx="17.5" cy="6.5" r=".75" />
      </svg>
    ),
    href: import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com',
  },
  {
    label: 'LinkedIn',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
    href: import.meta.env.VITE_LINKEDIN_URL || 'https://linkedin.com',
  },
  {
    label: 'YouTube',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="3" y="5" width="18" height="14" rx="4" />
        <path d="m10 9 5 3-5 3z" />
      </svg>
    ),
    href: import.meta.env.VITE_YOUTUBE_URL || 'https://youtube.com',
  },
]

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-shell">
        <section className="site-footer-cta" aria-labelledby="footer-contact-title">
          <div className="site-footer-cta-copy">
            <span>FLEXEDU · RESTONS EN CONTACT</span>
            <h2 id="footer-contact-title">
              Un projet en tête ? <em>Parlons-en.</em>
            </h2>
            <p>
              Une question sur un parcours ou envie de contribuer ? Notre équipe
              est là pour vous répondre.
            </p>
          </div>
          <ContactDrawer />
        </section>

        <div className="site-footer-main">
          <section className="site-footer-brand">
            <Link to="/" className="logo" aria-label="FlexEdu, accueil">
              <BrandMark />
              <span className="brand-name">
                Flex<strong>Edu</strong>
              </span>
            </Link>
            <p>Apprendre, pratiquer, progresser.</p>
            <small>
              Des parcours concrets pour faire grandir les compétences qui
              comptent.
            </small>
          </section>

          <nav className="site-footer-column" aria-label="Explorer FlexEdu">
            <h2>Découvrir</h2>
            <Link to="/">Accueil</Link>
            <Link to="/courses">Catalogue des cours</Link>
          </nav>

          <nav className="site-footer-column" aria-label="Votre compte">
            <h2>Votre compte</h2>
            <Link to="/login">Se connecter</Link>
            <Link to="/register">Créer un compte</Link>
          </nav>

          <section className="site-footer-column site-footer-social">
            <h2>Suivez FlexEdu</h2>
            <p>Les idées et les nouveautés de la communauté.</p>
            <div className="site-footer-socials">
              {socialLinks.map(({ label, icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`FlexEdu sur ${label}`}
                  title={label}
                >
                  {icon}
                </a>
              ))}
            </div>
          </section>
        </div>

        <div className="site-footer-bottom">
          <small>© {new Date().getFullYear()} FlexEdu. Tous droits réservés.</small>
          <Link to="/courses">Apprendre autrement, ensemble.</Link>
        </div>
      </div>
    </footer>
  )
}
