'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, FileDown, ChevronDown, ChevronUp, DollarSign, Receipt, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
// Removed Collapsible import - using simple state-based expand instead
import { reportsApi, formatRupiah } from '@/lib/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { toast } from 'sonner';

interface TransactionDetail {
  id: string;
  productId: string;
  quantity: number;
  subtotal: number;
  product: {
    id: string;
    name: string;
    price: number;
    category: string;
  };
}

interface Transaction {
  id: string;
  kasirId: string;
  totalPrice: number;
  payment: number;
  change: number;
  createdAt: string;
  kasir: {
    id: string;
    username: string;
  };
  transactionDetails: TransactionDetail[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function SalesReport() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<{ totalSales: number; totalTransactions: number } | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page, limit: 20 };
      if (search) params.search = search;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const result = await reportsApi.sales(params as Parameters<typeof reportsApi.sales>[0]);
      if (result.error) {
        toast.error(result.error);
      } else {
        setTransactions(result.transactions || []);
        setSummary(result.summary || null);
        setPagination(result.pagination || null);
      }
    } catch {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [search, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const avgPerTransaction = summary && summary.totalTransactions > 0
    ? Math.round(summary.totalSales / summary.totalTransactions)
    : 0;

  const exportPDF = () => {
    try {
      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Laporan Penjualan', 14, 20);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Stand Kantin Pemadam Kelaparan', 14, 28);
      doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID')}`, 14, 34);
      if (startDate || endDate) {
        doc.text(`Periode: ${startDate || '...'} s/d ${endDate || '...'}`, 14, 40);
      }

      autoTable(doc, {
        startY: startDate || endDate ? 46 : 40,
        head: [['No', 'ID Transaksi', 'Kasir', 'Tanggal', 'Total Item', 'Total Harga']],
        body: transactions.map((t, i) => [
          (i + 1).toString(),
          t.id.slice(-8).toUpperCase(),
          t.kasir?.username || '-',
          t.createdAt ? format(new Date(t.createdAt), 'dd/MM/yyyy HH:mm') : '-',
          t.transactionDetails?.reduce((sum, d) => sum + d.quantity, 0).toString() || '0',
          formatRupiah(t.totalPrice),
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [234, 88, 12] },
      });

      const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(`Total Pendapatan: ${formatRupiah(summary?.totalSales || 0)}`, 14, finalY);
      doc.text(`Total Transaksi: ${summary?.totalTransactions || 0}`, 14, finalY + 6);
      doc.text(`Rata-rata per Transaksi: ${formatRupiah(avgPerTransaction)}`, 14, finalY + 12);

      doc.save('laporan-penjualan.pdf');
      toast.success('PDF berhasil diunduh');
    } catch {
      toast.error('Gagal mengunduh PDF');
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan Penjualan</h1>
          <p className="text-muted-foreground">Ringkasan transaksi penjualan</p>
        </div>
        <Button onClick={exportPDF} className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md">
          <FileDown className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 text-white">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Pendapatan</p>
                <p className="text-lg font-bold">{formatRupiah(summary.totalSales)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 text-white">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Transaksi</p>
                <p className="text-lg font-bold">{summary.totalTransactions}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-red-500 text-white">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Rata-rata/Transaksi</p>
                <p className="text-lg font-bold">{formatRupiah(avgPerTransaction)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari kasir..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="w-full sm:w-40"
          placeholder="Dari tanggal"
        />
        <Input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="w-full sm:w-40"
          placeholder="Sampai tanggal"
        />
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <CardContent className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        ) : transactions.length === 0 ? (
          <CardContent className="p-12 text-center">
            <Receipt className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">Tidak ada data transaksi</p>
          </CardContent>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">No</TableHead>
                    <TableHead>ID Transaksi</TableHead>
                    <TableHead>Kasir</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-center">Total Item</TableHead>
                    <TableHead className="text-right">Total Harga</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx, i) => {
                    const totalItems = tx.transactionDetails?.reduce((sum, d) => sum + d.quantity, 0) || 0;
                    const isExpanded = expandedId === tx.id;

                    return (
                      <React.Fragment key={tx.id}>
                        <TableRow
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                        >
                          <TableCell>{((pagination?.page || 1) - 1) * (pagination?.limit || 20) + i + 1}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono text-xs">
                              {tx.id.slice(-8).toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell>{tx.kasir?.username || '-'}</TableCell>
                          <TableCell className="text-sm">
                            {tx.createdAt ? format(new Date(tx.createdAt), 'dd/MM/yyyy HH:mm') : '-'}
                          </TableCell>
                          <TableCell className="text-center">{totalItems}</TableCell>
                          <TableCell className="text-right font-semibold text-orange-600 dark:text-orange-400">
                            {formatRupiah(tx.totalPrice)}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </Button>
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow>
                            <TableCell colSpan={7} className="bg-muted/30 p-4">
                              <div className="space-y-2">
                                <p className="text-xs font-semibold text-muted-foreground mb-2">Detail Transaksi</p>
                                {tx.transactionDetails?.map((d) => (
                                  <div key={d.id} className="flex justify-between text-sm">
                                    <span>{d.product?.name || 'Unknown'} × {d.quantity}</span>
                                    <span className="font-medium">{formatRupiah(d.subtotal)}</span>
                                  </div>
                                ))}
                                <div className="border-t pt-2 mt-2 space-y-1">
                                  <div className="flex justify-between text-sm">
                                    <span>Total</span>
                                    <span className="font-bold text-orange-600 dark:text-orange-400">{formatRupiah(tx.totalPrice)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span>Bayar</span>
                                    <span>{formatRupiah(tx.payment)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span>Kembali</span>
                                    <span className="text-green-600 dark:text-green-400">{formatRupiah(tx.change)}</span>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-2 p-4">
              {transactions.map((tx) => {
                const totalItems = tx.transactionDetails?.reduce((sum, d) => sum + d.quantity, 0) || 0;
                const isExpanded = expandedId === tx.id;

                return (
                  <Card key={tx.id} className="overflow-hidden">
                    <button
                      className="w-full text-left p-3"
                      onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {tx.id.slice(-8).toUpperCase()}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {tx.createdAt ? format(new Date(tx.createdAt), 'dd/MM HH:mm', { locale: localeId }) : '-'}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-1">{formatRupiah(tx.totalPrice)}</p>
                          <p className="text-xs text-muted-foreground">{tx.kasir?.username || '-'} • {totalItems} item</p>
                        </div>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="px-3 pb-3 border-t pt-2 space-y-1">
                        {tx.transactionDetails?.map((d) => (
                          <div key={d.id} className="flex justify-between text-xs">
                            <span>{d.product?.name || 'Unknown'} × {d.quantity}</span>
                            <span>{formatRupiah(d.subtotal)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} data)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => fetchData(pagination.page - 1)}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => fetchData(pagination.page + 1)}
                  >
                    Selanjutnya
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
