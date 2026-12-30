
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const path = require('path');

const usersRoutes = require('./routes/usersRoutes');
const suppliersRoutes = require('./routes/suppliersRoutes');
const customersRoutes = require('./routes/customersRoutes');
const stockInRoutes = require('./routes/stockInRoutes');
const stockOutRoutes = require('./routes/stockOutRoutes');
const expensesRoutes = require('./routes/expensesRoutes');
const profitLossRoutes = require('./routes/profitLossRoutes');
const reportRoutes = require('./routes/reportRoutes');
const salesRoutes = require('./routes/salesRoutes');
const stockAdjustmentRoutes = require('./routes/stockAdjustmentRoutes');
const returnsRoutes = require('./routes/returnsRoutes');
const categoriesRoutes = require('./routes/categoriesRoutes');
const app = express();

app.use(cors());
app.use(express.json());

// Health Check
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'FreshStock API is running!'
    });
});

app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'FreshStock API is running!'
    });
});

// Connect MongoDB before API requests
app.use('/api', async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error('Database Connection Failed:', error.message);

        return res.status(503).json({
            success: false,
            message: 'Database connection failed. Please try again.'
        });
    }
});

// API Routes
app.use('/api/users', usersRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/stockin', stockInRoutes);
app.use('/api/stockout', stockOutRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/profitloss', profitLossRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/stock-adjustments', stockAdjustmentRoutes);
app.use('/api/returns', returnsRoutes);
app.use('/api/categories', categoriesRoutes);


// Allow browser to access uploaded images
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
);

// Local development only
if (require.main === module) {
    const PORT = process.env.PORT || 7000;

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
