import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { TrendingUp, TrendingDown, PieChart as PieChartIcon } from 'lucide-react';

const COLORS = ['hsl(168, 35%, 27%)', 'hsl(36, 51%, 67%)', 'hsl(14, 77%, 61%)', 'hsl(173, 58%, 39%)', 'hsl(43, 74%, 66%)', 'hsl(280, 65%, 60%)', 'hsl(220, 70%, 50%)'];

export const Reports = () => {
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const [monthlyRes, categoryRes] = await Promise.all([
        axios.get(`${API}/reports/monthly?months=12`),
        axios.get(`${API}/reports/by-category`)
      ]);
      setMonthlyData(monthlyRes.data.data);
      setCategoryData(categoryRes.data.data);
    } catch (error) {
      console.error('Erro ao carregar relatórios:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const expenseCategories = categoryData.filter(c => c.type === 'expense');
  const incomeCategories = categoryData.filter(c => c.type === 'income');

  const totalExpenses = expenseCategories.reduce((sum, cat) => sum + cat.total, 0);
  const totalIncome = incomeCategories.reduce((sum, cat) => sum + cat.total, 0);

  if (loading) {
    return <div className="flex items-center justify-center h-96"><div className="text-lg text-muted-foreground">Carregando...</div></div>;
  }

  return (
    <div className="space-y-8 animate-fade-in" data-testid="reports-page">
      <div>
        <h1 className="text-4xl font-heading font-bold text-foreground">Relatórios</h1>
        <p className="text-muted-foreground mt-2">Análise detalhada das suas finanças</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="total-income-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Receitas (Mês Atual)</CardTitle>
            <TrendingUp className="w-5 h-5 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold text-chart-1 tabular-nums" data-testid="total-income">{formatCurrency(totalIncome)}</div>
            <p className="text-xs text-muted-foreground mt-2">{incomeCategories.length} categorias</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="total-expenses-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Despesas (Mês Atual)</CardTitle>
            <TrendingDown className="w-5 h-5 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-heading font-bold text-accent tabular-nums" data-testid="total-expenses">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-muted-foreground mt-2">{expenseCategories.length} categorias</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid="net-balance-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Saldo Líquido</CardTitle>
            <PieChartIcon className="w-5 h-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-heading font-bold tabular-nums ${(totalIncome - totalExpenses) >= 0 ? 'text-chart-1' : 'text-accent'}`} data-testid="net-balance">
              {formatCurrency(totalIncome - totalExpenses)}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Mês atual</p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="monthly-trend-card">
        <CardHeader>
          <CardTitle className="text-2xl font-heading">Tendência Mensal (12 meses)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={monthlyData}>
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
              <Legend />
              <Line type="monotone" dataKey="income" name="Receitas" stroke="hsl(var(--chart-1))" strokeWidth={3} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="expenses" name="Despesas" stroke="hsl(var(--chart-3))" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="monthly-comparison-card">
        <CardHeader>
          <CardTitle className="text-2xl font-heading">Comparação Mensal</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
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
              <Legend />
              <Bar dataKey="income" name="Receitas" fill="hsl(var(--chart-1))" radius={[8, 8, 0, 0]} />
              <Bar dataKey="expenses" name="Despesas" fill="hsl(var(--chart-3))" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="expense-categories-card">
          <CardHeader>
            <CardTitle className="text-2xl font-heading">Despesas por Categoria</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseCategories.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={expenseCategories}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.category}: ${((entry.total / totalExpenses) * 100).toFixed(1)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="total"
                    >
                      {expenseCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-6">
                  {expenseCategories.map((cat, index) => (
                    <div key={cat.category} className="flex items-center justify-between p-3 rounded-xl bg-muted/30" data-testid={`expense-cat-${cat.category}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="font-medium">{cat.category}</span>
                      </div>
                      <div className="font-heading font-semibold tabular-nums">{formatCurrency(cat.total)}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Nenhuma despesa registrada
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/50 shadow-sm" data-testid="income-categories-card">
          <CardHeader>
            <CardTitle className="text-2xl font-heading">Receitas por Categoria</CardTitle>
          </CardHeader>
          <CardContent>
            {incomeCategories.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={incomeCategories}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.category}: ${((entry.total / totalIncome) * 100).toFixed(1)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="total"
                    >
                      {incomeCategories.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-6">
                  {incomeCategories.map((cat, index) => (
                    <div key={cat.category} className="flex items-center justify-between p-3 rounded-xl bg-muted/30" data-testid={`income-cat-${cat.category}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="font-medium">{cat.category}</span>
                      </div>
                      <div className="font-heading font-semibold tabular-nums">{formatCurrency(cat.total)}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Nenhuma receita registrada
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};