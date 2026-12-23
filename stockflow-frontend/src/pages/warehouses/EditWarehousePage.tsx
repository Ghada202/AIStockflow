import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../../context/Auth";

import {
    useWarehouseDetails,
    useUpdateWarehouse,
} from "../../features/warehouses/hooks/useWarehouses";

import WarehouseForm
    from "../../features/warehouses/components/WarehouseForm";

import DashboardState
    from "../../features/dashboard/components/DashboardState";

export default function EditWarehousePage() {
    const { id } = useParams();
    const warehouseId = Number(id);

    const { user } = useAuth();
    const navigate = useNavigate();

    const query = useWarehouseDetails(
        warehouseId,
        user?.role
    );

    const mutation = useUpdateWarehouse();

    if (
        !Number.isSafeInteger(warehouseId) ||
        warehouseId <= 0
    ) {
        return (
            <DashboardState
                error
                message="Invalid warehouse ID."
            />
        );
    }

    if (query.isPending) {
        return <DashboardState loading />;
    }

    if (!query.data) {
        return (
            <DashboardState
                error={query.isError}
                onRetry={() => {
                    void query.refetch();
                }}
            />
        );
    }

    const warehouse = query.data;

    if (!warehouse.active) {
        return (
            <DashboardState
                error
                message="Restore this warehouse before editing."
            />
        );
    }

    return (
        <div className="wh-page">
            <Link
                className="wh-back"
                to={`/warehouses/${warehouseId}`}
            >
                <ArrowLeft size={17} />
                Back to warehouse
            </Link>

            <div className="wh-page-header">
                <div>
                    <h1>Edit warehouse</h1>
                    <p>{warehouse.name}</p>
                </div>
            </div>

            <WarehouseForm
                key={warehouseId}
                loading={mutation.isPending}
                submitLabel="Update warehouse"
                initialValues={{
                    code: warehouse.code,
                    name: warehouse.name,
                    city: warehouse.city ?? "",
                    address: warehouse.address ?? "",
                    phone: warehouse.phone ?? "",
                    email: warehouse.email ?? "",
                }}
                onCancel={() =>
                    navigate(`/warehouses/${warehouseId}`)
                }
                onSubmit={async (request) => {
                    await mutation.mutateAsync({
                        id: warehouseId,
                        request,
                    });

                    navigate(`/warehouses/${warehouseId}`);
                }}
            />
        </div>
    );
}