const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Product = require('./models/Product');
const User = require('./models/User');
const connectDB = require('./config/db');

const products = [
  { name: 'Wireless Bluetooth Earbuds', description: 'Premium sound quality with 24hr battery life and active noise cancellation.', price: 1999, category: 'Electronics', stock: 50, image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400' },
  { name: 'Men\'s Casual T-Shirt', description: 'Soft cotton blend, available in multiple colors. Perfect for everyday wear.', price: 499, category: 'Clothing', stock: 100, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400' },
  { name: 'JavaScript: The Good Parts', description: 'A must-read guide to the powerful, expressive, and reliable features of JavaScript.', price: 399, category: 'Books', stock: 30, image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400' },
  { name: 'Smart LED Desk Lamp', description: 'Touch control with 3 color modes, USB charging port, and adjustable brightness.', price: 899, category: 'Home', stock: 25, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400' },
  { name: 'Yoga Mat Pro', description: 'Non-slip, eco-friendly 6mm thick mat for yoga, pilates, and floor exercises.', price: 799, category: 'Sports', stock: 40, image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400' },
  { name: 'Mechanical Gaming Keyboard', description: 'TKL layout, RGB backlit, blue switches with tactile feedback. Plug & play.', price: 2499, category: 'Electronics', stock: 15, image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400' },
  { name: 'Running Shoes', description: 'Lightweight, breathable mesh upper with cushioned sole for long-distance running.', price: 1799, category: 'Sports', stock: 35, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400' },
  { name: 'Stainless Steel Water Bottle', description: '1L double-wall insulated bottle, keeps drinks cold 24hr or hot 12hr.', price: 599, category: 'Home', stock: 60, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400' },
];

const adminUser = {
  name: 'Admin',
  email: 'admin@shopnest.com',
  password: 'admin123',
  role: 'admin',
};

const seed = async () => {
  await connectDB();
  try {
    await Product.deleteMany();
    await User.deleteMany();
    await Product.insertMany(products);
    await User.create(adminUser);
    console.log('✅ Database seeded successfully!');
    console.log('📧 Admin: admin@shopnest.com | 🔑 Password: admin123');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
};

seed();
