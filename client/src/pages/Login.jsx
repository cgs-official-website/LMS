import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { api } from '../api.js';

export default function Login() {
    const { login } = useAuth();
    const nav = useNavigate();
    const toast = useToast();
    const [f, setF] = useState({ email: '', password: '' });

    const submit = async e => {
        e.preventDefault();
        try {
            await login(f.email, f.password);
            const { user } = await api('/auth/me');
            nav(user.role === 'instructor' ? '/instructor' : '/my-learning');
        } catch (err) { toast(err.message, true); }
    };

    return (
        <form className="card form-narrow" onSubmit={submit}>
            <h1>Login</h1>
            <label>Email</label>
            <input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required />
            <label>Password</label>
            <input type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required />
            <p><button>Login</button></p>
            <p className="muted">New here? <Link to="/register">Create an account</Link></p>
        </form>
    );
} 