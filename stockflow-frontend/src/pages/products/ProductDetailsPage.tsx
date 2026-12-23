
import { Link, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Pencil,
    Package,
    Boxes,
    Wallet,
    Warehouse,
} from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    PERMISSIONS,
} from "../../config/permissions";

import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";
import StatusBadge from "../../components/ui/StatusBadge";

import DashboardKpi from "../../features/dashboard/components/DashboardKpi";

import ProductWarehouseStock from "../../features/products/components/ProductWarehouseStock";

import {
    useProductDetails,
} from "../../features/products/hooks/useProducts";

import {
    hasFinancialData,
    getProductStatus,
    calculateMargin,
} from "../../features/products/utils/productUtils";

import {
    formatCurrency,
} from "../../features/dashboard/utils/formatters";

export default function ProductDetailsPage() {
    const { id } = useParams();

    const productId = Number(id);

    const { user, can } = useAuth();

    const query = useProductDetails(
        productId,
        user?.role
    );

    const canManage = can(
        PERMISSIONS.PRODUCT_MANAGE
    );

    const showFinancial = can(
        PERMISSIONS.FINANCIAL_VIEW
    );

    if (
        !Number.isSafeInteger(productId) ||
        productId <= 0
    ) {
        return <ErrorState message="Invalid product ID." />;
    }

    if (query.isLoading) {
        return <LoadingSpinner />;
    }

    if (query.isError || !query.data) {
        return (
            <ErrorState
                message="Unable to load product details."
                onRetry={() => void query.refetch()}
            />
        );
    }

    const product = query.data;

    return (
        <div className="pd-page">
            <Link
                to="/products"
                className="pd-back"
            >
                <ArrowLeft size={17} />
                Back to products
            </Link>

            <header className="pd-header">
                <div>
                    <h1>{product.name}</h1>
                    <p>SKU: {product.sku}</p>
                </div>

                <div className="pd-actions">
                    <StatusBadge
                        status={getProductStatus(product)}
                    />

                    {canManage && product.active && (
                        <Link
                            className="pd-primary"
                            to={`/products/${productId}/edit`}
                        >
                            <Pencil size={17} />
                            Edit product
                        </Link>
                    )}
                </div>
            </header>

            <div className="pd-kpi-grid">
                <DashboardKpi
                    title="Global stock"
                    value={product.quantity}
                    icon={Boxes}
                    tone="blue"
                />

                <DashboardKpi
                    title="Minimum stock"
                    value={product.minStock}
                    icon={Package}
                    tone="orange"
                />

                {showFinancial && hasFinancialData(product) && (
                    <DashboardKpi
                        title="Inventory value"
                        value={product.stockValue}
                        icon={Wallet}
                        tone="green"
                        currency
                    />
                )}
            </div>

            <div className="pd-details-grid">
                <section className="pd-panel">
                    <h2>Product information</h2>

                    <div className="pd-detail-image">
                        {product.imageUrl ? (
                            <img
                                src={product.imageUrl}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                            />
                        ) : (
                            <Package size={55} />
                        )}
                    </div>

                    <dl className="pd-details">
                        <dt>Name</dt>
                        <dd>{product.name}</dd>

                        <dt>SKU</dt>
                        <dd>{product.sku}</dd>

                        <dt>Category</dt>
                        <dd>{product.categoryName}</dd>

                        <dt>Barcode</dt>
                        <dd>{product.barcode || "Not assigned"}</dd>

                        <dt>Description</dt>
                        <dd>{product.description || "—"}</dd>

                        {showFinancial && hasFinancialData(product) && (
                            <>
                                <dt>Supplier</dt>
                                <dd>{product.supplierName || "—"}</dd>

                                <dt>Purchase price</dt>
                                <dd>
                                    {formatCurrency(product.purchasePrice)}
                                </dd>

                                <dt>Selling price</dt>
                                <dd>
                                    {formatCurrency(product.sellingPrice)}
                                </dd>

                                <dt>Gross margin</dt>
                                <dd>
                                    {calculateMargin(
                                        product.purchasePrice,
                                        product.sellingPrice
                                    ).toFixed(2)}%
                                </dd>
                            </>
                        )}
                    </dl>
                </section>

                <ProductWarehouseStock productId={productId} />
            </div>

            <section className="pd-panel">
                <h2>Inventory operations</h2>

                <p className="pd-help">
                    Select a warehouse to assign this product
                    or register stock entries and exits.
                </p>

                <Link
                    className="pd-primary"
                    to="/warehouse-stocks"
                >
                    <Warehouse size={18} />
                    Open warehouse stock
                </Link>
            </section>
        </div>
    );
}
