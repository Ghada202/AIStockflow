import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
    Boxes,
    Package,
    AlertTriangle,
    PackageX,
    RefreshCw,
    Plus,
    Wallet,
} from "lucide-react";

import { api } from "../../lib/axios";
import { queryKeys } from "../../lib/queryKeys";

import { useAuth } from "../../context/Auth";
import { useWarehouse } from "../../context/WarehouseContext";

import {
    Button,
    Input,
    Select,
    Modal,
    LoadingSpinner,
    EmptyState,
    ErrorState,
} from "../../components/ui";

import {
    useWarehouseStocks,
    isStockManagement,
    type StockRow,
} from "../../features/warehouse-stocks/hooks/useWarehouseStocks";

import type {
    StockOperation,
} from "../../features/warehouse-stocks/schemas/stock.schema";

import StockTable
    from "../../features/warehouse-stocks/components/StockTable";

import StockOperationModal
    from "../../features/warehouse-stocks/components/StockOperationModal";

import type { ProductResponse } from "../../types";

interface SelectedOperation {
    operation: StockOperation;
    warehouseId: number;
    productId: number;
    productName: string;
    quantity: number;
    minStock: number;
}

const currency = new Intl.NumberFormat("fr-TN", {
    style: "currency",
    currency: "TND",
});

