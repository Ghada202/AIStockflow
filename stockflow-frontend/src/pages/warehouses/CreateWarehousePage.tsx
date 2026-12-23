import {
    Link,
    useNavigate,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import WarehouseForm
    from "../../features/warehouses/components/WarehouseForm";

import {
    useCreateWarehouse,
} from "../../features/warehouses/hooks/useWarehouses";

export default function CreateWarehousePage() {
    const navigate = useNavigate();
    const mutation = useCreateWarehouse();

    return (
        <div className="wh-page">
            <Link
                to="/warehouses"
                className="wh-back"
            >
                <ArrowLeft size={17} />
                Back to warehouses
            </Link>

            <div className="wh-page-header">
                <div>
                    <h1>Create warehouse</h1>
                    <p>Add a new inventory location.</p>
                </div>
            </div>

            <WarehouseForm
                loading={mutation.isPending}
                submitLabel="Create warehouse"
                onCancel={() => navigate("/warehouses")}
                onSubmit={async (request) => {
                    const warehouse =
                        await mutation.mutateAsync(request);

                    navigate(`/warehouses/${warehouse.id}`);
                }}
            />
        </div>
    );
}