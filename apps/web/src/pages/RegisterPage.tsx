import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerSchema } from '@marketplace/shared';
import type { Role } from '@marketplace/shared';
import { useAuth } from '../auth/AuthContext';
import { getErrorMessage } from '../api/client';
import { validate, type FieldErrors } from '../lib/validation';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Extract<Role, 'BUYER' | 'SELLER'>>('BUYER');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    const result = validate(registerSchema, { name, email, password, role });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await register(result.data);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Could not register'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-page">
      <div className="form-page__head">
        <h1>Join Market Hall</h1>
        <p>Create an account to buy, or to sell your own goods.</p>
      </div>
      <form className="form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <p className="state state--error" role="alert">
            {serverError}
          </p>
        )}
        <label className="field">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          {errors.name && <small className="field__error">{errors.name}</small>}
        </label>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          {errors.email && <small className="field__error">{errors.email}</small>}
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          {errors.password && <small className="field__error">{errors.password}</small>}
        </label>
        <label className="field">
          <span>Account type</span>
          <select value={role} onChange={(e) => setRole(e.target.value as 'BUYER' | 'SELLER')}>
            <option value="BUYER">Buyer</option>
            <option value="SELLER">Seller</option>
          </select>
          {errors.role && <small className="field__error">{errors.role}</small>}
        </label>
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Creating…' : 'Register'}
        </button>
      </form>
      <p className="form-page__alt">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
