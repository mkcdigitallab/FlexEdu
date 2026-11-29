import { Link } from 'react-router-dom'

export function Btn({ to, children, kind = 'primary', type = 'button', ...props }) {
  if (to) {
    return (
      <Link className={`btn btn-${kind}`} to={to} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button className={`btn btn-${kind}`} type={type} {...props}>
      {children}
    </button>
  )
}
