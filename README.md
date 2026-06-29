# 🛍 ShopNest — CodeAlpha E-commerce Store (Task 1)

A full-stack e-commerce application built with **Express.js**, **MongoDB (Mongoose)**, and **Vanilla JavaScript**.

## 🚀 Tech Stack

| Layer     | Tech                        |
|-----------|-----------------------------|
| Frontend  | HTML, CSS, JavaScript (SPA) |
| Backend   | Node.js, Express.js         |
| Database  | MongoDB + Mongoose           |
| Auth      | JWT + bcryptjs              |

## ✅ Features

- **Product Listings** — search, filter by category, sort by price, pagination
- **Product Details** — full detail page with reviews & star ratings
- **Shopping Cart** — add/remove items, update quantities, persistent via localStorage
- **Order Processing** — shipping address, payment method selection, stock management
- **User Auth** — register, login, JWT-protected routes
- **My Orders** — order history with status tracking
- **Admin Panel** — add/edit/delete products, manage all orders & statuses

## 📁 Project Structure

```
CodeAlpha_EcommerceStore/
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js
│   │   └── orderController.js
│   ├── middleware/auth.js     # JWT middleware
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   └── Order.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   └── orders.js
│   ├── seed.js                # Sample data seeder
│   ├── server.js              # Entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

## ⚙️ Setup & Run

### Prerequisites
- Node.js (v18+)
- MongoDB running locally OR MongoDB Atlas URI

### 1. Clone & Install
```bash
cd backend
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env and set your MONGO_URI and JWT_SECRET
```

### 3. Seed Sample Data
```bash
node seed.js
# Creates 8 sample products + admin user
# Admin: admin@shopnest.com / admin123
```

### 4. Start Server
```bash
npm run dev     # Development (nodemon)
npm start       # Production
```

### 5. Open App
Visit: **http://localhost:5000**

## 🔌 API Endpoints

| Method | Route                        | Access  | Description          |
|--------|------------------------------|---------|----------------------|
| POST   | /api/auth/register           | Public  | Register user        |
| POST   | /api/auth/login              | Public  | Login user           |
| GET    | /api/auth/me                 | Private | Get profile          |
| GET    | /api/products                | Public  | Get all products     |
| GET    | /api/products/:id            | Public  | Get single product   |
| POST   | /api/products                | Admin   | Create product       |
| PUT    | /api/products/:id            | Admin   | Update product       |
| DELETE | /api/products/:id            | Admin   | Delete product       |
| POST   | /api/products/:id/reviews    | Private | Add review           |
| POST   | /api/orders                  | Private | Place order          |
| GET    | /api/orders/my               | Private | Get my orders        |
| GET    | /api/orders                  | Admin   | Get all orders       |
| PUT    | /api/orders/:id/status       | Admin   | Update order status  |

## 🎓 CodeAlpha Internship — Task 1
GitHub repo: `CodeAlpha_EcommerceStore`
