import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Boxes, ShieldCheck, BarChart3, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { ThemeToggle } from '../context/Theme';
import { useAuth } from '../context/Auth';
import { errorMessage } from '../api/client';

export default function Login() {
    const { login, user } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [visible, setVisible] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await login(email.trim(), password);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    if (user) return <Navigate to="/" replace />;

    return (
        <div className="login login-v41">
            <section className="login-brand">
                <div className="login-brand-inner">
                    <div className="login-logo"><Boxes size={32} /> StockFlow</div>
                    <span className="login-kicker">INVENTORY INTELLIGENCE</span>
                    <h1>Clarity in every stock movement.</h1>
                    <p>One workspace for inventory, operations and your team.</p>
                    <div className="login-feature"><BarChart3 /> Real-time inventory insights</div>
                    <div className="login-feature"><ShieldCheck /> Role-based workspace access</div>
                </div>
            </section>
            <div className="login-side">
                <form className="panel login-form" onSubmit={submit}>
                    <div className="page-head"><span className="login-kicker">YOUR WORKSPACE</span><ThemeToggle /></div>
                    <h2>Welcome back</h2>
                    <p>Sign in with your StockFlow account.</p>
                    <label>Email address<input type="email" required autoComplete="username" placeholder="you@company.tn" value={email} onChange={e => setEmail(e.target.value)} /></label>
                    <label>Password<span className="password-field"><input type={visible ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /><button type="button" className="secondary" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
                    {error && <p className="error" role="alert">{error}</p>}
                    <button className="login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={18} /></button>
                    <small>Access is assigned by your administrator.</small>
                </form>
            </div>
        </div>
    );
}