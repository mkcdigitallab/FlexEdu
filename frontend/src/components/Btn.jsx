import { Link } from 'react-router-dom'

export function Btn({
  to,
  children,
  kind = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  const classes = ['btn', `btn-${kind}`, className].filter(Boolean).join(' ')

  if (to) {
    return (
      <Link className={classes} to={to} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button className={classes} type={type} {...props}>
      {children}
    </button>
  )
}
