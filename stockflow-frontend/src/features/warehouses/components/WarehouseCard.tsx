import { Link } from "react-router-dom";

import {
    Warehouse,
    MapPin,
    Star,
    Eye,
    Pencil,
} from "lucide-react";

import type {
    WarehouseResponse,
} from "../../../types/warehouse.types";

import {
    formatCurrency,
    formatNumber,
} from "../../dashboard/utils/formatters";

interface WarehouseCardProps {
    warehouse: WarehouseResponse;
    canManage: boolean;
}

export default function WarehouseCard({
                                          warehouse,
                                          canManage,
                                      }: WarehouseCardProps) {
    return (
        <article className="wh-card">
            <div className="wh-card-header">
                <div className="wh-icon">
                    <Warehouse size={25} />
                </div>

                <div className="wh-card-title">
                    <h3>{warehouse.name}</h3>
                    <span>{warehouse.code}</span>
                </div>

                <span
                    className={
                        warehouse.active
                            ? "wh-status active"
                            : "wh-status archived"
                    }
                >
                    {warehouse.active
                        ? "Active"
                        : "Archived"}
                </span>
            </div>

            <div className="wh-location">
                <MapPin size={15} />
                {warehouse.city || "No city specified"}
            </div>

            {warehouse.defaultWarehouse && (
                <div className="wh-default">
                    <Star size={15} />
                    Default warehouse
                </div>
            )}

            <div className="wh-card-stats">
                <div>
                    <span>Products</span>
                    <strong>
                        {formatNumber(
                            warehouse.totalProducts
                        )}
                    </strong>
                </div>

                <div>
                    <span>Stock units</span>
                    <strong>
                        {formatNumber(
                            warehouse.totalUnits
                        )}
                    </strong>
                </div>

                <div>
                    <span>Stock value</span>
                    <strong>
                        {formatCurrency(
                            warehouse.totalStockValue
                        )}
                    </strong>
                </div>
            </div>

            <div className="wh-actions">
                <Link
                    className="wh-button"
                    to={`/warehouses/${warehouse.id}`}
                >
                    <Eye size={16} />
                    Details
                </Link>

                {canManage && warehouse.active && (
                    <Link
                        className="wh-button"
                        to={`/warehouses/${warehouse.id}/edit`}
                    >
                        <Pencil size={16} />
                        Edit
                    </Link>
                )}
            </div>
        </article>
    );
}