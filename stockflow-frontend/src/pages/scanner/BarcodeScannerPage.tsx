
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
    ScanBarcode,
    Warehouse,
    RotateCcw,
    SearchX,
    Package,
} from "lucide-react";

import { useAuth } from "../../context/Auth";
import { useWarehouse } from "../../context/WarehouseContext";

import { PERMISSIONS } from "../../config/permissions";
import { queryKeys } from "../../lib/queryKeys";

import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";

import CameraScanner from "../../features/scanner/components/CameraScanner";
import ManualBarcodeInput from "../../features/scanner/components/ManualBarcodeInput";
import ScannedProductCard from "../../features/scanner/components/ScannedProductCard";

import StockOperationModal from "../../features/warehouse-stocks/components/StockOperationModal";

import {
    scannerApi,
} from "../../features/scanner/api/scanner.api";

import {
    normalizeBarcode,
    isValidBarcode,
} from "../../features/scanner/utils/barcodeUtils";

type Operation = "ENTRY" | "EXIT";

export default function BarcodeScannerPage() {
    const { user, can } = useAuth();

    const {
        warehouses,
        selectedWarehouseId,
        selectWarehouse,
        loading,
        isError,
        refreshWarehouses,
    } = useWarehouse();

    const [cameraActive, setCameraActive] =
        useState(false);

    const [barcode, setBarcode] = useState("");

    const [operation, setOperation] =
        useState<Operation | null>(null);

    const canEntry = can(PERMISSIONS.STOCK_ENTRY);
    const canExit = can(PERMISSIONS.STOCK_EXIT);
    const canManage = can(PERMISSIONS.PRODUCT_MANAGE);

    const validWarehouse =
        selectedWarehouseId !== null &&
        warehouses.some(
            (warehouse) =>
                warehouse.id === selectedWarehouseId &&
                warehouse.active
        );

    const query = useQuery({
        queryKey: [
            ...queryKeys.warehouseStocks.all,
            "barcode",
            user?.id,
            user?.role,
            selectedWarehouseId,
            barcode,
        ],

        queryFn: () =>
            scannerApi.findInWarehouse(
                selectedWarehouseId!,
                barcode
            ),

        enabled:
            !!user &&
            validWarehouse &&
            isValidBarcode(barcode),

        staleTime: 0,
        refetchOnWindowFocus: true,
    });

    function handleBarcode(rawBarcode: string) {
        const value = normalizeBarcode(rawBarcode);

        if (
            !validWarehouse ||
            !isValidBarcode(value) ||
            operation !== null
        ) {
            return;
        }

        setCameraActive(false);

        if (value === barcode) {
            void query.refetch();
        } else {
            setBarcode(value);
        }
    }

    function resetScanner() {
        setCameraActive(false);
        setBarcode("");
        setOperation(null);
    }

    const stock = query.data;

    const busy =
        query.isFetching ||
        operation !== null;

    if (loading) {
        return (
            <LoadingSpinner
                message="Loading warehouses..."
            />
        );
    }

    if (isError) {
        return (
            <ErrorState
                message="Unable to load warehouses."
                onRetry={() => void refreshWarehouses()}
            />
        );
    }

    return (
        <div className="sc-page">
            <header className="sc-header">
                <div>
                    <div className="sc-title">
                        <ScanBarcode size={30} />
                        <h1>Barcode scanner</h1>
                    </div>

                    <p>
                        Scan products and manage warehouse
                        inventory in real time.
                    </p>
                </div>

                <button
                    type="button"
                    className="sc-secondary"
                    disabled={operation !== null}
                    onClick={resetScanner}
                >
                    <RotateCcw size={17} />
                    New scan
                </button>
            </header>

            <section className="sc-panel">
                <div className="sc-section-header">
                    <Warehouse size={21} />
                    <h2>Warehouse selection</h2>
                </div>

                <label htmlFor="scanner-warehouse">
                    Inventory location
                </label>

                <select
                    id="scanner-warehouse"
                    className="sc-select"
                    value={selectedWarehouseId ?? ""}
                    disabled={operation !== null}
                    onChange={(event) => {
                        const id = Number(event.target.value);

                        if (id > 0) {
                            resetScanner();
                            selectWarehouse(id);
                        }
                    }}
                >
                    <option value="" disabled>
                        Select a warehouse
                    </option>

                    {warehouses
                        .filter((warehouse) => warehouse.active)
                        .map((warehouse) => (
                            <option
                                key={warehouse.id}
                                value={warehouse.id}
                            >
                                {warehouse.name}
                                {" — "}
                                {warehouse.code}
                            </option>
                        ))}
                </select>

                {!validWarehouse && (
                    <p className="sc-help">
                        Select an active warehouse before scanning.
                    </p>
                )}
            </section>

            <div className="sc-layout">
                <div className="sc-column">
                    <CameraScanner
                        key={selectedWarehouseId ?? "none"}
                        active={cameraActive && validWarehouse}
                        disabled={!validWarehouse || busy}
                        onStart={() => {
                            setBarcode("");
                            setCameraActive(true);
                        }}
                        onStop={() => setCameraActive(false)}
                        onDetected={handleBarcode}
                    />

                    <ManualBarcodeInput
                        disabled={
                            !validWarehouse ||
                            busy ||
                            cameraActive
                        }
                        onSubmit={handleBarcode}
                    />
                </div>

                <div className="sc-column">
                    {barcode && (
                        <section className="sc-panel">
                            <span className="sc-help">
                                Last scanned barcode
                            </span>

                            <div className="sc-barcode-value">
                                <ScanBarcode size={23} />
                                <strong>{barcode}</strong>
                            </div>
                        </section>
                    )}

                    {!barcode && (
                        <section className="sc-panel">
                            <EmptyState
                                icon={Package}
                                title="No product scanned"
                                description="Scan or enter a barcode to identify a product."
                            />
                        </section>
                    )}

                    {barcode && validWarehouse &&
                        query.isFetching && (
                            <section className="sc-panel">
                                <LoadingSpinner
                                    message="Searching product..."
                                />
                            </section>
                        )}

                    {barcode && validWarehouse &&
                        !query.isFetching &&
                        query.isError && (
                            <ErrorState
                                message="Product lookup failed."
                                onRetry={() => void query.refetch()}
                            />
                        )}

                    {barcode && validWarehouse &&
                        query.isSuccess &&
                        !query.isFetching &&
                        !stock && (
                            <section className="sc-panel">
                                <EmptyState
                                    icon={SearchX}
                                    title="Product not found in warehouse"
                                    description="Check the barcode or verify that the product is assigned to this warehouse."
                                />

                                <div className="sc-actions">
                                    <button
                                        type="button"
                                        className="sc-secondary"
                                        onClick={resetScanner}
                                    >
                                        Scan again
                                    </button>

                                    <Link
                                        className="sc-secondary"
                                        to="/products"
                                    >
                                        Product catalogue
                                    </Link>

                                    {canManage && (
                                        <Link
                                            className="sc-primary"
                                            to={
                                                "/products/new?barcode=" +
                                                encodeURIComponent(barcode)
                                            }
                                        >
                                            Create new product
                                        </Link>
                                    )}
                                </div>
                            </section>
                        )}

                    {barcode && validWarehouse &&
                        query.isSuccess &&
                        !query.isFetching &&
                        stock && (
                            <ScannedProductCard
                                stock={stock}
                                canEntry={canEntry}
                                canExit={canExit}
                                onEntry={() => setOperation("ENTRY")}
                                onExit={() => setOperation("EXIT")}
                            />
                        )}
                </div>
            </div>

            {operation &&
                stock &&
                validWarehouse &&
                selectedWarehouseId === stock.warehouseId &&
                (
                    operation === "ENTRY"
                        ? canEntry
                        : canExit
                ) && (
                    <StockOperationModal
                        operation={operation}
                        warehouseId={stock.warehouseId}
                        productId={stock.productId}
                        productName={stock.productName}
                        currentQuantity={stock.quantity}
                        currentMinStock={stock.minStock}
                        onClose={() => {
                            setOperation(null);
                            void query.refetch();
                        }}
                    />
                )}
        </div>
    );
}