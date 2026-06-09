'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { dashboardApi } from '@/lib/api';
import { formatRupiah } from '@/lib/api';

interface KasirData {
  myTotalTransactions: number;
  myTotalSales: number;
  myTodayTransactions: number;
  myTodaySales: number;
}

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

export default function KasirDashboard() {
  const [data, setData] = useState<KasirData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await dashboardApi.kasir();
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
      title: 'Total Transaksi Saya',
      value: data?.myTotalTransactions?.toString() ?? '-',
      icon: <ShoppingCart className="h-5 w-5" />,
      description: 'Semua waktu',
      color: 'from-orange-400 to-amber-500',
    },
    {
      title: 'Total Penjualan Saya',
      value: data ? formatRupiah(data.myTotalSales) : '-',
      icon: <DollarSign className="h-5 w-5" />,
      description: 'Semua waktu',
      color: 'from-amber-400 to-yellow-500',
    },
    {
      title: 'Transaksi Hari Ini',
      value: data?.myTodayTransactions?.toString() ?? '-',
      icon: <Calendar className="h-5 w-5" />,
      description: 'Transaksi hari ini',
      color: 'from-orange-500 to-red-500',
    },
    {
      title: 'Penjualan Hari Ini',
      value: data ? formatRupiah(data.myTodaySales) : '-',
      icon: <TrendingUp className="h-5 w-5" />,
      description: 'Pendapatan hari ini',
      color: 'from-amber-500 to-orange-600',
    },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Kasir</h1>
        <p className="text-muted-foreground">Ringkasan aktivitas transaksi Anda</p>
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
                  <Skeleton className="h-4 w-28 mb-2" />
                  <Skeleton className="h-8 w-32 mb-1" />
                  <Skeleton className="h-3 w-24" />
                </CardContent>
              ) : (
                <>
                  <div className={`h-1 bg-gradient-to-r ${stat.color}`} />
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-muted-foreground">{stat.title}</span>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${stat.color} text-white`}>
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
    </div>
  );
}
