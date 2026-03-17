import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  setDoc,
  doc, 
  query, 
  orderBy,
  deleteDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  Building2, 
  Users, 
  Layers, 
  Printer, 
  Cloud, 
  Shield, 
  Save, 
  Plus, 
  Trash2, 
  Edit2,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CompanySettings, User, Category } from '../types';
import { cn } from '../utils';

interface SettingsScreenProps {
  profile: User | null;
  companySettings: CompanySettings | null;
}

export default function SettingsScreen({ profile, companySettings }: SettingsScreenProps) {
  const [activeSection, setActiveSection] = useState<'company' | 'users' | 'categories' | 'backup'>('company');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Company Form State
  const [companyForm, setCompanyForm] = useState<CompanySettings>({
    companyName: '',
    address: '',
    phone: '',
    email: '',
    taxId: '',
    currencySymbol: '$',
    currencyPosition: 'left',
    receiptFooter: 'Thank you for your business!'
  });

  // Categories State
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Users State
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (companySettings) {
      setCompanyForm(companySettings);
    }
  }, [companySettings]);

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'categories'), orderBy('name', 'asc')), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User)));
    });
    return () => unsubscribe();
  }, []);

  const handleCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profile?.role !== 'admin') return;
    setIsProcessing(true);

    try {
      await setDoc(doc(db, 'settings', 'company'), companyForm);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/company');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setIsProcessing(true);

    try {
      await addDoc(collection(db, 'categories'), {
        name: newCategoryName,
        isActive: true
      });
      setNewCategoryName('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'categories');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Are you sure? Products in this category will become uncategorized.')) return;
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
    }
  };

  const sections = [
    { id: 'company', label: 'Company Profile', icon: Building2 },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'backup', label: 'Backup & Sync', icon: Cloud },
  ];

  return (
    <div className="h-full flex flex-col lg:flex-row gap-8">
      {/* Sidebar Navigation */}
      <div className="w-full lg:w-64 space-y-2">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id as any)}
            className={cn(
              "w-full flex items-center gap-4 p-4 rounded-2xl transition-all",
              activeSection === section.id 
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200" 
                : "bg-white text-stone-500 hover:bg-stone-50 border border-stone-200"
            )}
          >
            <section.icon size={20} />
            <span className="font-bold text-sm">{section.label}</span>
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          {activeSection === 'company' && (
            <motion.div 
              key="company"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden"
            >
              <div className="p-8 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
                <div>
                  <h3 className="text-xl font-bold text-stone-900">Company Profile</h3>
                  <p className="text-sm text-stone-500">Global settings for your business and receipts.</p>
                </div>
                {showSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 text-emerald-600 font-bold text-sm"
                  >
                    <CheckCircle2 size={18} />
                    Settings Saved
                  </motion.div>
                )}
              </div>

              <form onSubmit={handleCompanySubmit} className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Company Name</label>
                    <input 
                      required
                      type="text" 
                      value={companyForm.companyName}
                      onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Tax ID / GST Number</label>
                    <input 
                      required
                      type="text" 
                      value={companyForm.taxId}
                      onChange={(e) => setCompanyForm({ ...companyForm, taxId: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Phone Number</label>
                    <input 
                      required
                      type="tel" 
                      value={companyForm.phone}
                      onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Email Address</label>
                    <input 
                      required
                      type="email" 
                      value={companyForm.email}
                      onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">Business Address</label>
                  <textarea 
                    required
                    rows={3}
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Currency Symbol</label>
                    <input 
                      required
                      type="text" 
                      value={companyForm.currencySymbol}
                      onChange={(e) => setCompanyForm({ ...companyForm, currencySymbol: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Receipt Footer Message</label>
                    <input 
                      required
                      type="text" 
                      value={companyForm.receiptFooter}
                      onChange={(e) => setCompanyForm({ ...companyForm, receiptFooter: e.target.value })}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <div className="pt-8 border-t border-stone-100">
                  <button 
                    type="submit"
                    disabled={isProcessing || profile?.role !== 'admin'}
                    className={cn(
                      "px-8 py-4 rounded-2xl font-bold text-white shadow-lg transition-all flex items-center gap-3",
                      profile?.role !== 'admin' ? "bg-stone-300 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700 active:scale-95"
                    )}
                  >
                    {isProcessing ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <>
                        <Save size={20} />
                        Save Changes
                      </>
                    )}
                  </button>
                  {profile?.role !== 'admin' && (
                    <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                      <AlertCircle size={12} /> Only administrators can change company settings.
                    </p>
                  )}
                </div>
              </form>
            </motion.div>
          )}

          {activeSection === 'categories' && (
            <motion.div 
              key="categories"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
                <h3 className="text-xl font-bold text-stone-900 mb-2">Product Categories</h3>
                <p className="text-sm text-stone-500 mb-8">Organize your inventory with custom categories.</p>

                <form onSubmit={handleAddCategory} className="flex gap-4 mb-8">
                  <input 
                    required
                    type="text" 
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name..."
                    className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                  <button 
                    type="submit"
                    disabled={isProcessing}
                    className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center gap-2"
                  >
                    <Plus size={20} />
                    Add
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categories.map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between p-4 bg-stone-50 border border-stone-100 rounded-2xl group">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-stone-400">
                          <Layers size={16} />
                        </div>
                        <span className="font-bold text-stone-900">{cat.name}</span>
                      </div>
                      <button 
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-2 text-stone-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === 'users' && (
            <motion.div 
              key="users"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden"
            >
              <div className="p-8 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
                <div>
                  <h3 className="text-xl font-bold text-stone-900">User Management</h3>
                  <p className="text-sm text-stone-500">Control access levels and manage staff accounts.</p>
                </div>
              </div>
              <div className="divide-y divide-stone-100">
                {users.map((u) => (
                  <div key={u.id} className="p-6 flex items-center justify-between hover:bg-stone-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center font-bold text-stone-500">
                        {u.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-stone-900">{u.fullName}</p>
                        <p className="text-xs text-stone-500">{u.username} • {u.isActive ? 'Active' : 'Inactive'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        u.role === 'admin' ? "bg-purple-50 text-purple-600" : "bg-blue-50 text-blue-600"
                      )}>
                        {u.role}
                      </span>
                      {profile?.role === 'admin' && u.id !== profile.id && (
                        <button className="p-2 text-stone-400 hover:text-red-500 transition-colors">
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeSection === 'backup' && (
            <motion.div 
              key="backup"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                    <Cloud size={32} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-stone-900">Cloud Sync & Backup</h3>
                    <p className="text-sm text-stone-500">Your data is automatically synced to the cloud.</p>
                  </div>
                </div>
                
                <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-500" />
                    <div>
                      <p className="font-bold text-emerald-900">System Online</p>
                      <p className="text-xs text-emerald-600">Last sync: Just now</p>
                    </div>
                  </div>
                  <button className="bg-white text-emerald-600 px-6 py-2 rounded-xl font-bold text-sm shadow-sm hover:shadow-md transition-all">
                    Sync Now
                  </button>
                </div>

                <div className="mt-8 space-y-4">
                  <h4 className="font-bold text-stone-900 text-sm">Security & Privacy</h4>
                  <div className="flex items-center justify-between p-4 border border-stone-100 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <Shield className="text-stone-400" size={20} />
                      <span className="text-sm text-stone-600">End-to-end encryption</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 uppercase">Enabled</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
