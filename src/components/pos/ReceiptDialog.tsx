'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Printer, PlusCircle } from 'lucide-react';
import { formatRupiah } from '@/lib/api';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
    image?: string;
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
    role: string;
  };
  transactionDetails: TransactionDetail[];
}

interface ReceiptDialogProps {
  open: boolean;
  onClose: () => void;
  transaction: Record<string, unknown>;
  kasirName: string;
}

export default function ReceiptDialog({ open, onClose, transaction, kasirName }: ReceiptDialogProps) {
  const tx = transaction as unknown as Transaction;
  const details = tx.transactionDetails || [];

  const handlePrint = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 200],
    });

    const pageWidth = 80;
    let y = 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Stand Kantin', pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.text('Pemadam Kelaparan', pageWidth / 2, y, { align: 'center' });
    y += 7;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('==============================', pageWidth / 2, y, { align: 'center' });
    y += 4;

    const date = tx.createdAt ? new Date(tx.createdAt) : new Date();
    doc.text(`Tanggal: ${format(date, 'dd/MM/yyyy HH:mm', { locale: localeId })}`, 5, y);
    y += 4;
    doc.text(`Kasir: ${kasirName}`, 5, y);
    y += 4;
    doc.text(`No: ${tx.id?.slice(-8).toUpperCase() || '-'}`, 5, y);
    y += 4;

    doc.text('==============================', pageWidth / 2, y, { align: 'center' });
    y += 4;

    autoTable(doc, {
      startY: y,
      margin: { left: 5, right: 5 },
      styles: { fontSize: 7, cellPadding: 1 },
      headStyles: { fontSize: 7, fontStyle: 'bold' },
      theme: 'plain',
      head: [['Item', 'Qty', 'Subtotal']],
      body: details.map((d) => [
        d.product?.name || 'Unknown',
        d.quantity.toString(),
        formatRupiah(d.subtotal),
      ]),
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 10, halign: 'center' },
        2: { cellWidth: 20, halign: 'right' },
      },
    });

    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;

    doc.setFontSize(7);
    doc.text('==============================', pageWidth / 2, y, { align: 'center' });
    y += 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total: ${formatRupiah(tx.totalPrice || 0)}`, pageWidth - 5, y, { align: 'right' });
    y += 5;
    doc.text(`Bayar: ${formatRupiah(tx.payment || 0)}`, pageWidth - 5, y, { align: 'right' });
    y += 5;
    doc.text(`Kembali: ${formatRupiah(tx.change || 0)}`, pageWidth - 5, y, { align: 'right' });
    y += 7;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('Terima Kasih!', pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.text('Semoga Hari Anda Menyenangkan', pageWidth / 2, y, { align: 'center' });

    doc.autoPrint();
    window.open(doc.output('bloburl') as unknown as string, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="text-center text-orange-600 dark:text-orange-400 flex items-center justify-center gap-2">
            🔥 Struk Transaksi 🔥
          </DialogTitle>
          <DialogDescription className="text-center">Stand Kantin Pemadam Kelaparan</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="text-center text-xs text-muted-foreground space-y-0.5">
            <p>{tx.createdAt ? format(new Date(tx.createdAt), 'EEEE, dd MMMM yyyy HH:mm', { locale: localeId }) : ''}</p>
            <p>Kasir: {kasirName}</p>
            <p>No: {tx.id?.slice(-8).toUpperCase() || '-'}</p>
          </div>

          <Separator />

          <div className="space-y-2">
            {details.map((d, i) => (
              <div key={i} className="flex items-start justify-between text-sm">
                <div className="flex-1">
                  <p className="font-medium">{d.product?.name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatRupiah(d.product?.price || 0)} × {d.quantity}
                  </p>
                </div>
                <p className="font-semibold">{formatRupiah(d.subtotal)}</p>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>Total</span>
              <span className="font-bold text-lg text-orange-600 dark:text-orange-400">{formatRupiah(tx.totalPrice || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Bayar</span>
              <span className="font-semibold">{formatRupiah(tx.payment || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Kembali</span>
              <span className="font-semibold text-green-600 dark:text-green-400">{formatRupiah(tx.change || 0)}</span>
            </div>
          </div>

          <Separator />

          <div className="text-center text-xs text-muted-foreground">
            <p>Terima Kasih! 🙏</p>
            <p>Semoga Hari Anda Menyenangkan</p>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={handlePrint}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
            >
              <Printer className="h-4 w-4 mr-2" />
              Cetak Struk
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1 border-orange-200 dark:border-orange-800"
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Transaksi Baru
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
