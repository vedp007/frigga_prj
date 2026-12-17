/** Label + input + inline error message, with the accessibility attributes wired up. */
export default function FormField({ label, name, error, as = 'input', children, ...props }) {
  const Control = as;
  const errorId = error ? `${name}-error` : undefined;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <Control id={name} name={name} aria-invalid={Boolean(error)} aria-describedby={errorId} {...props}>
        {children}
      </Control>
      {error && (
        <small id={errorId} className="field-error">
          {error}
        </small>
      )}
    </div>
  );
}
