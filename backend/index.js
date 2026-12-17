console.log('🚀 Starting backend...');
console.log('📦 Loading dependencies...');

import express from "express";
import cors from "cors";
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('📂 Loading routes...');
import authRoutes from './src/routes/authRoutes.js';
console.log('✅ authRoutes loaded');
import userRoutes from './src/routes/userRoutes.js';
console.log('✅ userRoutes loaded');
import courseRoutes from './src/routes/courseRoutes.js';
console.log('✅ courseRoutes loaded');
import categoryRoutes from './src/routes/categoryRoutes.js';
console.log('✅ categoryRoutes loaded');
import studentRoutes from './src/routes/studentRoutes.js';
console.log('✅ studentRoutes loaded');
import reviewRoutes from './src/routes/reviewRoutes.js';
console.log('✅ reviewRoutes loaded');
import couponRoutes from './src/routes/couponRoutes.js';
console.log('✅ couponRoutes loaded');
import instructorRequestRoutes from './src/routes/instructorRequestRoutes.js';
console.log('✅ instructorRequestRoutes loaded');
import wishlistRoutes from './src/routes/wishlistRoutes.js';
console.log('✅ wishlistRoutes loaded');
import cartRoutes from './src/routes/cartRoutes.js';
console.log('✅ cartRoutes loaded');
import orderRoutes from './src/routes/orderRoutes.js';
console.log('✅ orderRoutes loaded');
import adminRoutes from './src/routes/adminRoutes.js';
console.log('✅ adminRoutes loaded');
import instructorRoutes from './src/routes/instructorRoutes.js';
console.log('✅ instructorRoutes loaded');
import { errorHandler } from './src/middleware/errorHandler.js';
console.log('✅ errorHandler loaded');

const app = express();
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/courses", courseRoutes);
app.use("/categories", categoryRoutes);
app.use("/students", studentRoutes);
app.use("/reviews", reviewRoutes);
app.use("/coupons", couponRoutes);
app.use("/instructor-requests", instructorRequestRoutes);
app.use("/wishlist", wishlistRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);
app.use("/admin", adminRoutes);
app.use("/instructor", instructorRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`✅ Backend running on port ${PORT}`);
    console.log(`🌍 Server available at http://localhost:${PORT}`);
}).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use!`);
        console.error(`💡 Please stop the process using port ${PORT} or change the PORT in .env`);
        console.error(`💡 To find and kill the process: lsof -ti:${PORT} | xargs kill -9`);
    } else {
        console.error('❌ Error starting server:', err);
    }
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Promise Rejection:', err);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    process.exit(1);
});