import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Wallet, Trash2, Edit } from 'lucide-react';

export const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'checking',
    balance: '0',
    currency: 'BRL'
  });

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      const response = await axios.get(`${API}/accounts`);
      setAccounts(response.data);
    } catch (error) {
      toast.error('Erro ao carregar contas');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const dataToSend = {
        ...formData,
        balance: parseFloat(formData.balance)
      };
      await axios.post(`${API}/accounts`, dataToSend);
      toast.success('Conta criada com sucesso!');
      setOpen(false);
      setFormData({ name: '', type: 'checking', balance: '0', currency: 'BRL' });
      loadAccounts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar conta');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deseja realmente excluir esta conta?')) return;
    try {
      await axios.delete(`${API}/accounts/${id}`);
      toast.success('Conta excluída com sucesso!');
      loadAccounts();
    } catch (error) {
      toast.error('Erro ao excluir conta');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getAccountTypeLabel = (type) => {
    const types = {
      checking: 'Conta Corrente',
      savings: 'Poupança',
      investment: 'Investimento',
      cash: 'Dinheiro',
      credit: 'Cartão de Crédito',
      other: 'Outro'
    };
    return types[type] || type;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96"><div className="text-lg text-muted-foreground">Carregando...</div></div>;
  }

  return (
    <div className="space-y-8 animate-fade-in" data-testid="accounts-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-heading font-bold text-foreground">Contas</h1>
          <p className="text-muted-foreground mt-2">Gerencie suas contas e carteiras</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full shadow-lg shadow-primary/20 hover:shadow-xl transition-all active:scale-95" data-testid="add-account-button">
              <Plus className="w-5 h-5 mr-2" />
              Nova Conta
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl" data-testid="account-dialog">
            <DialogHeader>
              <DialogTitle className="text-2xl font-heading">Nova Conta</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nome da Conta</Label>
                <Input
                  placeholder="Ex: Banco Principal"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="rounded-xl"
                  data-testid="account-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger className="rounded-xl" data-testid="account-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checking">Conta Corrente</SelectItem>
                    <SelectItem value="savings">Poupança</SelectItem>
                    <SelectItem value="investment">Investimento</SelectItem>
                    <SelectItem value="cash">Dinheiro</SelectItem>
                    <SelectItem value="credit">Cartão de Crédito</SelectItem>
                    <SelectItem value="other">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Saldo Inicial</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.balance}
                  onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                  required
                  className="rounded-xl"
                  data-testid="account-balance-input"
                />
              </div>
              <Button type="submit" className="w-full rounded-full" data-testid="submit-account-button">
                Criar Conta
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {accounts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts.map((account) => (
            <Card
              key={account.id}
              className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-all card-hover group"
              data-testid={`account-card-${account.id}`}
            >
              <CardHeader className="flex flex-row items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-heading">{account.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{getAccountTypeLabel(account.type)}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Saldo</p>
                    <p className={`text-3xl font-heading font-bold tabular-nums ${
                      account.balance >= 0 ? 'text-chart-1' : 'text-accent'
                    }`} data-testid={`account-balance-${account.id}`}>
                      {formatCurrency(account.balance)}
                    </p>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(account.id)}
                      className="flex-1 rounded-xl hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                      data-testid={`delete-account-${account.id}`}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="rounded-2xl border-border/50 shadow-sm">
          <CardContent className="text-center py-12">
            <Wallet className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg text-muted-foreground mb-2">Nenhuma conta cadastrada</p>
            <p className="text-sm text-muted-foreground">Crie sua primeira conta para começar!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};