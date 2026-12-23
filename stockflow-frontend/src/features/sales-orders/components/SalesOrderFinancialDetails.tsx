import {
    useSalesManagementDetails,
    getCommercialErrorMessage,
} from "../../../hooks/commercial";

import {
    formatSalesMoney,
} from "../utils/salesValidation";

interface Props {
    saleId: number;
    canManage: boolean;
}

export function SalesOrderFinancialDetails({
                                               saleId,
                                               canManage,
                                           }: Props) {
    const query =
        useSalesManagementDetails(
            saleId,
            canManage
        );

    if (!canManage) {
        return null;
    }

    if (query.isPending) {
        return (
            <div className="so-empty">
                Loading financial details...
            </div>
        );
    }

    if (query.isError) {
        return (
            <div className="so-alert so-alert-error">
                {getCommercialErrorMessage(
                    query.error
                )}

                <button
                    type="button"
                    onClick={() => query.refetch()}
                >
                    Retry
                </button>
            </div>
        );
    }

    const financial = query.data;

    if (!financial) {
        return null;
    }

    return (
        <section className="so-financial">
            <header className="so-header">
                <h3>Financial analysis</h3>

                <span className="so-restricted">
                    Management only
                </span>
            </header>

            <div className="so-profit">
                <span>Gross profit</span>

                <strong
                    className={
                        financial.grossProfit >= 0
                            ? "so-text-success"
                            : "so-error"
                    }
                >
                    {formatSalesMoney(
                        financial.grossProfit
                    )}
                </strong>
            </div>

            <div className="so-table-wrapper">
                <table className="so-table">
                    <thead>
                    <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Unit cost</th>
                        <th>Unit price</th>
                        <th>Gross profit</th>
                    </tr>
                    </thead>

                    <tbody>
                    {financial.financialItems.map(
                        (entry) => (
                            <tr key={entry.item.id}>
                                <td>
                                    {entry.item.productName}
                                </td>

                                <td>
                                    {entry.item.quantity}
                                </td>

                                <td>
                                    {formatSalesMoney(
                                        entry.unitCost
                                    )}
                                </td>

                                <td>
                                    {formatSalesMoney(
                                        entry.item.unitPrice
                                    )}
                                </td>

                                <td>
                                    {formatSalesMoney(
                                        entry.grossProfit
                                    )}
                                </td>
                            </tr>
                        )
                    )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}