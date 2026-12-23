import type {
    PaymentMethod,
} from "../../../types/commercial";

import {
    PAYMENT_METHOD_LABELS,
} from "../utils/paymentCalculations";

interface Props {
    method: PaymentMethod;
}

export function PaymentMethodBadge({
                                       method,
                                   }: Props) {
    return (
        <span
            className={
                `pay-method pay-method-${method.toLowerCase()}`
            }
        >
            {PAYMENT_METHOD_LABELS[method]}
        </span>
    );
}