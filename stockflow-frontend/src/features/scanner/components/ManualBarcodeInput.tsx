
import {
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Keyboard,
    Search,
    ScanBarcode,
} from "lucide-react";

import {
    normalizeBarcode,
    isValidBarcode,
} from "../utils/barcodeUtils";

interface Props {
    disabled?: boolean;
    onSubmit: (barcode: string) => void;
}

export default function ManualBarcodeInput({
                                               disabled = false,
                                               onSubmit,
                                           }: Props) {
    const [value, setValue] = useState("");
    const [error, setError] = useState("");

    const inputRef = useRef<HTMLInputElement>(null);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (disabled) return;

        const barcode = normalizeBarcode(value);

        if (!isValidBarcode(barcode)) {
            setError("Enter a valid barcode.");
            return;
        }

        setError("");
        onSubmit(barcode);
        setValue("");
    }

    return (
        <section className="sc-panel">
            <div className="sc-section-header">
                <Keyboard size={21} />
                <h2>Manual / USB scanner</h2>
            </div>

            <p className="sc-help">
                Enter a barcode manually or connect a
                USB barcode scanner.
            </p>

            <form
                className="sc-manual-form"
                onSubmit={submit}
            >
                <label htmlFor="scanner-barcode">
                    Product barcode
                </label>

                <div className="sc-input-group">
                    <ScanBarcode size={20} />

                    <input
                        id="scanner-barcode"
                        ref={inputRef}
                        type="text"
                        value={value}
                        maxLength={100}
                        autoComplete="off"
                        spellCheck={false}
                        disabled={disabled}
                        placeholder="6191234567890"
                        onChange={(event) => {
                            setValue(event.target.value);
                            setError("");
                        }}
                    />
                </div>

                {error && (
                    <small role="alert" className="sc-error-text">
                        {error}
                    </small>
                )}

                <div className="sc-actions">
                    <button
                        type="submit"
                        className="sc-primary"
                        disabled={disabled || !value.trim()}
                    >
                        <Search size={18} />
                        Find product
                    </button>

                    <button
                        type="button"
                        className="sc-secondary"
                        disabled={disabled}
                        onClick={() => inputRef.current?.focus()}
                    >
                        USB scanner mode
                    </button>
                </div>
            </form>
        </section>
    );
}