import {
    useState,
} from "react";

import {
    usePurchaseReceipts,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    PurchaseReceiptTable,
} from "./PurchaseReceiptTable";

import {
    PurchaseReceiptDetails,
} from "./PurchaseReceiptDetails";

interface Props {
    purchaseId: number;
}

export function PurchaseReceiptHistory({
                                           purchaseId,
                                       }: Props) {
    const [selectedReceiptId, setSelectedReceiptId] =
        useState<number | null>(null);

    const query =
        usePurchaseReceipts(purchaseId);

    return (
        <section className="pr-panel">
            <header className="pr-header pr-panel-header">
                <div>
                    <h2>Reception history</h2>

                    <p>
                        Purchase order #{purchaseId}
                    </p>
                </div>

                <button
                    type="button"
                    disabled={query.isFetching}
                    onClick={() => query.refetch()}
                >
                    {query.isFetching
                        ? "Refreshing..."
                        : "Refresh"}
                </button>
            </header>

            {query.isPending && (
                <div className="pr-empty">
                    Loading receipt history...
                </div>
            )}

            {query.isError && (
                <div className="pr-empty">
                    <p className="pr-error">
                        {getCommercialErrorMessage(
                            query.error
                        )}
                    </p>

                    <button
                        type="button"
                        onClick={() => query.refetch()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {query.data && !query.isError && (
                <PurchaseReceiptTable
                    receipts={query.data}
                    onView={setSelectedReceiptId}
                />
            )}

            {selectedReceiptId !== null && (
                <PurchaseReceiptDetails
                    id={selectedReceiptId}
                    onClose={() =>
                        setSelectedReceiptId(null)
                    }
                />
            )}
        </section>
    );
}