
const Joi = require('joi');

// ================= COMMON =================

const objectIdOrEmpty = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .allow('', null);

// ================= USER =================
// ================= USER =================

exports.createUserSchema = Joi.object({
  fullname: Joi.string()
    .trim()
    .min(3)
    .max(100)
    .required(),

  email: Joi.string()
    .trim()
    .email()
    .required(),

  password: Joi.string()
    .min(6)
    .required(),

  phone: Joi.string()
    .trim()
    .min(7)
    .max(20)
    .required(),

  avatar: Joi.string()
    .trim()
    .uri()
    .allow('', null)
    .default(''),

  role: Joi.string()
    .valid(
      'Super Admin',
      'Admin',
      'Manager',
      'Staff',
      'Accountant'
    )
    .default('Staff'),

  status: Joi.string()
    .valid('Active', 'Inactive')
    .default('Active'),
});

exports.updateUserSchema = Joi.object({
  fullname: Joi.string()
    .trim()
    .min(3)
    .max(100),

  email: Joi.string()
    .trim()
    .email(),

  password: Joi.string()
    .min(6),

  phone: Joi.string()
    .trim()
    .min(7)
    .max(20),

  avatar: Joi.string()
    .trim()
    .uri()
    .allow('', null),

  role: Joi.string()
    .valid(
      'Super Admin',
      'Admin',
      'Manager',
      'Staff',
      'Accountant'
    ),

  status: Joi.string()
    .valid('Active', 'Inactive'),
}).min(1); 


// ================= SUPPLIER =================

exports.createSupplierSchema = Joi.object({
  fullname: Joi.string()
    .min(2)
    .max(100)
    .required(),

  companyName: Joi.string()
    .allow('', null)
    .max(100),

  phone: Joi.string()
    .min(7)
    .max(20)
    .required(),

  email: Joi.string()
    .email()
    .allow('', null),

  address: Joi.string()
    .allow('', null)
    .max(200),

  status: Joi.string()
    .valid('Active', 'Inactive')
    .default('Active')
});

exports.updateSupplierSchema = Joi.object({
  fullname: Joi.string()
    .min(2)
    .max(100),

  companyName: Joi.string()
    .allow('', null)
    .max(100),

  phone: Joi.string()
    .min(7)
    .max(20),

  email: Joi.string()
    .email()
    .allow('', null),

  address: Joi.string()
    .allow('', null)
    .max(200),

  status: Joi.string()
    .valid('Active', 'Inactive')
}).min(1);

// ================= CUSTOMER =================

exports.createCustomerSchema = Joi.object({
  fullname: Joi.string()
    .min(2)
    .max(100)
    .required(),

  invoiceNumber: Joi.string()
    .allow('', null)
    .max(50),

  phone: Joi.string()
    .min(7)
    .max(20)
    .required(),

  email: Joi.string()
    .email()
    .allow('', null),

  address: Joi.string()
    .allow('', null)
    .max(200),

  status: Joi.string()
    .valid('Active', 'Inactive')
    .default('Active')
});

exports.updateCustomerSchema = Joi.object({
  fullname: Joi.string()
    .min(2)
    .max(100),

  invoiceNumber: Joi.string()
    .allow('', null)
    .max(50),

  phone: Joi.string()
    .min(7)
    .max(20),

  email: Joi.string()
    .email()
    .allow('', null),

  address: Joi.string()
    .allow('', null)
    .max(200),

  status: Joi.string()
    .valid('Active', 'Inactive')
}).min(1);

// ================= STOCK IN =================

exports.createStockInSchema = Joi.object({
  itemName: Joi.string()
    .min(2)
    .max(150)
    .required(),

  itemCode: Joi.string()
    .min(2)
    .max(50)
    .required(),

  category: Joi.string()
    .min(2)
    .max(100)
    .required(),

  supplierId: objectIdOrEmpty,

  quantity: Joi.number()
    .min(1)
    .required(),

  unitPrice: Joi.number()
    .min(0)
    .required(),

  unit: Joi.string()
    .default('pcs'),

  expiryDate: Joi.date()
    .allow('', null),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Completed', 'Pending')
    .default('Completed')
});

