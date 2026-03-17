export type UserRole = 'admin' | 'manager' | 'cashier';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  lastLogin?: number;
  createdAt: number;
  isActive: boolean;
}

export interface CompanySettings {
  companyName: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  taxId: string;
  currencySymbol: string;
  currencyPosition: 'left' | 'right';
  logoUri?: string;
  receiptFooter: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Product {
  id: string;
  productCode: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId?: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  unitType: string;
  taxRate: number;
  photoUri?: string;
  isActive: boolean;
  createdAt: number;
}

export interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  loyaltyPoints: number;
  creditLimit: number;
}

export interface Supplier {
  id: string;
  supplierCode: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customerName?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: string;
  paymentStatus: 'paid' | 'partial' | 'due';
  createdBy: string;
  createdAt: number;
}

export interface SaleItem {
  id: string;
  invoiceId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Expense {
  id: string;
  expenseDate: number;
  category: string;
  amount: number;
  description: string;
  createdBy: string;
}
