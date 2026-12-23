
import {
    Link,
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import ProductForm from "../../features/products/components/ProductForm";

import {
    useCreateProduct,
} from "../../features/products/hooks/useProducts";

import {
    productDefaultValues,
} from "../../features/products/schemas/product.schema";

import {
    normalizeBarcode,
    isValidBarcode,
} from "../../features/scanner/utils/barcodeUtils";

export default function CreateProductPage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();

    const mutation = useCreateProduct();

    const barcode = normalizeBarcode(
        params.get("barcode") ?? ""
    );

    return (
        <div className="pd-page">
            <Link
                to="/products"
                className="pd-back"
            >
                <ArrowLeft size={17} />
                Back to products
            </Link>

            <header className="pd-header">
                <div>
                    <h1>Create product</h1>
                    <p>Add a product to your catalogue.</p>
                </div>
            </header>

            <ProductForm
                initialValues={{
                    ...productDefaultValues,
                    barcode: isValidBarcode(barcode)
                        ? barcode
                        : "",
                }}
                loading={mutation.isPending}
                submitLabel="Create product"
                onCancel={() => navigate("/products")}
                onSubmit={async (request) => {
                    const product =
                        await mutation.mutateAsync(request);

                    navigate(`/products/${product.id}`);
                }}
            />
        </div>
    );
}