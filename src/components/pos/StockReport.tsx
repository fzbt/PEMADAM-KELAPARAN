'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, ArrowUpDown, FileDown, Package, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { reportsApi, formatRupiah } from '@/lib/api';
import type { Product } from '@/lib/store';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';

const CATEGORIES = ['Semua', 'Makanan', 'Minuman', 'Lainnya'];

interface StockSummary {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export default function StockReport() {
  const [products, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [sortAsc, setSortAsc] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {};
      if (search) params.search = search;
      if (category !== 'Semua') params.category = category;
      params.sortByStock = sortAsc;

      const result = await reportsApi.stock(params as Parameters<typeof reportsApi.stock>[0]);
      if (result.error) {
        toast.error(result.error);
      } else {
        setProducts(result.products || []);
        setSummary(result.summary || null);
      }
    } catch {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [search, category, sortAsc]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getStockColor = (stock: number) => {
    if (stock === 0) return 'text-red-600 dark:text-red-400 font-bold';
    if (stock < 5) return 'text-red-500 dark:text-red-400 font-semibold';
    if (stock < 10) return 'text-orange-500 dark:text-orange-400 font-semibold';
    return 'text-green-600 dark:text-green-400 font-semibold';
  };

  const getStockBg = (stock: number) => {
    if (stock === 0) return 'bg-red-50 dark:bg-red-950/30';
    if (stock < 5) return 'bg-red-50 dark:bg-red-950/20';
    if (stock < 10) return 'bg-orange-50 dark:bg-orange-950/20';
    return '';
  };

  const getStatusBadge = (stock: number) => {
    if (stock === 0) return <Badge variant="destructive">Habis</Badge>;
    if (stock < 5) return <Badge className="bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 border-red-200 dark:border-red-800">Kritis</Badge>;
    if (stock < 10) return <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400 border-orange-200 dark:border-orange-800">Menipis</Badge>;
    return <Badge className="bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400 border-green-200 dark:border-green-800">Aman</Badge>;
  };

  const exportPDF = () => {
    try {
      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Laporan Stok', 14, 20);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Stand Kantin Pemadam Kelaparan', 14, 28);
      doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID')}`, 14, 34);

      autoTable(doc, {
        startY: 40,
        head: [['No', 'Nama Produk', 'Kategori', 'Harga', 'Sisa Stok', 'Status']],
        body: products.map((p, i) => [
          (i + 1).toString(),
          p.name,
          p.category,
          formatRupiah(p.price),
          p.stock.toString(),
          p.stock === 0 ? 'Habis' : p.stock < 5 ? 'Kritis' : p.stock < 10 ? 'Menipis' : 'Aman',
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [234, 88, 12] },
      });

      const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
      doc.setFontSize(10);
      doc.text(`Total Produk: ${summary?.totalProducts || 0}`, 14, finalY);
      doc.text(`Stok Rendah: ${summary?.lowStockCount || 0}`, 14, finalY + 6);
      doc.text(`Stok Habis: ${summary?.outOfStockCount || 0}`, 14, finalY + 12);

      doc.save('laporan-stok.pdf');
      toast.success('PDF berhasil diunduh');
    } catch {
      toast.error('Gagal mengunduh PDF');
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Laporan Stok</h1>
          <p className="text-muted-foreground">Pantau ketersediaan stok produk</p>
        </div>
        <Button onClick={exportPDF} className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md">
          <FileDown className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Total Produk</p>
              <p className="text-xl font-bold">{summary.totalProducts}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Total Stok</p>
              <p className="text-xl font-bold">{summary.totalStock}</p>
            </CardContent>
          </Card>
          <Card className="border-orange-200 dark:border-orange-900/50">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Stok Menipis</p>
              <p className="text-xl font-bold text-orange-600 dark:text-orange-400">{summary.lowStockCount}</p>
            </CardContent>
          </Card>
          <Card className="border-red-200 dark:border-red-900/50">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">Stok Habis</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">{summary.outOfStockCount}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() => setSortAsc(!sortAsc)}
          className="w-full sm:w-auto"
        >
          <ArrowUpDown className="mr-2 h-4 w-4" />
          Stok: {sortAsc ? 'Rendah → Tinggi' : 'Tinggi → Rendah'}
        </Button>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <Card>
          {loading ? (
            <CardContent className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </CardContent>
          ) : products.length === 0 ? (
            <CardContent className="p-12 text-center">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Tidak ada data</p>
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">No</TableHead>
                  <TableHead>Nama Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Harga</TableHead>
                  <TableHead className="text-center">Sisa Stok</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product, i) => (
                  <TableRow key={product.id} className={getStockBg(product.stock)}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell>{formatRupiah(product.price)}</TableCell>
                    <TableCell className="text-center">
                      <span className={getStockColor(product.stock)}>{product.stock}</span>
                    </TableCell>
                    <TableCell>{getStatusBadge(product.stock)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))
        ) : products.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Tidak ada data</p>
            </CardContent>
          </Card>
        ) : (
          products.map((product, i) => (
            <Card key={product.id} className={getStockBg(product.stock)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{i + 1}. {product.name}</p>
                    <p className="text-xs text-muted-foreground">{product.category} • {formatRupiah(product.price)}</p>
                  </div>
                  {getStatusBadge(product.stock)}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-muted-foreground">Sisa Stok</span>
                  <span className={`text-lg font-bold ${getStockColor(product.stock)}`}>{product.stock}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {summary && summary.lowStockCount > 0 && (
        <Card className="border-orange-200 dark:border-orange-900/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-orange-600 dark:text-orange-400">
              <AlertTriangle className="h-4 w-4" />
              Perhatian
            </CardTitle>
            <CardDescription className="text-xs">
              {summary.lowStockCount} produk dengan stok menipis, {summary.outOfStockCount} produk habis
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
