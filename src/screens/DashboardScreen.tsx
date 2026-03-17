import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { 
  TrendingUp, 
  Package, 
  AlertCircle, 
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { motion } from 'motion/react';
import { User, SalesInvoice, Product } from '../types';
import { formatCurrency, cn } from '../utils';

interface DashboardScreenProps {
  profile: User | null;
}

export default function DashboardScreen({ profile }: DashboardScreenProps) {
  const [todaySales, setTodaySales] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [todayTransactions, setTodayTransactions] = useState(0);
  const [salesData, setSalesData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const q = query(
      collection(db, 'sales_invoices'),
      where('createdAt', '>=', today.getTime()),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let total = 0;
      snapshot.docs.forEach(doc => {
        total += (doc.data() as SalesInvoice).totalAmount;
      });
      setTodaySales(total);
      setTodayTransactions(snapshot.size);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setTotalProducts(products.length);
      const lowStock = products.filter(p => p.stockQuantity <= p.minStockLevel);
      setLowStockCount(lowStock.length);
      setLowStockProducts(lowStock.slice(0, 5));
    });

    return () => unsubscribe();
  }, []);

  // Mock data for charts (in a real app, you'd aggregate this from Firestore)
  const mockSalesData = [
    { name: 'Mon', total: 4000 },
    { name: 'Tue', total: 3000 },
    { name: 'Wed', total: 2000 },
    { name: 'Thu', total: 2780 },
    { name: 'Fri', total: 1890 },
    { name: 'Sat', total: 2390 },
    { name: 'Sun', total: 3490 },
  ];

  const mockTopProducts = [
    { name: 'Product A', sales: 400 },
    { name: 'Product B', sales: 300 },
    { name: 'Product C', sales: 200 },
    { name: 'Product D', sales: 150 },
    { name: 'Product E', sales: 100 },
  ];

  const stats = [
    { 
      label: "Today's Sales", 
      value: formatCurrency(todaySales), 
      icon: TrendingUp, 
      color: "text-emerald-600", 
      bg: "bg-emerald-50",
      trend: "+12.5%",
      trendUp: true
    },
    { 
      label: "Total Products", 
      value: totalProducts.toString(), 
      icon: Package, 
      color: "text-blue-600", 
      bg: "bg-blue-50",
      trend: "+2 new",
      trendUp: true
    },
    { 
      label: "Low Stock Items", 
      value: lowStockCount.toString(), 
      icon: AlertCircle, 
      color: lowStockCount > 0 ? "text-red-600" : "text-stone-600", 
      bg: lowStockCount > 0 ? "bg-red-50" : "bg-stone-50",
      trend: lowStockCount > 0 ? "Action needed" : "All good",
      trendUp: false
    },
    { 
      label: "Today's Transactions", 
      value: todayTransactions.toString(), 
      icon: ShoppingCart, 
      color: "text-purple-600", 
      bg: "bg-purple-50",
      trend: "+5% vs yesterday",
      trendUp: true
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-stone-900">Welcome back, {profile?.fullName}!</h1>
        <p className="text-stone-500">Here's what's happening with your business today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className={cn("p-3 rounded-2xl", stat.bg)}>
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
              <div className={cn(
                "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
                stat.trendUp ? "bg-emerald-50 text-emerald-600" : "bg-stone-50 text-stone-500"
              )}>
                {stat.trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {stat.trend}
              </div>
            </div>
            <p className="text-stone-500 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold text-stone-900 mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold text-stone-900">Sales Overview</h3>
              <p className="text-sm text-stone-500">Weekly revenue performance</p>
            </div>
            <select className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockSalesData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#059669', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
          <h3 className="text-lg font-bold text-stone-900 mb-6">Top Selling Products</h3>
          <div className="space-y-6">
            {mockTopProducts.map((product, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center text-stone-500 font-bold">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900 truncate">{product.name}</p>
                  <div className="w-full bg-stone-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(product.sales / 400) * 100}%` }}
                      className="bg-emerald-500 h-full rounded-full"
                    />
                  </div>
                </div>
                <span className="text-sm font-bold text-stone-900">{product.sales}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-stone-900">Low Stock Alerts</h3>
          <button className="text-emerald-600 text-sm font-semibold hover:underline">View All Inventory</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Product</th>
                <th className="px-6 py-4 font-semibold">Code</th>
                <th className="px-6 py-4 font-semibold">Current Stock</th>
                <th className="px-6 py-4 font-semibold">Min Level</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {lowStockProducts.length > 0 ? lowStockProducts.map((product) => (
                <tr key={product.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-stone-100 rounded-lg flex items-center justify-center">
                        <Package size={20} className="text-stone-400" />
                      </div>
                      <span className="font-semibold text-stone-900">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-stone-500 font-mono text-sm">{product.productCode}</td>
                  <td className="px-6 py-4 font-bold text-red-600">{product.stockQuantity} {product.unitType}</td>
                  <td className="px-6 py-4 text-stone-500">{product.minStockLevel}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-full">
                      Critical
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-500">
                    No low stock items found. Great job!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
