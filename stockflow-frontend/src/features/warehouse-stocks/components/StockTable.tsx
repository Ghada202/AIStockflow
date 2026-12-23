import {
    ArrowDownToLine,
    ArrowUpFromLine,
    SlidersHorizontal,
    Settings,
} from "lucide-react";

import {
    Button,
    DataTable,
    StatusBadge,
    type DataTableColumn,
} from "../../../components/ui";

import type {
    StockRow,
} from "../hooks/useWarehouseStocks";

import type {
    StockOperation,
} from "../schemas/stock.schema";

interface Props {
    stocks: StockRow[];
    canManage: boolean;
    readOnly?: boolean;

    onOperation?: (
        operation: StockOperation,
        stock: StockRow
    ) => void;
}

const currency = new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency: "TND",
});

export default function StockTable({
                                       stocks,
                                       canManage,
                                       readOnly = false,
                                       onOperation,
                                   }: Props) {
    const columns: DataTableColumn<StockRow>[] = [
        {
            key: "product",
            header: "Product",
            render: (stock) => (
                <div className="ws-product">
                    <strong>{stock.productName}</strong>
                    <small>{stock.productSku}</small>
                </div>
            ),
        },

        {
            key: "warehouse",
            header: "Warehouse",
            render: (stock) => stock.warehouseName,
        },

        {
            key: "category",
            header: "Category",
            render: (stock) => stock.categoryName,
        },

        {
            key: "quantity",
            header: "Quantity",
            align: "right",
            render: (stock) => (
                <strong>{stock.quantity}</strong>
            ),
        },

        {
            key: "minStock",
            header: "Minimum",
            align: "right",
            render: (stock) => stock.minStock,
        },

        {
            key: "status",
            header: "Status",
            render: (stock) => (
                <StatusBadge status={stock.stockStatus} />
            ),
        },
    ];

    if (canManage) {
        columns.push({
            key: "value",
            header: "Stock value",
            align: "right",
            render: (stock) =>
                "stockValue" in stock
                    ? currency.format(stock.stockValue)
                    : "—",
        });
    }

    if (!readOnly && onOperation) {
        columns.push({
            key: "actions",
            header: "Actions",
            render: (stock) => (
                <div className="ws-row-actions">
                    <Button
                        size="sm"
                        variant="outline"
                        aria-label="Stock entry"
                        title="Stock entry"
                        onClick={() =>
                            onOperation("ENTRY", stock)
                        }
                    >
                        <ArrowDownToLine size={16} />
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        aria-label="Stock exit"
                        title="Stock exit"
                        disabled={stock.quantity === 0}
                        onClick={() =>
                            onOperation("EXIT", stock)
                        }
                    >
                        <ArrowUpFromLine size={16} />
                    </Button>

                    {canManage && (
                        <>
                            <Button
                                size="sm"
                                variant="outline"
                                aria-label="Adjust stock"
                                title="Adjust stock"
                                onClick={() =>
                                    onOperation(
                                        "ADJUSTMENT",
                                        stock
                                    )
                                }
                            >
                                <SlidersHorizontal size={16} />
                            </Button>

                            <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Configure minimum stock"
                                title="Configure minimum stock"
                                onClick={() =>
                                    onOperation(
                                        "MIN_STOCK",
                                        stock
                                    )
                                }
                            >
                                <Settings size={16} />
                            </Button>
                        </>
                    )}
                </div>
            ),
        });
    }

    return (
        <DataTable
            columns={columns}
            data={stocks}
            rowKey={(stock) => stock.id}
            emptyTitle="No inventory found"
            emptyDescription="No products match your selection."
            ariaLabel="Warehouse inventory"
        />
    );
}