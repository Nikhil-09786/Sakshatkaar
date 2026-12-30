import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import axiosClient, { getErrorMessage } from '../api/axiosClient';
import Icon from '../components/Icon';
import Notice from '../components/Notice';
import { useServerWake } from '../hooks/useServerWake';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({ fullName: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [params] = useSearchParams();
    const isWaking = useServerWake();
    const navigate = useNavigate();

    if (localStorage.getItem('token') && !isLoading) return <Navigate to="/dashboard" replace />;

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        const { fullName, email, password } = form;
        try {
            const { data } = isLogin
                ? await axiosClient.post('/login', { email, password })
                : await axiosClient.post('/create-account', { fullName, email, password });
            localStorage.setItem('token', data.accessToken);
            localStorage.setItem('user', JSON.stringify(data.user));
            navigate('/dashboard');
        } catch (err) {
            setError(getErrorMessage(err));
            setIsLoading(false);
        }
    };

    return (
        <main className="min-h-dvh bg-slate-50 px-4 py-10 text-slate-800 sm:px-6 lg:flex lg:items-center lg:py-16">
            <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
                <div>
                    <p className="flex items-center gap-2.5 text-xl font-bold text-slate-900">
                        <Icon name="chat" className="h-7 w-7 text-blue-600" />
                        Sakshatkaar
                        <span lang="hi" className="font-normal text-slate-500">साक्षात्कार</span>
                    </p>
                    <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">Practise the interview before the interview.</h1>
                    <p className="mt-5 max-w-prose text-lg leading-relaxed text-slate-700">
                        An AI interviewer asks you questions out loud and follows up on your answers. Afterwards you see which answers lost you marks, and what a stronger one sounds like.
                    </p>
                    <Link to="/sample" className="btn-secondary mt-7">See a sample report</Link>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                    <h2 className="text-2xl font-bold text-slate-900">{isLogin ? 'Log in' : 'Create your account'}</h2>
                    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                        {params.get('expired') && !error && <Notice type="info">Your login ran out. Log in again to continue.</Notice>}
                        {isWaking && <Notice type="info">The server is starting. This can take up to a minute.</Notice>}
                        {!isLogin && (
                            <label className="block">
                                <span className="mb-1.5 block font-semibold">Name</span>
                                <input name="fullName" value={form.fullName} onChange={handleChange} required maxLength={80} autoComplete="name" className="field" />
                            </label>
                        )}
                        <label className="block">
                            <span className="mb-1.5 block font-semibold">Email</span>
                            <input type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" className="field" />
                        </label>
                        <label className="block">
                            <span className="mb-1.5 block font-semibold">Password</span>
                            <input type="password" name="password" value={form.password} onChange={handleChange} required minLength={isLogin ? undefined : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} className="field" />
                            {!isLogin && <span className="mt-1.5 block text-sm text-slate-600">At least 8 characters.</span>}
                        </label>
                        {error && <Notice>{error}</Notice>}
                        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
                            {isLoading ? 'One moment…' : isLogin ? 'Log in' : 'Create account'}
                        </button>
                    </form>
                    <p className="mt-6 text-slate-700">
                        {isLogin ? 'New here? ' : 'Already have an account? '}
                        <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} className="font-semibold text-blue-700 hover:underline">
                            {isLogin ? 'Create an account' : 'Log in'}
                        </button>
                    </p>
                </div>
            </div>
        </main>
    );
}
