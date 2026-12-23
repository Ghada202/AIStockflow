
import {
    Package,
    Warehouse,
    ScanBarcode,
    ArrowDownToLine,
    ArrowUpFromLine,
    CheckCircle2,
} from "lucide-react";

import type {
    WarehouseStockSummaryResponse,
} from "../../../types";

import StatusBadge from "../../../components/ui/StatusBadge";

import {
    formatNumber,
} from "../../dashboard/utils/formatters";

interface Props {
    stock: WarehouseStockSummaryResponse;
    canEntry: boolean;
    canExit: boolean;
    onEntry: () => void;
    onExit: () => void;
}

export default function ScannedProductCard({
                                               stock,
                                               canEntry,
                                               canExit,
                                               onEntry,
                                               onExit,
                                           }: Props) {
    return (
        <section className="sc-panel sc-result">
            <div className="sc-success">
                <CheckCircle2 size={20} />
                Product identified
            </div>

            <div className="sc-product-heading">
                <div className="sc-product-icon">
                    <Package size={34} />
                </div>

                <div>
                    <h2>{stock.productName}</h2>
                    <p>{stock.productSku}</p>
                </div>

                <StatusBadge status={stock.stockStatus} />
            </div>

            <div className="sc-product-meta">
                <div>
                    <ScanBarcode size={18} />
                    <span>{stock.barcode || "—"}</span>
                </div>

                <div>
                    <Warehouse size={18} />
                    <span>{stock.warehouseName}</span>
                </div>
            </div>

            <div className="sc-stock-grid">
                <div className="sc-stock-stat">
                    <span>Available local stock</span>
                    <strong>
                        {formatNumber(stock.quantity)}
                    </strong>
                    <small>Units</small>
                </div>

                <div className="sc-stock-stat">
                    <span>Minimum stock</span>
                    <strong>
                        {formatNumber(stock.minStock)}
                    </strong>
                    <small>Units</small>
                </div>
            </div>

            <div className="sc-operation-grid">
                {canEntry && (
                    <button
                        type="button"
                        className="sc-entry"
                        onClick={onEntry}
                    >
                        <ArrowDownToLine size={24} />
                        <strong>Stock entry</strong>
                        <small>Add inventory</small>
                    </button>
                )}

                {canExit && (
                    <button
                        type="button"
                        className="sc-exit"
                        disabled={stock.quantity <= 0}
                        onClick={onExit}
                    >
                        <ArrowUpFromLine size={24} />
                        <strong>Stock exit</strong>
                        <small>Remove inventory</small>
                    </button>
                )}
            </div>
        </section>
    );
}