
import {
    Link,
    useParams,
    useNavigate,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../../context/Auth";

import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

import ProductForm from "../../features/products/components/ProductForm";

import {
    useProductDetails,
    useUpdateProduct,
} from "../../features/products/hooks/useProducts";

import {
    hasFinancialData,
    toProductFormValues,
} from "../../features/products/utils/productUtils";

export default function EditProductPage() {
    const { id } = useParams();

    const productId = Number(id);

    const navigate = useNavigate();
    const { user } = useAuth();

    const query = useProductDetails(
        productId,
        user?.role
    );

    const mutation = useUpdateProduct();

    if (
        !Number.isSafeInteger(productId) ||
        productId <= 0
    ) {
        return <ErrorState message="Invalid product ID." />;
    }

    if (query.isLoading) {
        return <LoadingSpinner />;
    }

    if (query.isError || !query.data) {
        return (
            <ErrorState
                message="Unable to load product."
                onRetry={() => void query.refetch()}
            />
        );
    }

    const product = query.data;

    if (!product.active || !hasFinancialData(product)) {
        return (
            <ErrorState message="This product cannot be edited." />
        );
    }

    return (
        <div className="pd-page">
            <Link
                to={`/products/${productId}`}
                className="pd-back"
            >
                <ArrowLeft size={17} />
                Back to product
            </Link>

            <header className="pd-header">
                <div>
                    <h1>Edit product</h1>
                    <p>{product.name}</p>
                </div>
            </header>

            <ProductForm
                key={product.id}
                initialValues={toProductFormValues(product)}
                loading={mutation.isPending}
                submitLabel="Save changes"
                onCancel={() =>
                    navigate(`/products/${productId}`)
                }
                onSubmit={async (request) => {
                    await mutation.mutateAsync({
                        id: productId,
                        request,
                    });

                    navigate(`/products/${productId}`);
                }}
            />
        </div>
    );
}
