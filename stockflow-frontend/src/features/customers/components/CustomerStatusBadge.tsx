interface CustomerStatusBadgeProps {
    active: boolean;
}

export function CustomerStatusBadge({
                                        active,
                                    }: CustomerStatusBadgeProps) {
    return (
        <span
            className={`customer-status ${
                active
                    ? "customer-status-active"
                    : "customer-status-archived"
            }`}
        >
      <span className="customer-status-dot" />

            {active ? "Active" : "Archived"}
    </span>
    );
}