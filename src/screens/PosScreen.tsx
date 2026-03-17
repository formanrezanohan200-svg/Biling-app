import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  addDoc, 
  doc, 
  updateDoc, 
  increment,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  Search, 
  Scan, 
  Plus, 
  Minus, 
  Trash2, 
  UserPlus, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  ChevronRight, 
  ShoppingCart, 
  Receipt, 
  X,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Customer, SalesInvoice, SaleItem, CompanySettings, User } from '../types';
import { formatCurrency, cn, generateId, formatDate } from '../utils';
import { useReactToPrint } from 'react-to-print';

interface PosScreenProps {
  profile: User | null;
  companySettings: CompanySettings | null;
}

interface CartItem extends Product {
  quantity: number;
}

export default function PosScreen({ profile, companySettings }: PosScreenProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bkash' | 'nagad' | 'rocket'>('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<SalesInvoice | null>(null);
  const [lastItems, setLastItems] = useState<SaleItem[]>([]);

  const receiptRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });
    return () => unsubscribe();
  }, []);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.productCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.barcode?.includes(searchQuery)
  );

  const addToCart = (product: Product) => {
    if (product.stockQuantity <= 0) return;
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.quantity + delta);
        const product = products.find(p => p.id === id);
        if (product && newQty > product.stockQuantity) return item;
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantity), 0);
  const tax = cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantity * (item.taxRate / 100)), 0);
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0 || !profile) return;
    setIsProcessing(true);

    try {
      const batch = writeBatch(db);
      const invoiceId = generateId('INV-');
      const invoiceRef = doc(collection(db, 'sales_invoices'));
      
      const invoiceData: SalesInvoice = {
        id: invoiceRef.id,
        invoiceNumber: invoiceId,
        customerId: selectedCustomer?.id,
        customerName: selectedCustomer?.name || 'Walk-in Customer',
        subtotal,
        discountAmount: 0,
        taxAmount: tax,
        totalAmount: total,
        paidAmount: total,
        dueAmount: 0,
        paymentMethod,
        paymentStatus: 'paid',
        createdBy: profile.id,
        createdAt: Date.now()
      };

      batch.set(invoiceRef, invoiceData);

      const items: SaleItem[] = cart.map(item => {
        const itemRef = doc(collection(db, `sales_invoices/${invoiceRef.id}/items`));
        const saleItem: SaleItem = {
          id: itemRef.id,
          invoiceId: invoiceRef.id,
          productId: item.id,
          productName: item.name,
          quantity: item.quantity,
          unitPrice: item.sellingPrice,
          totalPrice: item.sellingPrice * item.quantity
        };
        batch.set(itemRef, saleItem);
        
        // Update stock
        const productRef = doc(db, 'products', item.id);
        batch.update(productRef, { stockQuantity: increment(-item.quantity) });
        
        return saleItem;
      });

      await batch.commit();
      setLastInvoice(invoiceData);
      setLastItems(items);
      setCart([]);
      setSelectedCustomer(null);
      setShowReceipt(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sales_invoices');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-8">
      {/* Product Selection Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search by name, code or scan barcode..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-2xl pl-12 pr-4 py-4 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
            <button className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-emerald-100 text-emerald-600 rounded-xl hover:bg-emerald-200 transition-colors">
              <Scan size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 pb-8">
          {filteredProducts.map((product) => (
            <motion.button
              key={product.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => addToCart(product)}
              disabled={product.stockQuantity <= 0}
              className={cn(
                "bg-white p-4 rounded-3xl border border-stone-200 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all text-left flex flex-col group relative overflow-hidden",
                product.stockQuantity <= 0 && "opacity-50 grayscale cursor-not-allowed"
              )}
            >
              <div className="aspect-square bg-stone-50 rounded-2xl mb-4 flex items-center justify-center overflow-hidden">
                {product.photoUri ? (
                  <img src={product.photoUri} className="w-full h-full object-cover" alt={product.name} />
                ) : (
                  <Package size={32} className="text-stone-300" />
                )}
              </div>
              <h4 className="font-bold text-stone-900 truncate mb-1">{product.name}</h4>
              <p className="text-xs text-stone-500 font-mono mb-2">{product.productCode}</p>
              <div className="mt-auto flex items-center justify-between">
                <span className="text-lg font-bold text-emerald-600">{formatCurrency(product.sellingPrice)}</span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-1 rounded-full",
                  product.stockQuantity > 10 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                )}>
                  {product.stockQuantity} {product.unitType}
                </span>
              </div>
              {product.stockQuantity <= 0 && (
                <div className="absolute inset-0 bg-stone-900/50 flex items-center justify-center">
                  <span className="bg-white px-3 py-1 rounded-full text-xs font-bold text-red-600">Out of Stock</span>
                </div>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Cart Area */}
      <div className="w-full lg:w-[400px] flex flex-col h-full">
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xl flex flex-col h-full overflow-hidden">
          <div className="p-6 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-600 rounded-xl">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-stone-900">Current Order</h3>
            </div>
            <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">
              {cart.reduce((s, i) => s + i.quantity, 0)} Items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length > 0 ? (
              <AnimatePresence initial={false}>
                {cart.map((item) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center gap-4 group"
                  >
                    <div className="flex-1 min-w-0">
                      <h5 className="font-bold text-stone-900 truncate text-sm">{item.name}</h5>
                      <p className="text-xs text-stone-500">{formatCurrency(item.sellingPrice)} / {item.unitType}</p>
                    </div>
                    <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl">
                      <button 
                        onClick={() => updateQuantity(item.id, -1)}
                        className="p-1 hover:bg-white rounded-lg transition-colors text-stone-500"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center font-bold text-sm text-stone-900">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, 1)}
                        className="p-1 hover:bg-white rounded-lg transition-colors text-stone-500"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="text-right min-w-[80px]">
                      <p className="font-bold text-stone-900 text-sm">{formatCurrency(item.sellingPrice * item.quantity)}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-stone-400 space-y-4">
                <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center">
                  <ShoppingCart size={32} />
                </div>
                <p className="text-sm font-medium">Your cart is empty</p>
              </div>
            )}
          </div>

          <div className="p-6 bg-stone-50 border-t border-stone-100 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-stone-500">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-stone-500">
                <span>Tax (VAT)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-stone-900 pt-2 border-t border-stone-200">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setSelectedCustomer({ id: 'walk-in', name: 'Walk-in', customerCode: 'C000', loyaltyPoints: 0, creditLimit: 0 })}
                className="flex items-center justify-center gap-2 p-3 bg-white border border-stone-200 rounded-2xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                <UserPlus size={18} />
                Customer
              </button>
              <div className="relative">
                <select 
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full p-3 bg-white border border-stone-200 rounded-2xl text-sm font-semibold text-stone-600 focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                </select>
                <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 rotate-90" size={16} />
              </div>
            </div>

            <button 
              onClick={handleCheckout}
              disabled={cart.length === 0 || isProcessing}
              className={cn(
                "w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-3",
                cart.length === 0 || isProcessing 
                  ? "bg-stone-300 cursor-not-allowed shadow-none" 
                  : "bg-emerald-600 hover:bg-emerald-700 active:scale-95"
              )}
            >
              {isProcessing ? (
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                />
              ) : (
                <>
                  <CreditCard size={20} />
                  Complete Payment
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      <AnimatePresence>
        {showReceipt && lastInvoice && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
            >
              <div className="p-6 border-b border-stone-100 flex items-center justify-between">
                <h3 className="font-bold text-stone-900">Payment Successful</h3>
                <button onClick={() => setShowReceipt(false)} className="p-2 hover:bg-stone-100 rounded-full">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-8 max-h-[60vh] overflow-y-auto" ref={receiptRef}>
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold text-stone-900">{companySettings?.companyName || 'SmartBilling POS'}</h2>
                  <p className="text-sm text-stone-500">{companySettings?.address || '123 Business St, City'}</p>
                  <p className="text-sm text-stone-500">Tel: {companySettings?.phone || '000-000-0000'}</p>
                </div>

                <div className="border-t border-b border-dashed border-stone-200 py-4 mb-6 space-y-1">
                  <div className="flex justify-between text-xs text-stone-500">
                    <span>Invoice:</span>
                    <span className="font-mono">{lastInvoice.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between text-xs text-stone-500">
                    <span>Date:</span>
                    <span>{formatDate(lastInvoice.createdAt)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-stone-500">
                    <span>Cashier:</span>
                    <span>{profile?.fullName}</span>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  {lastItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <div className="flex-1">
                        <p className="font-semibold text-stone-900">{item.productName}</p>
                        <p className="text-xs text-stone-500">{item.quantity} x {formatCurrency(item.unitPrice)}</p>
                      </div>
                      <span className="font-bold text-stone-900">{formatCurrency(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-200 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-500">Subtotal</span>
                    <span className="text-stone-900">{formatCurrency(lastInvoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-500">Tax</span>
                    <span className="text-stone-900">{formatCurrency(lastInvoice.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold pt-2">
                    <span className="text-stone-900">Total</span>
                    <span className="text-emerald-600">{formatCurrency(lastInvoice.totalAmount)}</span>
                  </div>
                </div>

                <div className="mt-12 text-center">
                  <p className="text-sm font-bold text-stone-900">Thank you for your business!</p>
                  <p className="text-xs text-stone-500 mt-1">{companySettings?.receiptFooter || 'Please come again.'}</p>
                </div>
              </div>

              <div className="p-6 bg-stone-50 flex gap-3">
                <button 
                  onClick={handlePrint}
                  className="flex-1 bg-stone-900 text-white py-3 rounded-2xl font-bold hover:bg-stone-800 transition-colors flex items-center justify-center gap-2"
                >
                  <Receipt size={18} />
                  Print Receipt
                </button>
                <button 
                  onClick={() => setShowReceipt(false)}
                  className="flex-1 bg-white border border-stone-200 text-stone-600 py-3 rounded-2xl font-bold hover:bg-stone-100 transition-colors"
                >
                  New Order
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
