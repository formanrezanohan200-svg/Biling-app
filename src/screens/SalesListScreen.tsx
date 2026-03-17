import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  limit,
  where,
  getDocs
} from 'firebase/firestore';
import { db } from '../firebase';
import { 
  Search, 
  Filter, 
  Calendar, 
  Receipt, 
  ChevronRight, 
  Download,
  Printer,
  Eye,
  CreditCard,
  Banknote,
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SalesInvoice, SaleItem, User } from '../types';
import { formatCurrency, formatDate, cn } from '../utils';

interface SalesListScreenProps {
  profile: User | null;
}

export default function SalesListScreen({ profile }: SalesListScreenProps) {
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [invoiceItems, setInvoiceItems] = useState<SaleItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'sales_invoices'), orderBy('createdAt', 'desc'), limit(50)), (snapshot) => {
      setInvoices(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SalesInvoice)));
    });
    return () => unsubscribe();
  }, []);

  const fetchInvoiceItems = async (invoiceId: string) => {
    setLoadingItems(true);
    try {
      const snapshot = await getDocs(collection(db, `sales_invoices/${invoiceId}/items`));
      setInvoiceItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SaleItem)));
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoadingItems(false);
    }
  };

  const filteredInvoices = invoices.filter(inv => 
    inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) || 
    inv.customerName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPaymentIcon = (method: string) => {
    switch (method) {
      case 'card': return <CreditCard size={16} className="text-blue-500" />;
      case 'cash': return <Banknote size={16} className="text-emerald-500" />;
      default: return <Smartphone size={16} className="text-purple-500" />;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Sales History</h1>
          <p className="text-stone-500">Track and manage all your business transactions.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="bg-white border border-stone-200 text-stone-600 px-4 py-2 rounded-xl font-bold hover:bg-stone-50 transition-all flex items-center gap-2">
            <Download size={18} />
            Export CSV
          </button>
          <button className="bg-white border border-stone-200 text-stone-600 px-4 py-2 rounded-xl font-bold hover:bg-stone-50 transition-all flex items-center gap-2">
            <Calendar size={18} />
            Filter Date
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Invoice List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm relative">
            <Search className="absolute left-7 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search by invoice number or customer name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-12 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Invoice</th>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Method</th>
                    <th className="px-6 py-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredInvoices.map((inv) => (
                    <tr 
                      key={inv.id} 
                      onClick={() => {
                        setSelectedInvoice(inv);
                        fetchInvoiceItems(inv.id);
                      }}
                      className={cn(
                        "hover:bg-stone-50 transition-colors cursor-pointer group",
                        selectedInvoice?.id === inv.id && "bg-emerald-50/50"
                      )}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "p-2 rounded-lg",
                            selectedInvoice?.id === inv.id ? "bg-emerald-600 text-white" : "bg-stone-100 text-stone-400"
                          )}>
                            <Receipt size={18} />
                          </div>
                          <div>
                            <p className="font-bold text-stone-900 text-sm">{inv.invoiceNumber}</p>
                            <p className="text-[10px] text-stone-500">{formatDate(inv.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-stone-900">{inv.customerName}</p>
                        <p className="text-[10px] text-stone-400 uppercase tracking-tighter">{inv.paymentStatus}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-stone-900 text-sm">{formatCurrency(inv.totalAmount)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs text-stone-500 capitalize">
                          {getPaymentIcon(inv.paymentMethod)}
                          {inv.paymentMethod}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <ChevronRight size={16} className="inline-block text-stone-300 group-hover:text-emerald-500 transition-colors" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Invoice Detail Panel */}
        <div className="lg:col-span-1">
          <AnimatePresence mode="wait">
            {selectedInvoice ? (
              <motion.div 
                key={selectedInvoice.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-3xl border border-stone-200 shadow-xl overflow-hidden sticky top-8"
              >
                <div className="p-6 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
                  <h3 className="font-bold text-stone-900">Invoice Details</h3>
                  <div className="flex gap-2">
                    <button className="p-2 hover:bg-white rounded-xl text-stone-500 transition-colors">
                      <Printer size={18} />
                    </button>
                    <button className="p-2 hover:bg-white rounded-xl text-stone-500 transition-colors">
                      <Download size={18} />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div className="text-center pb-6 border-b border-stone-100">
                    <p className="text-xs text-stone-500 uppercase tracking-widest mb-1">Total Amount</p>
                    <h2 className="text-4xl font-black text-stone-900">{formatCurrency(selectedInvoice.totalAmount)}</h2>
                    <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      {selectedInvoice.paymentStatus}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-stone-50 rounded-2xl">
                      <p className="text-stone-400 mb-1">Invoice No.</p>
                      <p className="font-bold text-stone-900">{selectedInvoice.invoiceNumber}</p>
                    </div>
                    <div className="p-3 bg-stone-50 rounded-2xl">
                      <p className="text-stone-400 mb-1">Payment Method</p>
                      <p className="font-bold text-stone-900 capitalize">{selectedInvoice.paymentMethod}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">Order Items</h4>
                    <div className="space-y-4">
                      {loadingItems ? (
                        <div className="flex justify-center py-8">
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full" />
                        </div>
                      ) : (
                        invoiceItems.map((item, i) => (
                          <div key={i} className="flex justify-between items-start text-sm">
                            <div>
                              <p className="font-bold text-stone-900">{item.productName}</p>
                              <p className="text-xs text-stone-500">{item.quantity} x {formatCurrency(item.unitPrice)}</p>
                            </div>
                            <span className="font-bold text-stone-900">{formatCurrency(item.totalPrice)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-stone-100 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Subtotal</span>
                      <span className="text-stone-900 font-semibold">{formatCurrency(selectedInvoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Tax</span>
                      <span className="text-stone-900 font-semibold">{formatCurrency(selectedInvoice.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2">
                      <span className="text-stone-900">Total</span>
                      <span className="text-emerald-600">{formatCurrency(selectedInvoice.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-stone-50">
                  <button className="w-full bg-stone-900 text-white py-4 rounded-2xl font-bold hover:bg-stone-800 transition-all shadow-lg">
                    Reprint Receipt
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="h-[500px] border-2 border-dashed border-stone-200 rounded-3xl flex flex-col items-center justify-center text-stone-400 p-8 text-center">
                <Receipt size={48} className="mb-4 opacity-20" />
                <p className="font-medium">Select an invoice from the list to view full details and print receipt.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
