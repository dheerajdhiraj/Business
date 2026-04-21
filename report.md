# Project Report: My Business-Nepal

## 1. Executive Summary
**My Business-Nepal** is a sophisticated B2B marketplace platform designed to digitalize and streamline the wholesale-to-retail supply chain in Nepal. The platform serves as a centralized hub where **Wholesalers** can manage inventory, **Retailers** can discover and purchase products with localized pricing, and **Delivery Partners** can fulfill logistics in real-time.

---

## 2. Technological Landscape

The project utilizes a modern, edge-compatible stack optimized for performance and type safety.

*   **Framework**: **Next.js 16 (App Router)** - Leveraging React Server Components for performance and a unified routing structure.
*   **Language**: **TypeScript** - Ensuring end-to-end type safety from database to UI.
*   **Database**: **NeonDB (PostgreSQL)** - A serverless PostgreSQL database with branching capabilities.
*   **ORM**: **Prisma 7** - Configured for Wasm and Edge runtimes, providing a powerful type-safe query builder.
*   **Authentication**: **JWT via `jose` library** - Secure, stateless authentication using `HttpOnly` cookies, compatible with Next.js Middleware.
*   **Real-time Updates**: **Pusher** - Powering real-time notifications for orders and status changes.
*   **Validation**: **Zod** - Implementing strict schema validation for all API entry points and database operations.
*   **Asset Management**: **Cloudinary** - Efficient storage and optimization of product and profile images.
*   **Styling**: **Vanilla CSS (Global & Modules)** - Custom, high-performance styling without heavy framework overhead.

---

## 3. Core Features & Role Matrix

### 🏢 Wholesaler Dashboard
*   **Inventory Management**: Full CRUD capabilities for products, including dynamic price setting and stock tracking.
*   **Order Fulfillment**: Review incoming orders, manage status (Pending -> Accepted), and track completion.
*   **Notifications**: Real-time alerts via Pusher when new orders are placed.

### 🏪 Retailer Dashboard
*   **Product Discovery**: Geolocation-aware search to find wholesalers in the immediate vicinity.
*   **Automatic Markup**: The system automatically applies a configurable markup (e.g., 10%) on wholesaler prices for retailers.
*   **Cart & Checkout**: Multi-item cart management with atomic transaction processing during checkout.
*   **Order History**: Detailed tracking of order statuses and historical purchases.

### 🚚 Delivery Dashboard
*   **Geographic Job Listing**: Views available "Pending" orders in the delivery agent's region.
*   **Order Acceptance**: Conflict-free job claiming mechanism.
*   **Logistics Tracking**: Access to contact details and coordinates for both pickup (wholesaler) and delivery (retailer).

---

## 4. System Architecture & Workflows

### **Order Lifecycle**
1.  **Placement**: A Retailer places an order. The system starts a **Prisma Transaction** to:
    *   Verify stock availability.
    *   Deduct stock levels atomically.
    *   Create the Order and OrderItems records.
2.  **Notification**: Pusher broadcasts the event to the specific Wholesaler and the "Delivery Fleet" channel.
3.  **Acceptance**: A Delivery Partner accepts the order, assigning their ID to the record.
4.  **Completion**: Upon physical delivery, the status is updated to `completed`, triggering ledger entries for payouts.

### **Security & Access Control (RBAC)**
Secure access is enforced at the network edge using Next.js Middleware.
*   **Path Protection**: Specific dashboard routes (`/wholesaler-dashboard`, etc.) are restricted to their respective roles.
*   **Token Verification**: JWTs are verified in the middleware, preventing unauthorized access before the page even begins to render.
*   **API Hardening**: Rate limiting is applied to sensitive endpoints (e.g., login, order placement) based on IP address.

---

## 5. Data Model Insights
The relational schema is designed for double-entry integrity:
*   **Wallet Transactions**: Every financial movement (deductions for orders, wholesaler credits) is recorded in a separate `WalletTransaction` table to ensure an audit trail.
*   **Configurations**: A flexible `Config` table allows system-wide parameters (like markup percentages) to be adjusted without code changes.

---

## 6. Developer & Deployment Guide

### **Local Configuration**
*   **Database Sync**: The project uses Prisma 7's new configuration pattern. To sync the database, use:
    ```bash
    npx prisma db push
    ```
*   **Prisma Client**: The client is generated in an edge-compatible format:
    ```bash
    npx prisma generate
    ```

### **Running the Application**
1. Ensure `.env.local` is populated with `DATABASE_URL` (Neon), `JWT_SECRET`, and `PUSHER` credentials.
2. Execute `npm run dev` to start the local development environment.

---
*Report generated on 2026-04-21 by Antigravity AI.*
