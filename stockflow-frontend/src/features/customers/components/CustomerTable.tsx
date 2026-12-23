import type {
    CustomerResponse,
} from "../../../types/commercial";

import {
    CustomerStatusBadge,
} from "./CustomerStatusBadge";

interface CustomerTableProps {
    customers: CustomerResponse[];

    busy?: boolean;

    onEdit: (customer: CustomerResponse) => void;

    onArchive: (customer: CustomerResponse) => void;

    onRestore: (customer: CustomerResponse) => void;
}

export function CustomerTable({
                                  customers,
                                  busy = false,
                                  onEdit,
                                  onArchive,
                                  onRestore,
                              }: CustomerTableProps) {
    if (customers.length === 0) {
        return (
            <div className="customer-empty">
                <h3>No customers found</h3>

                <p>
                    Add a new customer or change your filters.
                </p>
            </div>
        );
    }

    return (
        <div className="customer-table-wrapper">
            <table className="customer-table">
                <thead>
                <tr>
                    <th>Code</th>
                    <th>Customer name</th>
                    <th>Tax number</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
                </thead>

                <tbody>
                {customers.map((customer) => (
                    <tr key={customer.id}>
                        <td>
                <span className="customer-code">
                  {customer.code}
                </span>
                        </td>

                        <td>
                            <strong>{customer.name}</strong>
                        </td>

                        <td>
                            {customer.taxNumber || "—"}
                        </td>

                        <td>
                            {customer.email || "—"}
                        </td>

                        <td>
                            {customer.phone || "—"}
                        </td>

                        <td>
                            <CustomerStatusBadge
                                active={customer.active}
                            />
                        </td>

                        <td>
                            <div className="customer-actions">
                                <button
                                    type="button"
                                    disabled={busy}
                                    className="customer-button customer-button-secondary"
                                    onClick={() => onEdit(customer)}
                                >
                                    Edit
                                </button>

                                {customer.active ? (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        className="customer-button customer-button-danger"
                                        onClick={() =>
                                            onArchive(customer)
                                        }
                                    >
                                        Archive
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        className="customer-button customer-button-success"
                                        onClick={() =>
                                            onRestore(customer)
                                        }
                                    >
                                        Restore
                                    </button>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}