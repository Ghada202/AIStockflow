import type {
    PurchaseOrderSummaryResponse,
} from "../../../types/commercial";

import {
    calculateReceiptProgress,
} from "../utils/receiptValidation";

interface Props {
    purchase: PurchaseOrderSummaryResponse;
}

export function ReceiptProgress({
                                    purchase,
                                }: Props) {
    const progress =
        calculateReceiptProgress(purchase);

    return (
        <section className="pr-progress">
            <div className="pr-progress-header">
                <strong>Reception progress</strong>

                <strong>
                    {progress.percentage}%
                </strong>
            </div>

            <progress
                aria-label="Reception progress"
                max={100}
                value={progress.percentage}
            />

            <div className="pr-progress-stats">
                <div>
                    <span>Ordered</span>

                    <strong>
                        {progress.ordered}
                    </strong>
                </div>

                <div>
                    <span>Received</span>

                    <strong className="pr-text-success">
                        {progress.received}
                    </strong>
                </div>

                <div>
                    <span>Remaining</span>

                    <strong>
                        {progress.remaining}
                    </strong>
                </div>
            </div>
        </section>
    );
}