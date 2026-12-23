require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const usersRoutes = require('./routes/usersRoutes');
const suppliersRoutes = require('./routes/suppliersRoutes');
const customersRoutes = require('./routes/customersRoutes');
const stockInRoutes = require('./routes/stockInRoutes');
const stockOutRoutes = require('./routes/stockOutRoutes');
const expensesRoutes = require('./routes/expensesRoutes');
const profitLossRoutes = require('./routes/profitLossRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.status(200).json({ success: true, message: 'FreshStock-Management-System-Api is running' });
});

app.use('/api/users', usersRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/stockin', stockInRoutes);
app.use('/api/stockout', stockOutRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/profitloss', profitLossRoutes);
app.use('/api/reports', reportRoutes);

const PORT = process.env.PORT || 7000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
