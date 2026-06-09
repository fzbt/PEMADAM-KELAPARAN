'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Trash2, ShoppingCart, Package, Loader2, CreditCard, Receipt } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { productsApi, transactionsApi, formatRupiah } from '@/lib/api';
import { useAppStore, type Product } from '@/lib/store';
import { toast } from 'sonner';
import ReceiptDialog from './ReceiptDialog';

const CATEGORY_TABS = ['Semua', 'Makanan', 'Minuman'];

export default function PosTerminal() {
  const { cartItems, addToCart, removeFromCart, updateCartQuantity, clearCart, getCartTotal, user } = useAppStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryTab, setCategoryTab] = useState('Semua');
  const [payment, setPayment] = useState('');
  const [paying, setPaying] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const result = await productsApi.list();
        if (result.products) {
          setProducts(result.products);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = categoryTab === 'Semua'
    ? products
    : products.filter((p) => p.category === categoryTab);

  const total = getCartTotal();
  const paymentAmount = Number(payment) || 0;
  const change = paymentAmount - total;

  const handlePay = async () => {
    if (paymentAmount < total) {
      toast.error('Pembayaran kurang dari total');
      return;
    }

    setPaying(true);
    try {
      const items = cartItems.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));

      const result = await transactionsApi.create({ items, payment: paymentAmount });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success('Transaksi berhasil!');
        setLastTransaction(result.transaction);
        setShowReceipt(true);
        // Refresh products to update stock
        const freshProducts = await productsApi.list();
        if (freshProducts.products) {
          setProducts(freshProducts.products);
        }
      }
    } catch {
      toast.error('Terjadi kesalahan');
    } finally {
      setPaying(false);
    }
  };

  const handleNewTransaction = () => {
    clearCart();
    setPayment('');
    setShowReceipt(false);
    setLastTransaction(null);
  };

  const getCartQuantity = (productId: string) => {
    const item = cartItems.find((i) => i.product.id === productId);
    return item?.quantity || 0;
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row">
      {/* Left: Product Menu */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-4 pb-2">
          <h1 className="text-xl font-bold mb-3">Transaksi Baru</h1>
          <Tabs value={categoryTab} onValueChange={setCategoryTab}>
            <TabsList className="grid w-full grid-cols-3 max-w-sm">
              {CATEGORY_TABS.map((cat) => (
                <TabsTrigger key={cat} value={cat}>{cat}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="flex-1 p-4 pt-2">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-3">
                    <div className="h-20 bg-muted rounded mb-2" />
                    <div className="h-4 bg-muted rounded w-3/4 mb-1" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">Tidak ada produk</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product) => {
                  const inCart = getCartQuantity(product.id);
                  const isOutOfStock = product.stock <= 0;
                  const maxReached = inCart >= product.stock;

                  return (
                    <motion.div
                      key={product.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className={`cursor-pointer transition-all hover:shadow-md ${isOutOfStock ? 'opacity-50' : 'hover:border-orange-300 dark:hover:border-orange-700'} ${inCart > 0 ? 'border-orange-400 dark:border-orange-600 ring-1 ring-orange-400/30' : ''}`}>
                        <CardContent className="p-3">
                          <div className="h-20 rounded-lg bg-muted flex items-center justify-center overflow-hidden mb-2">
                            {product.image ? (
                              <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                            ) : (
                              <Package className="h-8 w-8 text-muted-foreground" />
                            )}
                          </div>
                          <p className="text-sm font-medium truncate">{product.name}</p>
                          <p className="text-xs text-muted-foreground">{product.category}</p>
                          <div className="flex items-center justify-between mt-1.5">
                            <p className="text-sm font-bold text-orange-600 dark:text-orange-400">{formatRupiah(product.price)}</p>
                            {isOutOfStock ? (
                              <Badge variant="destructive" className="text-[10px] px-1 py-0">Habis</Badge>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">Stok: {product.stock}</span>
                            )}
                          </div>
                          {isOutOfStock ? null : inCart > 0 ? (
                            <div className="flex items-center justify-center gap-2 mt-2">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7"
                                onClick={(e) => { e.stopPropagation(); updateCartQuantity(product.id, inCart - 1); }}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="text-sm font-bold w-6 text-center">{inCart}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7"
                                disabled={maxReached}
                                onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              className="w-full mt-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white h-7 text-xs"
                              onClick={() => addToCart(product)}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Tambah
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right: Cart */}
      <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-orange-200 dark:border-orange-900/50 bg-white dark:bg-gray-950 flex flex-col">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-orange-500" />
            Keranjang
            {cartItems.length > 0 && (
              <Badge className="bg-orange-500 text-white ml-auto">{cartItems.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>

        <ScrollArea className="flex-1 px-4">
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <ShoppingCart className="h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">Keranjang kosong</p>
            </div>
          ) : (
            <div className="space-y-2 pb-2">
              <AnimatePresence>
                {cartItems.map((item) => (
                  <motion.div
                    key={item.product.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 dark:bg-orange-950/20"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">{formatRupiah(item.product.price)} × {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => addToCart(item.product)} disabled={item.quantity >= item.product.stock}>
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="text-right w-20">
                      <p className="text-sm font-bold">{formatRupiah(item.product.price * item.quantity)}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:text-red-600" onClick={() => removeFromCart(item.product.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        <div className="border-t border-orange-200 dark:border-orange-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Total</span>
            <span className="text-xl font-bold text-orange-600 dark:text-orange-400">{formatRupiah(total)}</span>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Bayar</Label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                placeholder="0"
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
                className="pl-9 text-lg font-bold"
              />
            </div>
          </div>

          {paymentAmount > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted">
              <span className="text-sm">Kembalian</span>
              <span className={`text-lg font-bold ${change >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {formatRupiah(Math.max(0, change))}
              </span>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={clearCart}
              disabled={cartItems.length === 0}
              className="flex-1"
            >
              Bersihkan
            </Button>
            <Button
              onClick={handlePay}
              disabled={cartItems.length === 0 || paymentAmount < total || paying}
              className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Receipt className="h-4 w-4 mr-2" />
              )}
              Bayar
            </Button>
          </div>

          {cartItems.length > 0 && paymentAmount < total && paymentAmount > 0 && (
            <p className="text-xs text-red-500 text-center">Pembayaran kurang {formatRupiah(total - paymentAmount)}</p>
          )}
        </div>
      </div>

      {/* Receipt Dialog */}
      {showReceipt && lastTransaction && (
        <ReceiptDialog
          open={showReceipt}
          onClose={handleNewTransaction}
          transaction={lastTransaction}
          kasirName={user?.username || ''}
        />
      )}
    </div>
  );
}

function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement> & { className?: string }) {
  return <label className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${className || ''}`} {...props}>{children}</label>;
}
