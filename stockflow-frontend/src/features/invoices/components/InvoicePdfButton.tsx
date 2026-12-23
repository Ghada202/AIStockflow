import {
    useRef,
    useState,
} from "react";

import {
    useDownloadInvoicePdf,
    getCommercialErrorMessageAsync,
} from "../../../hooks/commercial";

interface Props {
    invoiceId: number;
    disabled?: boolean;
    compact?: boolean;
}

export function InvoicePdfButton({
                                     invoiceId,
                                     disabled = false,
                                     compact = false,
                                 }: Props) {
    const mutation =
        useDownloadInvoicePdf();

    const lock = useRef(false);

    const [error, setError] =
        useState("");

    const [downloading, setDownloading] =
        useState(false);

    async function handleDownload() {
        if (
            lock.current ||
            disabled ||
            !Number.isSafeInteger(invoiceId) ||
            invoiceId <= 0
        ) {
            return;
        }

        lock.current = true;

        setError("");
        setDownloading(true);

        try {
            await mutation.mutateAsync(invoiceId);

        } catch (error) {
            setError(
                await getCommercialErrorMessageAsync(
                    error
                )
            );

        } finally {
            lock.current = false;
            setDownloading(false);
        }
    }

    return (
        <div className="inv-pdf-action">
            <button
                type="button"
                className="inv-primary"
                disabled={
                    disabled ||
                    downloading
                }
                aria-label="Download invoice PDF"
                onClick={handleDownload}
            >
                {downloading
                    ? "Downloading..."
                    : compact
                        ? "PDF"
                        : "Download PDF"}
            </button>

            {error && (
                <small
                    className="inv-error"
                    role="alert"
                >
                    {error}
                </small>
            )}
        </div>
    );
}