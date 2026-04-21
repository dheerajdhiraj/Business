# My Business-Nepal: Complete Project Report

## 1. Executive Summary
**My Business-Nepal** is a cloud-native Business-to-Business (B2B) marketplace platform meticulously designed to bridge the gap between Wholesalers, Retailers, and Delivery Partners across Nepal. It fosters a streamlined supply chain where wholesalers list products, retailers search and purchase them based on location, and delivery personnel manage the final mile logistics.

---

## 2. Technology Stack & Architecture

The project has recently undergone an architectural modernization to ensure type safety, scalability, and enhanced security suitable for edge runtimes.

* **Core Framework:** Next.js 16 (App Router)
* **Language:** TypeScript
* **Database & ORM:** NeonDB (Serverless PostgreSQL) configured with Prisma ORM
* **Authentication:** JWT via the `jose` library (Edge compatible for Next.js Middleware)
* **Validation:** Zod (for strict request body payload validation)
* **Styling:** Vanilla CSS (CSS Modules & Globals)
* **Asset Storage:** Cloudinary
* **Real-time & Events:** Pusher (WebSockets) & Google Cloud Functions

### **Structural Highlights**
* Fully compatible with serverless Edge environments (Vercel / Cloudflare).
* Strict separation of API routes under `src/app/api/`.
* Distinct sub-applications for different roles (e.g., `/retailer-dashboard`, `/wholesaler-dashboard`, `/delivery-dashboard`).

---

## 3. Database Schema Overview

The robust relational schema is managed by **Prisma** (`prisma/schema.prisma`):

* **Users (`users`)**: Centralized profile for all roles. Tracks `role` (Admin, Wholesaler, Retailer, Delivery), `wallet_balance` via `Decimal`, and `latitude`/`longitude` for geolocation logic.
* **Products (`products`)**: Managed by Wholesalers. Includes `base_price`, `quantity`, and an array of `images` (JSON).
* **Orders (`orders`)**: Represents the marketplace transaction. Captures `retailer_id`, `wholesaler_id`, and `delivery_person_id`. Stores pricing logic (`total_wholesaler_price` vs `total_retailer_price`) independently, and holds distinct pickup and delivery coordinates.
* **Order Items (`order_items`)**: Tracks the exact state of individual products ordered at the time of purchase.
* **Wallet Transactions (`wallet_transactions`)**: Double-entry ledger for wallet top-ups, order deductions, and supplier credits (`TransactionType: credit | debit`).
* **Notifications & Refresh Tokens**: Manage real-time alerts and maintain long-lived secure session mechanisms.

---

## 4. System Roles and Primary Workflows

### 🏢 Wholesaler
- **Capabilities**: Wholesalers upload their catalogs with base pricing and maintain inventory levels.
- **Workflow**: Receive order requests, process them for pickup, and receive secure payouts into their wallets once an order reaches a completed state.

### 🏪 Retailer
- **Capabilities**: Proximity-based discovery limits products to active wholesalers nearby.
- **Workflow / Economics**: A flat, system-configured markup (e.g., 10%) is visually overlaid onto the base price. Retailers fund their digital wallets, add items to their carts, and execute immediate blockchain-style ledger deductions at checkout.

### 🚚 Delivery Partner
- **Capabilities**: Real-time view of `pending` or `accepted` orders geographically nearby.
- **Workflow**: Delivery drivers log in, accept an order, handle the physical movement from the `pickup_latitude/longitude` to the `delivery_latitude/longitude`, and confirm completion.

---

## 5. Security & Authentication Flow

* **Secure Cookies**: Tokens are generated using Edge-compatible `jose` and persisted exclusively through `HttpOnly`, `Secure` cookies.
* **Middleware Enforcement**: Next.js Edge Middleware (`src/middleware.ts`) inspects route access matching Next.js App Router paths to strictly enforce Role-Based Access Control (RBAC). A Retailer cannot navigate to a Wholesaler dashboard.
* **API Validation**: `zod` schemas exist across core API routes to prevent injection or malformed data before hitting Prisma.

---

## 6. Project Directory Structure

```text
📁 My Business-Nepal
├── 📁 prisma                # Prisma schema and migrations
│   └── schema.prisma        # Golden truth for DB structure
├── 📁 src                   
│   ├── 📁 app               # Next.js 16 App Router
│   │   ├── 📁 api           # Backend API Controllers (auth, cart, orders)
│   │   ├── 📁 components    # Reusable React UI blocks
│   │   ├── 📁 lib           # DB Connectors (Prisma client), Utils
│   │   ├── 📁 hooks         # React hooks
│   │   └── (Dashboards)     # Role-specific UI sub-trees
│   └── middleware.ts        # Edge auth enforcement
├── package.json             # Scripts & dependencies
└── .env                     # Secrets (NextJS Neon, JWT, Cloudinary)
```

---

## 7. Local Development Guide

### Prerequisites
1. Node.js 18+ 
2. A NeonDB PostgreSQL connection string
3. Optional: Cloudinary & Pusher credentials for full feature-set

### Setup Steps
1. **Environment Variables**: Copy `.env.example` logic into your local `.env.local`
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Database Initialization**: Push the current schema to your SQL Database.
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. **Boot Application**:
   ```bash
   npm run dev
   ```
   The platform app will run at `http://localhost:3000`.

---
*Generated by Antigravity AI Project Auditor*
