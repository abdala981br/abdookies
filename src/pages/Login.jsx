import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/admin/catalog'); // Redireciona pro catálogo ao logar
    } catch (err) {
      console.error(err);
      setError('Credenciais inválidas. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-brand-light dark:bg-brand-dark/20 text-brand-dark dark:text-brand flex items-center justify-center rounded-full mb-4">
            <Lock size={32} />
          </div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white">Admin Abdookies</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Acesse o painel de controle</p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input 
            label="E-mail" 
            type="email" 
            required 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            placeholder="admin@abdookies.com"
          />
          <Input 
            label="Senha" 
            type="password" 
            required 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••"
          />
          
          {error && <div className="text-red-500 text-sm text-center font-medium">{error}</div>}

          <Button type="submit" variant="primary" className="mt-2 w-full" disabled={isLoading}>
            {isLoading ? 'Entrando...' : 'Entrar no Sistema'}
          </Button>
        </form>
      </Card>
    </div>
  );
};
