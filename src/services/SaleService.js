const { transaction } = require('../config/database');
const StrategyFactory = require('../strategies/StrategyFactory');
const Business = require('../models/Business');
const Product = require('../models/Product');
const InventoryBatch = require('../models/InventoryBatch');
const Sale = require('../models/Sale');

/**
 * SaleService - Business logic for sales
 * 
 * Responsibility: Orchestrate sale creation with transaction safety
 * - Uses Models for data access
 * - Implements business rules
 * - Handles transactions
 */
class SaleService {
  /**
   * Generate unique sale number
   * Format: SALE-YYYY-####
   */
  generateSaleNumber() {
    // Get current year for sale number prefix
    const year = new Date().getFullYear();

    // Generate random 4-digit number (0000-9999)
    // padStart ensures always 4 digits (e.g., 0042 not 42)
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');

    // Return formatted sale number like SALE-2026-0042
    return `SALE-${year}-${random}`;
  }

  /**
   * Create sale with inventory deduction
   * 
   * This is the CORE business logic - handles entire sale flow with ACID compliance
   */
  async createSale(businessId, productId, quantity, options = {}) {
    // Start PostgreSQL transaction - ensures all-or-nothing execution
    // If ANY step fails, EVERYTHING rolls back automatically
    return await transaction(async (client) => {

      // ========================================
      // STEP 1: Lock business and get strategy
      // ========================================

      // Call Business.findByIdForUpdate() to:
      // 1. Fetch business record from database
      // 2. Lock the row using FOR UPDATE (prevents concurrent modifications)
      // 3. Get the inventory_out_mode (FIFO/FEFO/BATCH)
      const business = await Business.findByIdForUpdate(client, businessId);

      // Validate business exists - if not, throw error to rollback transaction
      if (!business) {
        throw new Error(`Business with ID '${businessId}' not found`);
      }

      // Log for debugging - shows which business and what strategy
      console.log(`Creating sale for business: ${business.name}, mode: ${business.inventory_out_mode}`);

      // ========================================
      // STEP 2: Verify product exists
      // ========================================

      // Call Product.findByIdInTransaction() to fetch product details
      // We pass 'client' to make this part of the transaction
      const product = await Product.findByIdInTransaction(client, productId);

      // Validate product exists - can't sell a non-existent product
      if (!product) {
        throw new Error(`Product with ID '${productId}' not found`);
      }

      // ========================================
      // STEP 3: Select batches using Strategy Pattern
      // ========================================

      // Call StrategyFactory.getStrategy() to get the right strategy instance
      // It returns FIFOStrategy, FEFOStrategy, or BATCHStrategy based on business.inventory_out_mode
      const strategy = StrategyFactory.getStrategy(business.inventory_out_mode);

      // Call strategy.selectBatches() to determine which batches to use
      // Returns array of { batchId, batchNo, quantity } objects
      // Each strategy has different logic:
      // - FIFO: Selects oldest batches first (by purchase_date)
      // - FEFO: Selects batches expiring soonest (by expiry_date)
      // - BATCH: Selects specific batch from options.batch_no
      const deductions = await strategy.selectBatches(
        client,        // Transaction client for database queries
        businessId,    // Filter batches by business
        productId,     // Filter batches by product
        quantity,      // How much total quantity needed
        options        // Additional options (e.g., batch_no for BATCH mode)
      );

      // ========================================
      // STEP 4: Validate total quantity matches
      // ========================================

      // Use reduce() to sum all quantities from deductions array
      // This ensures strategy returned exactly the right amount
      const totalDeducted = deductions.reduce((sum, d) => sum + d.quantity, 0);

      // Sanity check - if totals don't match, strategy has a bug
      if (totalDeducted !== quantity) {
        throw new Error(`Quantity mismatch. Requested: ${quantity}, Deducted: ${totalDeducted}`);
      }

      // ========================================
      // STEP 5: Create sale record in database
      // ========================================

      // Call Sale.create() to insert new sale record
      // This creates the main 'sales' table entry
      const sale = await Sale.create(client, {
        sale_number: this.generateSaleNumber(),  // Call generateSaleNumber() for unique ID
        business_id: businessId,                  // Link to business making the sale
        product_id: productId,                    // Link to product being sold
        total_quantity: quantity                  // Total quantity for this sale
      });

      // ========================================
      // STEP 6: Deduct inventory from batches
      // ========================================

      // Loop through each deduction (one sale can use multiple batches)
      // For EACH batch, we must:
      // 1. Reduce its quantity in inventory_batches table
      // 2. Create audit record in sale_items table
      for (const deduction of deductions) {

        // Call InventoryBatch.decrementQuantity() to reduce batch quantity
        // Uses UPDATE with WHERE condition to prevent negative stock:
        // UPDATE ... WHERE id = X AND quantity >= Y
        // Returns null if update fails (concurrent modification or insufficient stock)
        const updated = await InventoryBatch.decrementQuantity(
          client,              // Transaction client
          deduction.batchId,   // Which batch to update (UUID)
          deduction.quantity   // How much to subtract
        );

        // Check if decrement succeeded - if null, another sale took the stock
        if (!updated) {
          throw new Error(`Failed to deduct from batch ${deduction.batchNo}`);
        }

        // Call Sale.createItem() to create audit trail record
        // This records: "Sale X used Y units from Batch Z"
        // Allows tracing which batches were consumed by which sales
        await Sale.createItem(
          client,              // Transaction client
          sale.id,             // Link to sale record (foreign key)
          deduction.batchId,   // Link to batch record (foreign key)
          deduction.quantity   // Quantity taken from this batch
        );
      }

      // ========================================
      // STEP 7: Format and return sale details
      // ========================================

      // Build response object with all sale information
      return {
        sale_id: sale.id,                    // UUID of created sale
        sale_number: sale.sale_number,       // SALE-YYYY-#### format
        business_id: sale.business_id,       // Which business
        product_id: sale.product_id,         // Which product
        product_name: product.name,          // Product name (from product object)
        total_quantity: sale.total_quantity, // Total quantity sold
        sale_date: sale.sale_date,           // Timestamp when sale was created
        strategy_used: business.inventory_out_mode, // Which strategy was used
        deductions: deductions.map(d => ({   // Array of batch deductions
          batch_no: d.batchNo,               // Human-readable batch number
          quantity: d.quantity                // Quantity taken from this batch
        }))
      };

      // Transaction commits automatically here if no errors
      // If any step threw error, transaction rolled back automatically
    });
  }

  /**
   * Get sale details by ID with deductions
   */
  async getSaleById(saleId) {
    // Call Sale.findByIdWithDetails() to get sale with JOINed business/product info
    // Uses JOIN to get business_name, product_name, etc in one query
    const sale = await Sale.findByIdWithDetails(saleId);

    // If sale not found, return null (controller will handle 404 response)
    if (!sale) return null;

    // Call Sale.findItems() to get all sale_items records for this sale
    // Returns array of { quantity, batch_no } showing which batches were used
    const deductions = await Sale.findItems(saleId);

    // Use spread operator to merge sale object with deductions array
    // Returns: { ...all sale fields..., deductions: [...] }
    return { ...sale, deductions };
  }
}

// Export as singleton - one shared instance used throughout the app
// This is a common pattern for stateless services
module.exports = new SaleService();
