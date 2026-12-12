# 🛒 ShopHub – E-Commerce Management System

ShopHub is a full-stack e-commerce application built using FastAPI, MySQL, HTML, CSS, and JavaScript. It provides a customer shopping platform and a dedicated admin dashboard for managing products, orders, and inventory.


## 🌐 Live Demo

- [Live Website](https://shophub-ecommerce-zzve.onrender.com)
- [API Documentation](https://shophub-ecommerce-zzve.onrender.com/docs)

> Hosted on Render with TiDB Cloud database.
> The first request may take some time due to free-tier hosting.


## 🚀 Features

### Customer Module

- User registration and login
- JWT-based authentication
- Product browsing with images
- Product search and category filtering
- Shopping cart management
- Quantity updates and product removal
- Order checkout
- Order history and status tracking
- Responsive user interface

### Admin Module

- Role-based access control
- Admin dashboard with statistics
- Add, update, and delete products
- Product image management
- Customer order management
- Order status updates
- Inventory management
- Low-stock and out-of-stock indicators

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Python | Programming language |
| FastAPI | Backend REST APIs |
| MySQL | Relational database |
| SQLAlchemy | Object Relational Mapping |
| JWT | Authentication |
| Argon2 | Password hashing |
| HTML5 | Frontend structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Swagger UI | API documentation and testing |
| Git & GitHub | Version control |

## 📁 Project Structure

```text
ShopHub-ECommerce/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── auth.py
│   ├── auth_routes.py
│   ├── product_routes.py
│   ├── cart_routes.py
│   └── order_routes.py
├── frontend/
│   ├── images/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── admin.html
│   ├── admin.css
│   └── admin.js
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## ⚙️ Installation and Setup

### 1. Create a virtual environment

```bash
python -m venv venv
```

Activate on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Create the MySQL database

```sql
CREATE DATABASE shophub;
```

### 4. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=shophub
SECRET_KEY=your_generated_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Generate a secure secret key:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Never commit the `.env` file to GitHub.

### 5. Run the application

```bash
uvicorn app.main:app --reload
```

Database tables are created automatically during application startup.

## 🌐 Application URLs

| Page | URL |
|---|---|
| Customer Website | http://127.0.0.1:8000 |
| Admin Dashboard | http://127.0.0.1:8000/admin |
| Swagger API Documentation | http://127.0.0.1:8000/docs |
| ReDoc Documentation | http://127.0.0.1:8000/redoc |

## 👤 Admin Account Setup

Register an account through the application. Then assign the admin role using MySQL:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'your_admin_email@example.com';
```

Log in again to access the admin dashboard.

## 📡 API Endpoints

### Authentication

| Method | Endpoint |
|---|---|
| POST | /auth/register |
| POST | /auth/login |
| GET | /auth/me |
| GET | /auth/admin |

### Products

| Method | Endpoint |
|---|---|
| GET | /products |
| GET | /products/{product_id} |
| POST | /products |
| PUT | /products/{product_id} |
| DELETE | /products/{product_id} |

### Shopping Cart

| Method | Endpoint |
|---|---|
| POST | /cart/add |
| GET | /cart |
| PUT | /cart/{cart_item_id} |
| DELETE | /cart/{cart_item_id} |
| DELETE | /cart |

### Orders

| Method | Endpoint |
|---|---|
| POST | /orders/checkout |
| GET | /orders/my-orders |
| GET | /orders/all |
| GET | /orders/{order_id} |
| PUT | /orders/{order_id}/status |

## 🗄️ Database Tables

- users
- products
- cart_items
- orders
- order_items

## 🔐 Security Features

- JWT-based authentication
- Argon2 password hashing
- Role-based authorization
- User-specific cart and order access
- Environment-based configuration
- Input validation
- Stock validation during checkout
- Transaction rollback on checkout failure

## 📦 Order Workflow

Pending → Confirmed → Shipped → Delivered

## 🔮 Future Enhancements

- Online payment gateway integration
- Product reviews and ratings
- Wishlist functionality
- Email notifications
- Product recommendations
- Cloud deployment
- Automated testing

## 📌 Project Note

This application is developed as a learning and portfolio project. Checkout is demonstration-based and does not process real payments. Additional security hardening and testing are required before production deployment.

## 👨‍💻 Developer

**Prudhvi Hemanth**

GitHub: https://github.com/prudhvihemanth7

## ⭐ Support

If you find this project useful, consider giving the repository a star.