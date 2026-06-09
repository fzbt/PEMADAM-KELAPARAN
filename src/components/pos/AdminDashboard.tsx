'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, ShoppingCart, Package, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { dashboardApi } from '@/lib/api';
import { formatRupiah } from '@/lib/api';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from 'recharts';

interface AdminData {
  totalSales: number;
  totalTransactions: number;
  totalProducts: number;
  lowStockProducts: { id: string; name: string; stock: number }[];
  todaySales: number;
  todayTransactions: number;
  dailySales: { date: string; total: number; count: number }[];
}

const chartConfig = {
  total: {
    label: 'Penjualan',
    color: 'var(--color-chart-1)',
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function AdminDashboard() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await dashboardApi.admin();
        if (result.error) {
          console.error(result.error);
        } else {
          setData(result);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const stats = [
    {
      title: 'Total Penjualan',
      value: data ? formatRupiah(data.totalSales) : '-',
      icon: <DollarSign className="h-5 w-5" />,
      description: `Hari ini: ${data ? formatRupiah(data.todaySales) : '-'}`,
      color: 'from-orange-400 to-amber-500',
      textColor: 'text-white',
    },
    {
      title: 'Jumlah Transaksi',
      value: data?.totalTransactions?.toString() ?? '-',
      icon: <ShoppingCart className="h-5 w-5" />,
      description: `Hari ini: ${data?.todayTransactions ?? '-'}`,
      color: 'from-amber-400 to-yellow-500',
      textColor: 'text-white',
    },
    {
      title: 'Total Produk',
      value: data?.totalProducts?.toString() ?? '-',
      icon: <Package className="h-5 w-5" />,
      description: 'Produk terdaftar',
      color: 'from-orange-500 to-red-500',
      textColor: 'text-white',
    },
    {
      title: 'Stok Menipis',
      value: data?.lowStockProducts?.length?.toString() ?? '-',
      icon: <AlertTriangle className="h-5 w-5" />,
      description: 'Produk stok < 10',
      color: data?.lowStockProducts?.length ? 'from-red-500 to-rose-600' : 'from-green-400 to-emerald-500',
      textColor: 'text-white',
    },
  ];

  const chartData = (data?.dailySales ?? []).map((d) => ({
    date: new Date(d.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' }),
    total: d.total,
    count: d.count,
  }));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Admin</h1>
        <p className="text-muted-foreground">Ringkasan aktivitas kantin</p>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((stat, i) => (
          <motion.div key={i} variants={itemVariants}>
            <Card className="overflow-hidden">
              {loading ? (
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-32 mb-1" />
                  <Skeleton className="h-3 w-28" />
                </CardContent>
              ) : (
                <>
                  <div className={`h-1 bg-gradient-to-r ${stat.color}`} />
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-muted-foreground">{stat.title}</span>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${stat.color} ${stat.textColor}`}>
                        {stat.icon}
                      </div>
                    </div>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </>
              )}
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Grafik Penjualan 7 Hari Terakhir</CardTitle>
            <CardDescription>Total penjualan harian</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ChartContainer config={chartConfig} className="h-64 w-full">
                <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis className="text-xs" tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value) => formatRupiah(Number(value))} />} />
                  <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {data?.lowStockProducts && data.lowStockProducts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="border-red-200 dark:border-red-900/50">
            <CardHeader>
              <CardTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Produk Stok Menipis
              </CardTitle>
              <CardDescription>Produk dengan stok kurang dari 10</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {data.lowStockProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-red-50 dark:bg-red-950/30">
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-sm font-bold text-red-600 dark:text-red-400">Sisa: {p.stock}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