export default function WarehouseStocksPage() {
    const { user } = useAuth();

    const {
        warehouses,
        selectedWarehouseId,
        selectWarehouse,
        loading: warehouseLoading,
        isError: warehouseError,
        refreshWarehouses,
    } = useWarehouse();

    const canManage = isStockManagement(user?.role);

    const [search, setSearch] = useState("");

    const [filter, setFilter] = useState("all");

    const [selected, setSelected] =
        useState<SelectedOperation | null>(null);

    const [assignOpen, setAssignOpen] = useState(false);

    const [productId, setProductId] = useState("");

    const query = useWarehouseStocks(
        selectedWarehouseId,
        user?.role
    );

    const productsQuery = useQuery({
        queryKey: [
            ...queryKeys.products.all,
            "assignment-options",
        ],

        queryFn: async () => {
            const { data } =
                await api.get<ProductResponse[]>(
                    "/products/active"
                );

            return data;
        },

        enabled:
            canManage &&
            assignOpen &&
            !!selectedWarehouseId,
    });

    const stocks = query.data ?? [];

    const totalUnits = stocks.reduce(
        (sum, stock) => sum + stock.quantity,
        0
    );

    const totalValue = stocks.reduce(
        (sum, stock) =>
            sum + (
                "stockValue" in stock
                    ? stock.stockValue
                    : 0
            ),
        0
    );

    const lowStock = stocks.filter(
        (stock) =>
            stock.quantity > 0 &&
            stock.quantity <= stock.minStock
    ).length;

    const outOfStock = stocks.filter(
        (stock) => stock.quantity === 0
    ).length;

    const keyword = search.trim().toLowerCase();

    const filtered = stocks.filter((stock) => {
        const matchesSearch = [
            stock.productName,
            stock.productSku,
            stock.categoryName,
            stock.barcode ?? "",
        ].some((value) =>
            value.toLowerCase().includes(keyword)
        );

        const matchesFilter =
            filter === "all" ||
            (
                filter === "low" &&
                stock.quantity > 0 &&
                stock.quantity <= stock.minStock
            ) ||
            (
                filter === "out" &&
                stock.quantity === 0
            ) ||
            (
                filter === "healthy" &&
                stock.quantity > stock.minStock
            );

        return matchesSearch && matchesFilter;
    });

    const availableProducts =
        (productsQuery.data ?? []).filter(
            (product) => !stocks.some(
                (stock) =>
                    stock.productId === product.id
            )
        );

    const openOperation = (
        operation: StockOperation,
        stock: StockRow
    ) => {
        if (!selectedWarehouseId) return;

        setSelected({
            operation,
            warehouseId: stock.warehouseId,
            productId: stock.productId,
            productName: stock.productName,
            quantity: stock.quantity,
            minStock: stock.minStock,
        });
    };

    if (warehouseLoading) {
        return <LoadingSpinner />;
    }

    if (warehouseError && warehouses.length === 0) {
        return (
            <ErrorState
                onRetry={() => {
                    void refreshWarehouses();
                }}
            />
        );
    }

    return (
        <div className="ws-page">
            <header className="ws-header">
                <div>
                    <h1>Warehouse inventory</h1>
                    <p>Manage stock by warehouse.</p>
                </div>

                <div className="ws-actions">
                    <Button
                        variant="outline"
                        disabled={
                            !selectedWarehouseId ||
                            query.isFetching
                        }
                        onClick={() => {
                            void query.refetch();
                        }}
                        leftIcon={<RefreshCw size={17} />}
                    >
                        Refresh
                    </Button>

                    {canManage && (
                        <Button
                            disabled={
                                !selectedWarehouseId ||
                                !query.data ||
                                query.isFetching
                            }
                            leftIcon={<Plus size={17} />}
                            onClick={() => {
                                setProductId("");
                                setAssignOpen(true);
                            }}
                        >
                            Assign product
                        </Button>
                    )}
                </div>
            </header>

            <Select
                label="Warehouse"
                value={selectedWarehouseId ?? ""}
                placeholder="Select a warehouse"
                options={warehouses.map((warehouse) => ({
                    value: warehouse.id,
                    label: warehouse.name,
                }))}
                onChange={(event) => {
                    setSelected(null);
                    setAssignOpen(false);
                    selectWarehouse(
                        Number(event.target.value)
                    );
                }}
            />

            {!selectedWarehouseId ? (
                <EmptyState
                    title="Select a warehouse"
                    description="Choose a specific warehouse to view and manage its inventory."
                />
            ) : query.isPending ? (
                <LoadingSpinner />
            ) : !query.data ? (
                <ErrorState
                    onRetry={() => {
                        void query.refetch();
                    }}
                />
            ) : (
                <>
                    {query.isError && (
                        <p role="alert">
                            Refresh failed. Displaying cached data.
                        </p>
                    )}

                    <div className="ws-kpi-grid">
                        <div className="ws-kpi">
                            <Package size={22} />
                            <span>Products</span>
                            <strong>{stocks.length}</strong>
                        </div>

                        <div className="ws-kpi">
                            <Boxes size={22} />
                            <span>Stock units</span>
                            <strong>{totalUnits}</strong>
                        </div>

                        <div className="ws-kpi warning">
                            <AlertTriangle size={22} />
                            <span>Low stock</span>
                            <strong>{lowStock}</strong>
                        </div>

                        <div className="ws-kpi danger">
                            <PackageX size={22} />
                            <span>Out of stock</span>
                            <strong>{outOfStock}</strong>
                        </div>

                        {canManage && (
                            <div className="ws-kpi success">
                                <Wallet size={22} />
                                <span>Stock value</span>
                                <strong>
                                    {currency.format(totalValue)}
                                </strong>
                            </div>
                        )}
                    </div>

                    <div className="ws-filters">
                        <Input
                            value={search}
                            placeholder="Search name, SKU or barcode..."
                            aria-label="Search products"
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                        <Select
                            value={filter}
                            aria-label="Stock status"
                            options={[
                                {
                                    value: "all",
                                    label: "All statuses",
                                },
                                {
                                    value: "healthy",
                                    label: "Healthy",
                                },
                                {
                                    value: "low",
                                    label: "Low stock",
                                },
                                {
                                    value: "out",
                                    label: "Out of stock",
                                },
                            ]}
                            onChange={(event) =>
                                setFilter(event.target.value)
                            }
                        />
                    </div>

                    <p className="ws-count">
                        {filtered.length} products found
                    </p>

                    <StockTable
                        stocks={filtered}
                        canManage={canManage}
                        onOperation={openOperation}
                    />
                </>
            )}

            {assignOpen &&
                canManage &&
                selectedWarehouseId && (
                    <Modal
                        open
                        title="Assign product"
                        onClose={() => setAssignOpen(false)}
                    >
                        {productsQuery.isPending ? (
                            <LoadingSpinner />
                        ) : productsQuery.isError ? (
                            <ErrorState
                                onRetry={() => {
                                    void productsQuery.refetch();
                                }}
                            />
                        ) : (
                            <div className="ws-operation-form">
                                <Select
                                    label="Product"
                                    placeholder="Choose product"
                                    value={productId}
                                    options={availableProducts.map(
                                        (product) => ({
                                            value: product.id,
                                            label:
                                                `${product.sku} — ${product.name}`,
                                        })
                                    )}
                                    onChange={(event) =>
                                        setProductId(
                                            event.target.value
                                        )
                                    }
                                />

                                <Button
                                    disabled={!productId}
                                    onClick={() => {
                                        const product =
                                            availableProducts.find(
                                                (item) =>
                                                    item.id ===
                                                    Number(productId)
                                            );

                                        if (!product) return;

                                        setSelected({
                                            operation: "ASSIGN",
                                            warehouseId:
                                            selectedWarehouseId,
                                            productId: product.id,
                                            productName: product.name,
                                            quantity: 0,
                                            minStock: 0,
                                        });

                                        setAssignOpen(false);
                                    }}
                                >
                                    Continue
                                </Button>
                            </div>
                        )}
                    </Modal>
                )}

            {selected && (
                <StockOperationModal
                    key={
                        `${selected.warehouseId}-${selected.productId}-${selected.operation}`
                    }
                    operation={selected.operation}
                    warehouseId={selected.warehouseId}
                    productId={selected.productId}
                    productName={selected.productName}
                    currentQuantity={selected.quantity}
                    currentMinStock={selected.minStock}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}