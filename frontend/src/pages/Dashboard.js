import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Wallet, CreditCard } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const COLORS = ['hsl(168, 35%, 27%)', 'hsl(36, 51%, 67%)', 'hsl(14, 77%, 61%)', 'hsl(173, 58%, 39%)', 'hsl(43, 74%, 66%)'];

export const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [summaryRes, monthlyRes, categoryRes] = await Promise.all([
        axios.get(`${API}/dashboard/summary`),
        axios.get(`${API}/reports/monthly?months=6`),
        axios.get(`${API}/reports/by-category`)
      ]);
      setSummary(summaryRes.data);
      setMonthlyData(monthlyRes.data.data);
      setCategoryData(categoryRes.data.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-lg text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  return (
    <div className="space-y-8 animate-fade-in" data-testid="dashboard">
      <div>
        <h1 className="text-4xl font-heading font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Visão geral das suas finanças</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="total-balance-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Saldo Total</CardTitle>
            <Wallet className="w-5 h-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold tabular-nums" data-testid="total-balance">{formatCurrency(summary?.total_balance || 0)}</div>
            <p className="text-xs text-muted-foreground mt-2">{summary?.accounts_count || 0} contas</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="month-income-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Receitas do Mês</CardTitle>
            <TrendingUp className="w-5 h-5 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold text-chart-1 tabular-nums" data-testid="month-income">{formatCurrency(summary?.month_income || 0)}</div>
            <p className="text-xs text-muted-foreground mt-2">Entradas</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="month-expenses-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Despesas do Mês</CardTitle>
            <TrendingDown className="w-5 h-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold text-accent tabular-nums" data-testid="month-expenses">{formatCurrency(summary?.month_expenses || 0)}</div>
            <p className="text-xs text-muted-foreground mt-2">Saídas</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="balance-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Balanço do Mês</CardTitle>
            <CreditCard className="w-5 h-5 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-heading font-bold tabular-nums ${(summary?.month_income - summary?.month_expenses) >= 0 ? 'text-chart-1' : 'text-accent'}`} data-testid="month-balance">
              {formatCurrency((summary?.month_income || 0) - (summary?.month_expenses || 0))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Diferença</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="monthly-chart-card">
          <CardHeader>
            <CardTitle className="text-xl font-heading">Receitas vs Despesas (6 meses)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px'
                  }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Bar dataKey="income" name="Receitas" fill="hsl(var(--chart-1))" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expenses" name="Despesas" fill="hsl(var(--chart-3))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="category-chart-card">
          <CardHeader>
            <CardTitle className="text-xl font-heading">Despesas por Categoria (Mês Atual)</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.filter(c => c.type === 'expense').length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData.filter(c => c.type === 'expense')}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => entry.category}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="total"
                  >
                    {categoryData.filter(c => c.type === 'expense').map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Nenhuma despesa registrada neste mês
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="recent-transactions-card">
        <CardHeader>
          <CardTitle className="text-xl font-heading">Transações Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          {summary?.recent_transactions?.length > 0 ? (
            <div className="space-y-4">
              {summary.recent_transactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors" data-testid={`transaction-${transaction.id}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      transaction.type === 'income' ? 'bg-chart-1/10' : 'bg-accent/10'
                    }`}>
                      {transaction.type === 'income' ? (
                        <TrendingUp className="w-5 h-5 text-chart-1" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-accent" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium">{transaction.category}</div>
                      <div className="text-sm text-muted-foreground">
                        {transaction.description || 'Sem descrição'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-heading font-semibold tabular-nums ${
                      transaction.type === 'income' ? 'text-chart-1' : 'text-accent'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(transaction.date), 'dd MMM', { locale: ptBR })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              Nenhuma transação encontrada
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};