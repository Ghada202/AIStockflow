
import { Link } from "react-router-dom";
import { Package, Eye, Pencil } from "lucide-react";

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
    product: ProductRow;
    canManage: boolean;
    showFinancial: boolean;
}

export default function ProductCard({
                                        product,
                                        canManage,
                                        showFinancial,
                                    }: Props) {
    return (
        <article className="pd-card">
            <div className="pd-card-image">
                {product.imageUrl ? (
                    <img
                        src={product.imageUrl}
                        alt={product.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(event) => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                ) : (
                    <Package size={42} />
                )}
            </div>

            <div className="pd-card-body">
                <StatusBadge
                    status={getProductStatus(product)}
                />

                <h3>{product.name}</h3>
                <small>{product.sku}</small>

                <p>{product.categoryName}</p>

                <div className="pd-card-stat">
                    <span>Global stock</span>
                    <strong>
                        {formatNumber(product.quantity)}
                    </strong>
                </div>

                {showFinancial && hasFinancialData(product) && (
                    <div className="pd-card-stat">
                        <span>Selling price</span>
                        <strong>
                            {formatCurrency(product.sellingPrice)}
                        </strong>
                    </div>
                )}

                <div className="pd-row-actions">
                    <Link to={`/products/${product.id}`}>
                        <Eye size={17} />
                        Details
                    </Link>

                    {canManage && product.active && (
                        <Link to={`/products/${product.id}/edit`}>
                            <Pencil size={17} />
                            Edit
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
}