exports.updateStockInSchema = Joi.object({
  itemName: Joi.string()
    .min(2)
    .max(150),

  itemCode: Joi.string()
    .min(2)
    .max(50),

  category: Joi.string()
    .min(2)
    .max(100),

  supplierId: objectIdOrEmpty,

  quantity: Joi.number()
    .min(1),

  unitPrice: Joi.number()
    .min(0),

  unit: Joi.string(),

  expiryDate: Joi.date()
    .allow('', null),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Completed', 'Pending')
}).min(1);

// ================= STOCK OUT =================

const ALLOWED_REASONS = [
  'Sale',
  'Damage',
  'Expired',
  'Return',
  'Other',
];

const ALLOWED_STOCK_OUT_STATUSES = [
  'Pending',
  'Done',
];

exports.createStockOutSchema = Joi.object({
  itemName: Joi.string()
    .min(2)
    .max(150)
    .required(),

  itemCode: Joi.string()
    .min(2)
    .max(50)
    .required(),

  quantity: Joi.number()
    .min(0.01)
    .required(),

  unit: Joi.string()
    .default('pcs'),

  reason: Joi.string()
    .valid(...ALLOWED_REASONS)
    .default('Other'),

  status: Joi.string()
    .valid(...ALLOWED_STOCK_OUT_STATUSES)
    .default('Pending'),

  note: Joi.string()
    .allow('', null)
    .max(300)
    .default(''),
});

exports.updateStockOutSchema = Joi.object({
  itemName: Joi.string()
    .min(2)
    .max(150),

  itemCode: Joi.string()
    .min(2)
    .max(50),

  quantity: Joi.number()
    .min(0.01),

  unit: Joi.string(),

  reason: Joi.string()
    .valid(...ALLOWED_REASONS),

  status: Joi.string()
    .valid(...ALLOWED_STOCK_OUT_STATUSES),

  note: Joi.string()
    .allow('', null)
    .max(300),
}).min(1);

// ================= EXPENSE =================

exports.createExpenseSchema = Joi.object({
  title: Joi.string()
    .min(2)
    .max(150)
    .required(),

  category: Joi.string()
    .min(2)
    .max(100)
    .required(),

  amount: Joi.number()
    .min(0.01)
    .required(),

  paymentMethod: Joi.string()
    .valid('Cash', 'EVC Plus', 'Bank', 'Other')
    .default('Cash'),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Paid', 'Pending')
    .default('Paid')
});

exports.updateExpenseSchema = Joi.object({
  title: Joi.string()
    .min(2)
    .max(150),

  category: Joi.string()
    .min(2)
    .max(100),

  amount: Joi.number()
    .min(0.01),

  paymentMethod: Joi.string()
    .valid('Cash', 'EVC Plus', 'Bank', 'Other'),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Paid', 'Pending')
}).min(1);

// ================= PROFIT & LOSS =================

exports.createProfitLossSchema = Joi.object({
  periodName: Joi.string()
    .min(2)
    .max(100)
    .required(),

  startDate: Joi.date()
    .required(),

  endDate: Joi.date()
    .required(),

  totalRevenue: Joi.number()
    .min(0)
    .default(0),

  totalCostOfGoods: Joi.number()
    .min(0)
    .default(0),

  totalExpenses: Joi.number()
    .min(0)
    .default(0),

  note: Joi.string()
    .allow('', null)
    .max(300)
});

exports.updateProfitLossSchema = Joi.object({
  periodName: Joi.string()
    .min(2)
    .max(100),

  startDate: Joi.date(),

  endDate: Joi.date(),

  totalRevenue: Joi.number()
    .min(0),

  totalCostOfGoods: Joi.number()
    .min(0),

  totalExpenses: Joi.number()
    .min(0),

  note: Joi.string()
    .allow('', null)
    .max(300)
}).min(1);

// ================= RETURNS =================

exports.createReturnSchema = Joi.object({
  returnNo: Joi.string()
    .trim()
    .min(2)
    .max(40)
    .optional(),

  type: Joi.string()
    .valid('Customer', 'Supplier')
    .default('Customer'),

  product: Joi.string()
    .trim()
    .min(2)
    .max(150)
    .required(),

  qty: Joi.number()
    .min(1)
    .required(),

  refundAmount: Joi.number()
    .min(0)
    .default(0),

  date: Joi.string()
    .trim()
    .allow('', null)
    .max(50),

  status: Joi.string()
    .valid('Pending', 'Approved', 'Cancelled')
    .default('Pending'),

  reason: Joi.string()
    .trim()
    .allow('', null)
    .max(200),

  note: Joi.string()
    .trim()
    .allow('', null)
    .max(300)
});

