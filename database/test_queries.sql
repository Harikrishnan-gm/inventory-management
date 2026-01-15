-- Quick test queries for manual verification

-- 1. Check sample data loaded correctly
SELECT 'Businesses' as table_name, COUNT(*) as count FROM businesses
UNION ALL
SELECT 'Products', COUNT(*) FROM products
UNION ALL
SELECT 'Inventory Batches', COUNT(*) FROM inventory_batches;

-- 2. View Business A inventory (FIFO mode)
SELECT 
    b.name as business_name,
    b.inventory_out_mode,
    p.name as product_name,
    ib.batch_no,
    ib.quantity,
    ib.purchase_date,
    ib.expiry_date
FROM businesses b
JOIN inventory_batches ib ON b.id = ib.business_id
JOIN products p ON ib.product_id = p.id
WHERE b.name = 'Business A'
ORDER BY ib.purchase_date;

-- 3. View Business B inventory (FEFO mode with expiry)
SELECT 
    b.name as business_name,
    b.inventory_out_mode,
    p.name as product_name,
    ib.batch_no,
    ib.quantity,
    ib.purchase_date,
    ib.expiry_date,
    CASE 
        WHEN ib.expiry_date < CURRENT_DATE THEN 'EXPIRED'
        ELSE 'VALID'
    END as status
FROM businesses b
JOIN inventory_batches ib ON b.id = ib.business_id
JOIN products p ON ib.product_id = p.id
WHERE b.name = 'Business B'
ORDER BY ib.expiry_date;

-- 4. Check total available stock per product
SELECT 
    p.product_code,
    p.name,
    SUM(ib.quantity) as total_quantity,
    COUNT(ib.id) as batch_count
FROM products p
LEFT JOIN inventory_batches ib ON p.id = ib.product_id
GROUP BY p.product_code, p.name
ORDER BY p.product_code;

-- 5. After running a sale, check sale details
SELECT 
    s.sale_number,
    s.sale_date,
    b.name as business_name,
    p.name as product_name,
    s.total_quantity,
    STRING_AGG(ib.batch_no || ' (' || si.quantity || ')', ', ') as deductions
FROM sales s
JOIN businesses b ON s.business_id = b.id
JOIN products p ON s.product_id = p.id
JOIN sale_items si ON s.id = si.sale_id
JOIN inventory_batches ib ON si.batch_id = ib.id
GROUP BY s.sale_number, s.sale_date, b.name, p.name, s.total_quantity
ORDER BY s.sale_date DESC
LIMIT 10;

-- 6. Check inventory changes after sale
SELECT 
    ib.batch_no,
    ib.initial_quantity,
    ib.quantity as current_quantity,
    (ib.initial_quantity - ib.quantity) as sold,
    ib.purchase_date
FROM inventory_batches ib
WHERE ib.product_id = (SELECT id FROM products WHERE product_code = 'P001')
ORDER BY ib.purchase_date;
