import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

/** Shared login / register page - the two forms differ only by the name field and the API call. */
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate(location.state?.from?.pathname ?? '/', { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <h1 className="brand-lg">ApplyTrack</h1>
        <p className="muted">Keep every job application, interview and follow-up in one place.</p>
        <h2>{isRegister ? 'Create your account' : 'Log in'}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <Alert>{formError}</Alert>
          {isRegister && (
            <FormField label="Name" name="name" value={values.name} onChange={handleChange} error={errors.name} autoComplete="name" required />
          )}
          <FormField label="Email" name="email" type="email" value={values.email} onChange={handleChange} error={errors.email} autoComplete="email" required />
          <FormField
            label="Password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
          />
          {isRegister && <small className="muted hint">At least 8 characters, with a letter and a number.</small>}
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="muted switch">
          {isRegister ? (
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>New here? <Link to="/register">Create an account</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
