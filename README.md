# Inventory Management System

A backend system for managing inventory with configurable outflow strategies (FIFO, FEFO, BATCH).

## 📋 Features

- ✅ **Configurable Inventory Strategies**
  - FIFO (First In First Out)
  - FEFO (First Expiry First Out)  
  - BATCH (Specific batch selection)

- ✅ **Inventory Management**
  - Stock inward with batch tracking
  - Multi-batch support
  - Expiry date tracking
  - Cost price tracking

-✅ **Sale Processing**
  - Automatic inventory deduction
  - Transaction-safe operations
  - Partial batch consumption
  - Detailed deduction tracking

- ✅ **Edge Case Handling**
  - Insufficient stock validation
  - Expired batch exclusion (FEFO)
  - Negative stock prevention
  - Concurrent sale protection

## 🛠️ Tech Stack

- **Runtime:** Node.js 16+
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Architecture:** Strategy Pattern for extensibility

## 🚀 Setup Instructions

### 1. Prerequisites

- Node.js 16 or higher
- PostgreSQL 12 or higher
- npm or yarn

### 2. Installation

```bash
# Clone repository
git clone <your-repo-url>
cd inventory-management

# Install dependencies
npm install

# Copy environment template
cp .env.example .env
```

### 3. Database Setup

Update `.env` with your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=inventory_db
DB_USER=postgres
DB_PASSWORD=your_password
PORT=3000
```

Create database and run schema:

```bash
# Create database
createdb inventory_db

# Or using psql
psql -U postgres
CREATE DATABASE inventory_db;
\q

# Run schema
psql -U postgres -d inventory_db -f database/schema.sql
```

### 4. Start Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### 1. Configure Inventory Strategy

**Endpoint:** `POST /business/:business_id/inventory-config`

**Description:** Set inventory outflow mode for a business

**Request:**
```json
POST /business/b0000001-0000-0000-0000-000000000001/inventory-config
Content-Type: application/json

{
  "out_mode": "FIFO"
}
```

**Valid Modes:** `FIFO`, `FEFO`, `BATCH`

**Response:**
```json
{
  "success": true,
  "data": {
    "business_id": "b0000001-0000-0000-0000-000000000001",
    "business_name": "Business A",
    "out_mode": "FIFO"
  }
}
```

---

### 2. Add Inventory (Inward)

**Endpoint:** `POST /inventory/inward`

**Description:** Add stock in batches

**Request:**
```json
POST /inventory/inward
Content-Type: application/json

{
  "business_id": "b0000001-0000-0000-0000-000000000001",
  "product_id": "p0000001-0000-0000-0000-000000000001",
  "batch_no": "BATCH-001",
  "quantity": 100,
  "purchase_date": "2025-01-01",
  "expiry_date": "2025-06-01",
  "cost_price": 50.00
}
```

**Fields:**
- `expiry_date` is optional (null for non-perishable items)
- `quantity` must be positive integer
- `cost_price` must be non-negative

**Response:**
```json
{
  "success": true,
  "message": "Inventory added successfully",
  "data": {
    "batch_id": "...",
    "batch_no": "BATCH-001",
    "quantity": 100,
    "purchase_date": "2025-01-01",
    "expiry_date": "2025-06-01",
    "cost_price": 50.00
  }
}
```

---

### 3. Create Sale

**Endpoint:** `POST /sales`

**Description:** Create sale and deduct inventory based on configured strategy

**Request (FIFO/FEFO mode):**
```json
POST /sales
Content-Type: application/json

{
  "business_id": "b0000001-0000-0000-0000-000000000001",
  "product_id": "p0000001-0000-0000-0000-000000000001",
  "quantity": 15
}
```

**Request (BATCH mode):**
```json
POST /sales
Content-Type: application/json

