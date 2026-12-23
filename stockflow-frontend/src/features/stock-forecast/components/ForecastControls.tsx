import { useId, useState, type FormEvent } from "react";
import type { ForecastHorizon, ForecastScope, ForecastWarehouse } from "../forecast.types";
import { useForecastStockOptions } from "../hooks/useStockForecast";
import { FORECAST_HORIZONS, isHorizon, isId, parseId } from "../utils/forecastDomain";
import { forecastErrorMessage } from "../utils/forecastErrors";

interface Props {
    initial: ForecastScope;
    warehouses: readonly ForecastWarehouse[];
    allowProduct?: boolean;
    busy: boolean;
    onApply: (scope: ForecastScope) => void;
}

/** Parent keys this form by the committed scope; changes remain drafts until submit. */
export function ForecastControls({ initial, warehouses, allowProduct = false, busy, onApply }: Props) {
    const uid = useId();
    const [warehouseId, setWarehouseId] = useState(initial.warehouseId);
    const [horizon, setHorizon] = useState(initial.horizonDays);
    const [productId, setProductId] = useState<number | undefined>(initial.productId);
    const [keyword, setKeyword] = useState("");
    const products = useForecastStockOptions(warehouseId, allowProduct);
    const options = allowProduct && products.isSuccess ? products.data : [];
    const selected = options.find(row => row.productId === productId);
    const matching = options.filter(row =>
        !keyword.trim() || `${row.productName} ${row.productSku} ${row.productId}`.toLowerCase()
            .includes(keyword.trim().toLowerCase()));
    const shown = matching.slice(0, 200);
    if (selected && !shown.some(row => row.productId === selected.productId)) shown.unshift(selected);
    const valid = warehouses.some(row => row.id === warehouseId && row.active) && isHorizon(horizon) &&
        (productId === undefined || (allowProduct && selected !== undefined));

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!valid || busy || !isId(warehouseId)) return;
        onApply({ warehouseId, horizonDays: horizon, ...(productId === undefined ? {} : { productId }) });
    }

    return (
        <form className="sfa-controls" onSubmit={submit} aria-label="Forecast filters">
            <div className="sfa-field">
                <label htmlFor={uid + "-warehouse"}>Warehouse</label>
                <select id={uid + "-warehouse"} value={warehouseId} onChange={event => {
                    const id = parseId(event.target.value);
                    if (id !== undefined) {
                        setWarehouseId(id);
                        setProductId(undefined);
                        setKeyword("");
                    }
                }}>
                    {warehouses.map(row => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}
                </select>
            </div>
            <div className="sfa-field sfa-horizon">
                <label htmlFor={uid + "-horizon"}>Horizon</label>
                <select id={uid + "-horizon"} value={horizon} onChange={event => {
                    const value = Number(event.target.value);
                    if (isHorizon(value)) setHorizon(value as ForecastHorizon);
                }}>
                    {FORECAST_HORIZONS.map(days => <option key={days} value={days}>{days} days</option>)}
                </select>
            </div>
            {allowProduct && (
                <>
                    <div className="sfa-field sfa-product-search">
                        <label htmlFor={uid + "-search"}>Find product</label>
                        <input id={uid + "-search"} type="search" placeholder="Name, SKU or ID"
                            value={keyword} onChange={event => setKeyword(event.target.value)}
                            disabled={!products.isSuccess} />
                    </div>
                    <div className="sfa-field sfa-product">
                        <label htmlFor={uid + "-product"}>Product</label>
                        <select id={uid + "-product"} value={productId ?? ""} onChange={event =>
                            setProductId(parseId(event.target.value || null))}>
                            <option value="">All products</option>
                            {productId !== undefined && !selected && (
                                <option value={productId} disabled>Product #{productId} (not in current list)</option>
                            )}
                            {shown.map(row => <option key={row.productId} value={row.productId}>
                                {row.productName} · {row.productSku}
                            </option>)}
                        </select>
                    </div>
                </>
            )}
            <button className="sfa-button sfa-primary" type="submit" disabled={!valid || busy}>
                {busy ? "Calculating…" : "Run forecast"}
            </button>
            {allowProduct && !products.isSuccess && (
                <div className="sfa-control-note" role={products.isError ? "alert" : "status"}>
                    {products.isError ? forecastErrorMessage(products.error) :
                        products.isPaused ? "Product lookup is paused while offline." : "Loading products…"}
                    {products.isError && <button className="sfa-text-button" type="button"
                        onClick={() => void products.refetch()}>Retry product lookup</button>}
                </div>
            )}
            {allowProduct && products.isSuccess && matching.length > 200 && (
                <p className="sfa-control-note">Showing up to 200 matching product options. Search to narrow the list.</p>
            )}
        </form>
    );
}
