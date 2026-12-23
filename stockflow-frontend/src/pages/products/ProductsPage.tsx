
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Package,
    Boxes,
    AlertTriangle,
    Wallet,
    Plus,
    RefreshCw,
    LayoutGrid,
    List,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { PERMISSIONS } from "../../config/permissions";

import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import Pagination from "../../components/ui/Pagination";

import DashboardKpi from "../../features/dashboard/components/DashboardKpi";

import ProductFilters from "../../features/products/components/ProductFilters";
import ProductTable from "../../features/products/components/ProductTable";
import ProductCard from "../../features/products/components/ProductCard";

import {
    useProducts,
} from "../../features/products/hooks/useProducts";

import {
    filterProducts,
    getProductStatus,
    hasFinancialData,
    type ProductStatusFilter,
} from "../../features/products/utils/productUtils";

export default function ProductsPage() {
    const { user, can } = useAuth();

    const canManage = can(PERMISSIONS.PRODUCT_MANAGE);

    const showFinancial = can(
        PERMISSIONS.FINANCIAL_VIEW
    );

    const query = useProducts(user?.role);

    const [search, setSearch] = useState("");

    const [status, setStatus] =
        useState<ProductStatusFilter>("active");

    const [categoryId, setCategoryId] =
        useState<number | null>(null);

    const [view, setView] =
        useState<"table" | "grid">("table");

    const [page, setPage] = useState(0);
    const [size, setSize] = useState(10);

    const products = query.data ?? [];

    const activeProducts = products.filter(
        (product) => product.active
    );

    const categories = useMemo(() => {
        const options = new Map<number, string>();

        for (const product of products) {
            options.set(
                product.categoryId,
                product.categoryName
            );
        }

        return Array.from(options, ([id, name]) => ({
            id,
            name,
        })).sort((a, b) => a.name.localeCompare(b.name));
    }, [products]);

    const filtered = filterProducts(
        products,
        search,
        status,
        categoryId
    );

    const totalPages = Math.ceil(
        filtered.length / size
    );

    const currentPage = Math.min(
        page,
        Math.max(0, totalPages - 1)
    );

    const visible = filtered.slice(
        currentPage * size,
        (currentPage + 1) * size
    );

    const totalUnits = activeProducts.reduce(
        (sum, product) => sum + product.quantity,
        0
    );

    const alerts = activeProducts.filter(
        (product) =>
            getProductStatus(product) === "LOW_STOCK" ||
            getProductStatus(product) === "OUT_OF_STOCK"
    ).length;

    const totalValue = activeProducts.reduce(
        (sum, product) =>
            sum +
            (hasFinancialData(product)
                ? product.stockValue
                : 0),
        0
    );

    if (query.isLoading) {
        return <LoadingSpinner message="Loading products..." />;
    }

    if (query.isError && !query.data) {
        return (
            <ErrorState
                message="Unable to load products."
                onRetry={() => void query.refetch()}
            />
        );
    }

    return (
        <div className="pd-page">
            <header className="pd-header">
                <div>
                    <h1>Products</h1>
                    <p>
                        Manage your global product catalogue.
                    </p>
                </div>

                <div className="pd-actions">
                    <button
                        type="button"
                        className="pd-secondary"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch()}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    {canManage && (
                        <Link
                            className="pd-primary"
                            to="/products/new"
                        >
                            <Plus size={18} />
                            Create product
                        </Link>
                    )}
                </div>
            </header>

            {query.isError && (
                <div role="alert" className="pd-warning">
                    Refresh failed. Showing cached product data.
                </div>
            )}

            <div className="pd-kpi-grid">
                <DashboardKpi
                    title="Active products"
                    value={activeProducts.length}
                    icon={Package}
                    tone="blue"
                />

                <DashboardKpi
                    title="Global stock units"
                    value={totalUnits}
                    icon={Boxes}
                    tone="green"
                />

                <DashboardKpi
                    title="Stock alerts"
                    value={alerts}
                    icon={AlertTriangle}
                    tone="orange"
                />

                {showFinancial && (
                    <DashboardKpi
                        title="Inventory value"
                        value={totalValue}
                        icon={Wallet}
                        tone="purple"
                        currency
                    />
                )}
            </div>

            <section className="pd-panel">
                <ProductFilters
                    search={search}
                    status={status}
                    categoryId={categoryId}
                    categories={categories}
                    onSearchChange={(value) => {
                        setSearch(value);
                        setPage(0);
                    }}
                    onStatusChange={(value) => {
                        setStatus(value);
                        setPage(0);
                    }}
                    onCategoryChange={(value) => {
                        setCategoryId(value);
                        setPage(0);
                    }}
                />

                <div className="pd-toolbar">
                    <span>
                        {filtered.length} matching products
                    </span>

                    <div className="pd-view-toggle">
                        <button
                            type="button"
                            aria-label="Table view"
                            aria-pressed={view === "table"}
                            onClick={() => setView("table")}
                        >
                            <List size={19} />
                        </button>

                        <button
                            type="button"
                            aria-label="Grid view"
                            aria-pressed={view === "grid"}
                            onClick={() => setView("grid")}
                        >
                            <LayoutGrid size={19} />
                        </button>
                    </div>
                </div>

                {visible.length === 0 ? (
                    <EmptyState
                        title="No products found"
                        description="Try changing your filters."
                    />
                ) : view === "table" ? (
                    <ProductTable
                        products={visible}
                        canManage={canManage}
                        showFinancial={showFinancial}
                    />
                ) : (
                    <div className="pd-card-grid">
                        {visible.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                canManage={canManage}
                                showFinancial={showFinancial}
                            />
                        ))}
                    </div>
                )}

                {filtered.length > 0 && (
                    <Pagination
                        page={currentPage}
                        size={size}
                        totalElements={filtered.length}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        onSizeChange={(value) => {
                            setSize(value);
                            setPage(0);
                        }}
                    />
                )}
            </section>
        </div>
    );
}