{
  "business_id": "b0000003-0000-0000-0000-000000000003",
  "product_id": "p0000002-0000-0000-0000-000000000002",
  "quantity": 10,
  "batch_no": "BATCH-SPECIFIC-01"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Sale created successfully",
  "data": {
    "sale_id": "...",
    "sale_number": "SALE-2025-0001",
    "business_id": "b0000001-0000-0000-0000-000000000001",
    "product_id": "p0000001-0000-0000-0000-000000000001",
    "product_name": "Product A",
    "total_quantity": 15,
    "sale_date": "2025-01-13T12:30:00.000Z",
    "strategy_used": "FIFO",
    "deductions": [
      {
        "batch_no": "BATCH-01",
        "quantity": 10
      },
      {
        "batch_no": "BATCH-02",
        "quantity": 5
      }
    ]
  }
}
```

---

### 4. Get Stock Summary (Bonus)

**Endpoint:** `GET /inventory/summary`

**Description:** View current stock levels by product

**Request:**
```
GET /inventory/summary?business_id=b0000001-0000-0000-0000-000000000001&product_id=p0000001-0000-0000-0000-000000000001
```

**Response:**
```json
{
  "success": true,
  "data": {
    "business_id": "b0000001-0000-0000-0000-000000000001",
    "product_id": "p0000001-0000-0000-0000-000000000001",
    "total_quantity": 45,
    "available_quantity": 45,
    "expired_quantity": 0,
    "batch_count": 3,
    "batches": [
      {
        "batch_no": "BATCH-01",
        "quantity": 10,
        "initial_quantity": 10,
        "purchase_date": "2025-01-01",
        "expiry_date": null,
        "cost_price": 100.00,
        "is_expired": false
      }
    ]
  }
}
```

---

### 5. Get Sale Details

**Endpoint:** `GET /sales/:sale_id`

**Description:** Retrieve sale details

**Request:**
```
GET /sales/550e8400-e29b-41d4-a716-446655440000
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "sale_number": "SALE-2025-0001",
    "business_id": "...",
    "product_id": "...",
    "total_quantity": 15,
    "sale_date": "2025-01-13T12:30:00.000Z",
    "business_name": "Business A",
    "inventory_out_mode": "FIFO",
    "product_code": "P001",
    "product_name": "Product A",
    "deductions": [
      {
        "quantity": 10,
        "batch_no": "BATCH-01"
      },
      {
        "quantity": 5,
        "batch_no": "BATCH-02"
      }
    ]
  }
}
```

## 🔧 Business Logic

### FIFO (First In First Out)
- Sorts batches by `purchase_date` ASC
- Consumes oldest stock first
- Prevents inventory aging

**Example:**
```
Batches: [BATCH-01: 10 (2025-01-01), BATCH-02: 20 (2025-01-05)]
Sale: 15 units
Result: Deduct 10 from BATCH-01, 5 from BATCH-02
```

### FEFO (First Expiry First Out)
- Sorts batches by `expiry_date` ASC
- Ignores expired batches (expiry_date < current_date)
- Minimizes wastage

**Example:**
```
Batches: [BATCH-A: 10 (exp: 2025-03-01), BATCH-B: 15 (exp: 2025-06-01)]
Sale: 12 units
Result: Deduct 10 from BATCH-A, 2 from BATCH-B
```

### BATCH (Explicit Selection)
- Deducts only from specified batch
- Fails if batch has insufficient quantity
- Useful for quality control, recalls

**Example:**
```
Request: 10 units from BATCH-SPECIFIC-01
Batch has: 25 units
Result: Deduct 10 from BATCH-SPECIFIC-01
```

## 🗄️ Database Schema

### Tables

1. **businesses** - Business entities with inventory strategy
2. **products** - Product catalog
3. **inventory_batches** - Stock batches with quantity tracking
4. **sales** - Sale records
5. **sale_items** - Deduction details (which batches were used)

### Key Constraints

- `inventory_batches.quantity >= 0` - Prevents negative stock
- `UNIQUE(business_id, product_id, batch_no)` - Prevents duplicate batches
- Foreign keys with CASCADE delete for data integrity
- Row-level locking (FOR UPDATE) during sales for concurrency safety

## 🧪 Testing

### Sample Data

The schema includes sample data for testing:

- **Business A** (FIFO mode) - 3 batches of Product A
- **Business B** (FEFO mode) - 3 batches of Product C (perishable)
- **Business C** (BATCH mode) - 2 batches of Product B

### Test Scenarios

#### Test 1: FIFO Sale
```bash
curl -X POST http://localhost:3000/sales \
  -H "Content-Type: application/json" \
  -d '{
    "business_id": "b0000001-0000-0000-0000-000000000001",
    "product_id": "p0000001-0000-0000-0000-000000000001",
    "quantity": 25
  }'
```

Expected: Deducts 10 from BATCH-01, 15 from BATCH-02

#### Test 2: FEFO Sale
```bash
curl -X POST http://localhost:3000/sales \
  -H "Content-Type: application/json" \
  -d '{
    "business_id": "b0000002-0000-0000-0000-000000000002",
    "product_id": "p0000003-0000-0000-0000-000000000003",
    "quantity": 12
  }'
