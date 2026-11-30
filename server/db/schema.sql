-- 1. Stores Table (Mercados, Farmácias, Lojas)
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cnpj VARCHAR(20) UNIQUE NOT NULL,
    company_name TEXT NOT NULL,
    address TEXT,
    state VARCHAR(2) DEFAULT 'CE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Invoices Table (Notas Fiscais NFC-e)
CREATE TABLE IF NOT EXISTS public.invoices (
    access_key VARCHAR(44) PRIMARY KEY,
    store_id UUID REFERENCES public.stores(id) ON DELETE SET NULL,
    cnpj VARCHAR(20) NOT NULL,
    number VARCHAR(20),
    series VARCHAR(10),
    model VARCHAR(50),
    issue_date TIMESTAMPTZ NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    item_count INT NOT NULL DEFAULT 0,
    payment_method TEXT,
    source_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Products Catalog Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    original_code TEXT,
    description TEXT NOT NULL,
    normalized_description TEXT NOT NULL,
    default_unit VARCHAR(10) DEFAULT 'UN',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_normalized_description UNIQUE (normalized_description)
);

-- 4. Price History & Items Table
CREATE TABLE IF NOT EXISTS public.price_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    invoice_access_key VARCHAR(44) REFERENCES public.invoices(access_key) ON DELETE CASCADE,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    item_code TEXT,
    item_description TEXT NOT NULL,
    quantity NUMERIC(10, 3) NOT NULL DEFAULT 1.0,
    unit VARCHAR(10) NOT NULL DEFAULT 'UN',
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    issue_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_stores_cnpj ON public.stores(cnpj);
CREATE INDEX IF NOT EXISTS idx_price_history_product ON public.price_history(product_id);
CREATE INDEX IF NOT EXISTS idx_price_history_store ON public.price_history(store_id);
CREATE INDEX IF NOT EXISTS idx_price_history_issue_date ON public.price_history(issue_date DESC);

-- View for Price Comparison Analytics
CREATE OR REPLACE VIEW public.vw_price_comparison AS
SELECT 
    p.id AS product_id,
    p.description AS product_name,
    s.id AS store_id,
    s.company_name AS store_name,
    s.cnpj,
    s.state,
    ph.unit,
    MIN(ph.unit_price) AS lowest_price,
    ROUND(AVG(ph.unit_price), 2) AS avg_price,
    MAX(ph.unit_price) AS highest_price,
    COUNT(ph.id) AS total_records,
    MAX(ph.issue_date) AS last_issued_at
FROM public.price_history ph
JOIN public.products p ON ph.product_id = p.id
JOIN public.stores s ON ph.store_id = s.id
GROUP BY p.id, p.description, s.id, s.company_name, s.cnpj, s.state, ph.unit;

-- Row Level Security
-- The backend uses the service_role key (server only), which bypasses RLS.
-- With RLS enabled and no policies, anon/authenticated (browser) get no rows.
ALTER TABLE public.stores        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.stores        FROM anon, authenticated;
REVOKE ALL ON public.invoices      FROM anon, authenticated;
REVOKE ALL ON public.products      FROM anon, authenticated;
REVOKE ALL ON public.price_history FROM anon, authenticated;
REVOKE ALL ON public.vw_price_comparison FROM anon, authenticated;

-- Storage: do not create broad SELECT policies on storage.objects for the
-- bank-statements bucket. The backend reads it with signed URLs (service_role),
-- so clients never need to list the bucket.
