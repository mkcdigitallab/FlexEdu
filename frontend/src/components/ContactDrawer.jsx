import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon.jsx'

const CONTACT_EMAIL =
  import.meta.env.VITE_CONTACT_EMAIL || 'contact@flexedu.com'

export function ContactDrawer() {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef(null)
  const drawerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined

    const trigger = triggerRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.querySelector('button')?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        return
      }

      if (event.key !== 'Tab') return

      const focusable = drawerRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      )
      if (!focusable?.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      trigger?.focus()
    }
  }, [isOpen])

  function submit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const subject = `FlexEdu — ${formData.get('subject')}`
    const body = [
      `Nom : ${formData.get('name')}`,
      `E-mail : ${formData.get('email')}`,
      `Sujet : ${formData.get('subject')}`,
      '',
      formData.get('message'),
    ].join('\n')
    const params = new URLSearchParams({ subject, body })

    window.location.href = `mailto:${CONTACT_EMAIL}?${params.toString()}`
  }

  return (
    <>
      <button
        ref={triggerRef}
        className="footer-contact"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <span className="footer-contact-icon" aria-hidden="true">
          @
        </span>
        <span className="footer-contact-copy">
          <small>Écrivez-nous</small>
          <strong>{CONTACT_EMAIL}</strong>
        </span>
        <span className="footer-contact-arrow" aria-hidden="true">
          ↗
        </span>
      </button>

      {isOpen &&
        createPortal(
          <div
            className="contact-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setIsOpen(false)
            }}
          >
            <section
              ref={drawerRef}
              className="contact-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-drawer-title"
              aria-describedby="contact-drawer-description"
            >
              <button
                className="contact-close"
                type="button"
                aria-label="Fermer le formulaire de contact"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>

              <div className="contact-drawer-kicker">
                <span aria-hidden="true">✳</span>
                <span>FLEXEDU · À VOTRE ÉCOUTE</span>
              </div>
              <h2 id="contact-drawer-title">
                On vous lit.
                <br />
                <em>Racontez-nous.</em>
              </h2>
              <p id="contact-drawer-description">
                Une question, une idée de cours ou besoin d’un coup de main ?
                Écrivez-nous, on préparera votre message.
              </p>

              <form className="contact-form" onSubmit={submit}>
                <div className="contact-form-row">
                  <label className="contact-field" htmlFor="contact-name">
                    Votre nom
                    <input
                      id="contact-name"
                      name="name"
                      autoComplete="name"
                      placeholder="Ex. Awa Diop"
                      required
                    />
                  </label>
                  <label className="contact-field" htmlFor="contact-email">
                    Votre e-mail
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="vous@exemple.com"
                      required
                    />
                  </label>
                </div>

                <label className="contact-field" htmlFor="contact-subject">
                  De quoi souhaitez-vous parler ?
                  <select id="contact-subject" name="subject" defaultValue="Question générale">
                    <option>Question générale</option>
                    <option>Aide sur mon compte</option>
                    <option>Devenir formateur</option>
                    <option>Autre sujet</option>
                  </select>
                </label>

                <label className="contact-field" htmlFor="contact-message">
                  Votre message
                  <textarea
                    id="contact-message"
                    name="message"
                    placeholder="Dites-nous tout…"
                    minLength="10"
                    required
                  />
                </label>

                <button className="btn btn-primary contact-submit" type="submit">
                  Préparer mon e-mail
                  <Icon name="arrow" size={17} />
                </button>
                <small className="contact-disclaimer">
                  Votre messagerie s’ouvrira pour que vous puissiez relire et
                  envoyer le message.
                </small>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </>
  )
}