```

Expected: Deducts from batch expiring earliest (BATCH-EXP-02 first)

#### Test 3: BATCH Sale
```bash
curl -X POST http://localhost:3000/sales \
  -H "Content-Type: application/json" \
  -d '{
    "business_id": "b0000003-0000-0000-0000-000000000003",
    "product_id": "p0000002-0000-0000-0000-000000000002",
    "quantity": 10,
    "batch_no": "BATCH-SPECIFIC-01"
  }'
```

Expected: Deducts 10 from BATCH-SPECIFIC-01

#### Test 4: Insufficient Stock
```bash
curl -X POST http://localhost:3000/sales \
  -H "Content-Type: application/json" \
  -d '{
    "business_id": "b0000001-0000-0000-0000-000000000001",
    "product_id": "p0000001-0000-0000-0000-000000000001",
    "quantity": 1000
  }'
```

Expected: Error 400 - "Insufficient stock"

## 🏗️ Architecture

### Strategy Pattern

The system uses the **Strategy Pattern** for extensibility:

```
InventoryStrategy (base)
├── FIFOStrategy
├── FEFOStrategy
└── BATCHStrategy
```

**Adding a new strategy (e.g., LIFO):**

1. Create `LIFOStrategy.js` extending `InventoryStrategy`
2. Implement `selectBatches()` method
3. Register in `StrategyFactory.js`
4. Update database constraint to allow 'LIFO'

Example:
```javascript
class LIFOStrategy extends InventoryStrategy {
  async selectBatches(client, businessId, productId, quantity) {
    const batches = await this.fetchAvailableBatches(
      client, businessId, productId,
      'purchase_date DESC' // Newest first
    );
    return this.allocateQuantity(batches, quantity);
  }
}
```

## 📦 Project Structure

```
inventory-management/
├── src/
│   ├── config/
│   │   └── database.js          # Database connection & transactions
│   ├── strategies/
│   │   ├── InventoryStrategy.js # Base strategy class
│   │   ├── FIFOStrategy.js      # FIFO implementation
│   │   ├── FEFOStrategy.js      # FEFO implementation
│   │   ├── BATCHStrategy.js     # BATCH implementation
│   │   └── StrategyFactory.js   # Strategy instantiation
│   ├── services/
│   │   ├── SaleService.js       # Sale business logic
│   │   └── InventoryService.js  # Inventory operations
│   ├── routes/
│   │   ├── business.routes.js   # Business endpoints
│   │   ├── inventory.routes.js  # Inventory endpoints
│   │   └── sales.routes.js      # Sales endpoints
│   └── server.js                # Main Express app
├── database/
│   └── schema.sql               # Database schema + sample data
├── .env.example                 # Environment template
├── package.json
└── README.md
```

## ⚠️ Assumptions & Trade-offs

### Assumptions
1. Each business has one inventory strategy (not per-product)
2. Batch numbers are unique per business-product combination
3. Sales are final (no returns/refunds in scope)
4. Timestamps are in UTC
5. Currency is handled as decimal (no multi-currency)

### Trade-offs
1. **Performance vs Correctness**
   - Used row-level locking for accuracy
   - May reduce throughput under high concurrency
   - Acceptable for inventory integrity

2. **Strategy Scope**
   - Business-level strategy is simpler
   - Could be extended to product-level if needed

3. **Batch Uniqueness**
   - Unique constraint on (business_id, product_id, batch_no)
   - Prevents accidental duplicates
   - Different businesses can reuse batch numbers

## 🚨 Edge Cases Handled

1. ✅ Insufficient stock - Returns error with available quantity
2. ✅ Expired batches (FEFO) - Automatically excluded
3. ✅ Batch not found (BATCH mode) - Returns 404
4. ✅ Negative stock - Database constraint prevents
5. ✅ Concurrent sales - Row-level locking prevents race conditions
6. ✅ Partial batch consumption - Correctly splits across batches

## 📝 Development Notes

**Approximate time taken:** ~12 hours (setup, implementation, testing, documentation)

**Key decisions:**
- Used PostgreSQL for ACID compliance
- Strategy pattern for easy extensibility
- Transaction-based sale processing for data integrity
- Comprehensive error handling with meaningful messages

## 📧 Contact

For questions or issues, please contact:
- [Your Name]
- [Your Email]

---

**Note:** This is a machine test submission for Hancod Backend Developer position.
