export function Field({ label, error, ...props }) {
  return (
    <label className="field">
      {label}
      <input {...props} required />
      {error && (
        <small className="field-error">
          {Array.isArray(error) ? error[0] : error}
        </small>
      )}
    </label>
  )
}
