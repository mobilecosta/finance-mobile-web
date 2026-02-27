import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, setAuthToken } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Wallet, TrendingUp, PieChart } from 'lucide-react';

export const Login = ({ setIsAuthenticated }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const response = await axios.post(`${API}${endpoint}`, formData);
      
      setAuthToken(response.data.token);
      setIsAuthenticated(true);
      toast.success(isLogin ? 'Login realizado com sucesso!' : 'Cadastro realizado com sucesso!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar solicitação');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, hsl(40, 20%, 97%) 0%, hsl(168, 10%, 95%) 100%)' }}>
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-12 items-center">
        <div className="space-y-8 animate-fade-in">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center">
                <Wallet className="w-6 h-6 text-primary-foreground" />
              </div>
              <h1 className="text-4xl font-heading font-bold text-primary">ZenWealth</h1>
            </div>
            <h2 className="text-5xl font-heading font-bold text-foreground leading-tight">
              Controle suas finanças com sabedoria
            </h2>
            <p className="text-lg text-muted-foreground">
              Gerencie suas receitas, despesas e investimentos em um só lugar. Simples, organizado e eficiente.
            </p>
          </div>
          
          <div className="grid grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-xl bg-chart-1/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-chart-1" />
              </div>
              <h3 className="font-heading font-semibold">Acompanhamento</h3>
              <p className="text-sm text-muted-foreground">Visualize seu progresso financeiro</p>
            </div>
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-xl bg-chart-2/10 flex items-center justify-center">
                <PieChart className="w-6 h-6 text-chart-2" />
              </div>
              <h3 className="font-heading font-semibold">Relatórios</h3>
              <p className="text-sm text-muted-foreground">Análises detalhadas por categoria</p>
            </div>
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-heading font-semibold">Múltiplas Contas</h3>
              <p className="text-sm text-muted-foreground">Gerencie todas suas contas</p>
            </div>
          </div>
        </div>

        <Card className="rounded-2xl border-border/50 shadow-xl card-hover" data-testid="login-card">
          <CardHeader className="space-y-2">
            <CardTitle className="text-3xl font-heading">{isLogin ? 'Entrar' : 'Criar Conta'}</CardTitle>
            <CardDescription className="text-base">
              {isLogin ? 'Bem-vindo de volta!' : 'Comece a organizar suas finanças hoje'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="name" className="font-medium">Nome</Label>
                  <Input
                    id="name"
                    data-testid="name-input"
                    placeholder="Seu nome completo"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required={!isLogin}
                    className="h-12 rounded-xl"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="font-medium">Email</Label>
                <Input
                  id="email"
                  data-testid="email-input"
                  type="email"
                  placeholder="seu@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="h-12 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="font-medium">Senha</Label>
                <Input
                  id="password"
                  data-testid="password-input"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="h-12 rounded-xl"
                />
              </div>
              <Button
                type="submit"
                data-testid="submit-button"
                disabled={loading}
                className="w-full h-12 rounded-full font-medium text-base shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all active:scale-95"
              >
                {loading ? 'Processando...' : isLogin ? 'Entrar' : 'Criar Conta'}
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  data-testid="toggle-auth-button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  {isLogin ? 'Não tem uma conta? Cadastre-se' : 'Já tem uma conta? Entre'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};