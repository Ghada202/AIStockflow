
import { Link } from "react-router-dom";
import { Eye, Pencil, Package } from "lucide-react";

import DataTable, {
    type DataTableColumn,
} from "../../../components/ui/DataTable";

import StatusBadge from "../../../components/ui/StatusBadge";

import type { ProductRow } from "../api/products.api";

import {
    getProductStatus,
    hasFinancialData,
} from "../utils/productUtils";

import {
    formatCurrency,
    formatNumber,
} from "../../dashboard/utils/formatters";

interface Props {
    products: ProductRow[];
    canManage: boolean;
    showFinancial: boolean;
}

export default function ProductTable({
                                         products,
                                         canManage,
                                         showFinancial,
                                     }: Props) {
    const columns: DataTableColumn<ProductRow>[] = [
        {
            key: "product",
            header: "Product",
            render: (product) => (
                <div className="pd-product-cell">
                    <div className="pd-product-icon">
                        <Package size={22} />
                    </div>

                    <div>
                        <Link
                            className="pd-product-name"
                            to={`/products/${product.id}`}
                        >
                            {product.name}
                        </Link>

                        <small>{product.sku}</small>
                    </div>
                </div>
            ),
        },
        {
            key: "category",
            header: "Category",
            render: (product) =>
                product.categoryName || "—",
        },
        {
            key: "barcode",
            header: "Barcode",
            render: (product) =>
                product.barcode || "—",
        },
        {
            key: "quantity",
            header: "Global stock",
            align: "right",
            render: (product) =>
                formatNumber(product.quantity),
        },
        {
            key: "status",
            header: "Status",
            render: (product) => (
                <StatusBadge
                    status={getProductStatus(product)}
                />
            ),
        },
    ];

    if (showFinancial) {
        columns.push(
            {
                key: "purchasePrice",
                header: "Purchase price",
                align: "right",
                render: (product) =>
                    hasFinancialData(product)
                        ? formatCurrency(product.purchasePrice)
                        : "—",
            },
            {
                key: "sellingPrice",
                header: "Selling price",
                align: "right",
                render: (product) =>
                    hasFinancialData(product)
                        ? formatCurrency(product.sellingPrice)
                        : "—",
            },
            {
                key: "stockValue",
                header: "Stock value",
                align: "right",
                render: (product) =>
                    hasFinancialData(product)
                        ? formatCurrency(product.stockValue)
                        : "—",
            }
        );
    }

    columns.push({
        key: "actions",
        header: "Actions",
        render: (product) => (
            <div className="pd-row-actions">
                <Link
                    to={`/products/${product.id}`}
                    title="View product"
                    aria-label={`View ${product.name}`}
                >
                    <Eye size={17} />
                </Link>

                {canManage && product.active && (
                    <Link
                        to={`/products/${product.id}/edit`}
                        title="Edit product"
                        aria-label={`Edit ${product.name}`}
                    >
                        <Pencil size={17} />
                    </Link>
                )}
            </div>
        ),
    });

    return (
        <DataTable
            columns={columns}
            data={products}
            rowKey={(product) => product.id}
            emptyTitle="No products found"
            emptyDescription="Try changing the search filters."
            ariaLabel="Product catalogue"
        />
    );
}