exports.updateReturnSchema = Joi.object({
  type: Joi.string()
    .valid('Customer', 'Supplier'),

  product: Joi.string()
    .trim()
    .min(2)
    .max(150),

  qty: Joi.number()
    .min(1),

  refundAmount: Joi.number()
    .min(0),

  date: Joi.string()
    .trim()
    .allow('', null)
    .max(50),

  status: Joi.string()
    .valid('Pending', 'Approved', 'Cancelled'),

  reason: Joi.string()
    .trim()
    .allow('', null)
    .max(200),

  note: Joi.string()
    .trim()
    .allow('', null)
    .max(300)
}).min(1);

// ================= SALES =================

exports.createSaleSchema = Joi.object({
  invoice: Joi.string()
    .trim()
    .min(3)
    .max(40)
    .optional(),

  customer: Joi.string()
    .trim()
    .min(2)
    .max(120)
    .required(),

  customerId: objectIdOrEmpty,

  quantity: Joi.number()
    .min(0)
    .required(),

  unitPrice: Joi.number()
    .min(0)
    .required(),

  amount: Joi.number()
    .min(0)
    .required(),

  amountPaid: Joi.number()
    .min(0)
    .optional(),

  method: Joi.string()
    .valid('Cash', 'Mobile', 'Card')
    .default('Cash'),

  items: Joi.string()
    .trim()
    .min(1)
    .max(300)
    .default('Avocado Stock'),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Paid', 'Partial', 'Pending', 'Cancelled')
    .default('Paid')
});

exports.updateSaleSchema = Joi.object({
  customer: Joi.string()
    .trim()
    .min(2)
    .max(120),

  customerId: objectIdOrEmpty,

  quantity: Joi.number()
    .min(0),

  unitPrice: Joi.number()
    .min(0),

  amount: Joi.number()
    .min(0),

  amountPaid: Joi.number()
    .min(0),

  method: Joi.string()
    .valid('Cash', 'Mobile', 'Card'),

  items: Joi.string()
    .trim()
    .min(1)
    .max(300),

  note: Joi.string()
    .allow('', null)
    .max(300),

  status: Joi.string()
    .valid('Paid', 'Partial', 'Pending', 'Cancelled')
}).min(1);

// ================= STOCK ADJUSTMENT =================

exports.createStockAdjustmentSchema = Joi.object({
  product: Joi.string()
    .trim()
    .min(2)
    .max(150)
    .required(),

  type: Joi.string()
    .valid('Increase', 'Decrease')
    .required(),

  qty: Joi.number()
    .required(),

  reason: Joi.string()
    .trim()
    .allow('', null)
    .max(200)
    .default('Stock count'),

  date: Joi.string()
    .trim()
    .allow('', null)
    .max(50),

  note: Joi.string()
    .trim()
    .allow('', null)
    .max(300)
});

exports.updateStockAdjustmentSchema = Joi.object({
  product: Joi.string()
    .trim()
    .min(2)
    .max(150),

  type: Joi.string()
    .valid('Increase', 'Decrease'),

  qty: Joi.number(),

  reason: Joi.string()
    .trim()
    .allow('', null)
    .max(200),

  date: Joi.string()
    .trim()
    .allow('', null)
    .max(50),

  note: Joi.string()
    .trim()
    .allow('', null)
    .max(300)
}).min(1);

// ================= CATEGORY =================

exports.createCategorySchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required(),

  items: Joi.number()
    .min(0)
    .default(0),

  image: Joi.string()
    .trim()
    .uri()
    .allow('', null),

  status: Joi.string()
    .valid('Active', 'Inactive')
    .default('Active')
});

exports.updateCategorySchema = Joi.object({
  name: Joi.string()
    .trim()
    .min(2)
    .max(100),

  items: Joi.number()
    .min(0),

  image: Joi.string()
    .trim()
    .uri()
    .allow('', null),

  status: Joi.string()
    .valid('Active', 'Inactive')
}).min(1);
