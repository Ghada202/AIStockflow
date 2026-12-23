import { lazy } from "react";
import {
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import { useAuth } from "../context/Auth";

import {
    ROLES,
    PERMISSIONS,
    getDashboardPath,
} from "../config/permissions";

// Guards
import ProtectedRoute from "../guards/ProtectedRoute";
import GuestRoute from "../guards/GuestRoute";
import RoleGuard from "../guards/RoleGuard";

// Layout
import DashboardLayout from "../layouts/DashboardLayout";
import DashboardWithForecast from "../features/stock-forecast/components/DashboardWithForecast";

// Existing pages
import Login from "../pages/Login";

import {
    CustomersRoute,
    PurchaseOrdersRoute,
    PurchaseReceiptsRoute,
    SalesOrdersRoute,
    InvoicesRoute,
    PaymentsRoute,
    CompanySettingsRoute,
} from "./commercialRoutes";

// Route-level code splitting. Login and guards remain eager.
const BarcodeScannerPage = lazy(() => import("../pages/scanner/BarcodeScannerPage"));
const Resources = lazy(() => import("../pages/Resources"));
const Profile = lazy(() => import("../pages/Profile"));
const AdminDashboard = lazy(() => import("../pages/dashboard/AdminDashboard"));
const ManagerDashboard = lazy(() => import("../pages/dashboard/ManagerDashboard"));
const EmployeeDashboard = lazy(() => import("../pages/dashboard/EmployeeDashboard"));
const WarehousesPage = lazy(() => import("../pages/warehouses/WarehousesPage"));
const CreateWarehousePage = lazy(() => import("../pages/warehouses/CreateWarehousePage"));
const EditWarehousePage = lazy(() => import("../pages/warehouses/EditWarehousePage"));
const WarehouseDetailsPage = lazy(() => import("../pages/warehouses/WarehouseDetailsPage"));
const WarehouseStocksPage = lazy(() => import("../pages/warehouse-stocks/WarehouseStocksPage"));
const StockAlertsPage = lazy(() => import("../pages/warehouse-stocks/StockAlertsPage"));
const TransfersPage = lazy(() => import("../pages/transfers/TransfersPage"));
const CreateTransferPage = lazy(() => import("../pages/transfers/CreateTransferPage"));
const TransferDetailsPage = lazy(() => import("../pages/transfers/TransferDetailsPage"));
const NotificationsPage = lazy(() => import("../pages/notifications/NotificationsPage"));
const ProductsPage = lazy(() => import("../pages/products/ProductsPage"));
const CreateProductPage = lazy(() => import("../pages/products/CreateProductPage"));
const EditProductPage = lazy(() => import("../pages/products/EditProductPage"));
const ProductDetailsPage = lazy(() => import("../pages/products/ProductDetailsPage"));
const CommercialDashboardPage = lazy(() => import("../features/commercial-dashboard/pages/CommercialDashboardPage"));
const CommercialReportsPage = lazy(() => import("../features/commercial-reports/pages/CommercialReportsPage"));
const StockForecastPage = lazy(() => import("../features/stock-forecast/pages/StockForecastPage"));
const ForbiddenPage = lazy(() => import("../pages/ForbiddenPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));

// ==========================================
// DASHBOARD REDIRECT
// ==========================================

function DashboardRedirect() {
    const { user } = useAuth();

    return (
        <Navigate
            to={
                user
                    ? getDashboardPath(user.role)
                    : "/login"
            }
            replace
        />
    );
}

// ==========================================
// APPLICATION ROUTER
// ==========================================

export default function AppRouter() {
    return (
        <Routes>

            {/* PUBLIC ROUTES */}

            <Route element={<GuestRoute />}>
                <Route
                    path="/login"
                    element={<Login />}
                />
            </Route>

            {/* PROTECTED ROUTES */}

            <Route element={<ProtectedRoute />}>

                <Route element={<DashboardLayout />}>

                    {/* DEFAULT REDIRECTS */}

                    <Route
                        index
                        element={<DashboardRedirect />}
                    />

                    <Route
                        path="dashboard"
                        element={<DashboardRedirect />}
                    />

                    {/* ADMIN DASHBOARD */}

                    <Route
                        element={
                            <RoleGuard roles={[ROLES.ADMIN]} />
                        }
                    >
                        <Route
                            path="admin/dashboard"
                            element={<DashboardWithForecast><AdminDashboard /></DashboardWithForecast>}
                        />
                    </Route>

                    {/* MANAGER DASHBOARD */}

                    <Route
                        element={
                            <RoleGuard roles={[ROLES.MANAGER]} />
                        }
                    >
                        <Route
                            path="manager/dashboard"
                            element={<DashboardWithForecast><ManagerDashboard /></DashboardWithForecast>}
                        />
                    </Route>

                    {/* EMPLOYEE DASHBOARD */}

                    <Route
                        element={
                            <RoleGuard roles={[ROLES.EMPLOYEE]} />
                        }
                    >
                        <Route
                            path="employee/dashboard"
                            element={<DashboardWithForecast><EmployeeDashboard /></DashboardWithForecast>}
                        />
                    </Route>

                    {/* PRODUCTS */}

                    {/* PRODUCT VIEW — ALL AUTHORIZED ROLES */}

                    <Route
                        element={
                            <RoleGuard
                                permissions={[PERMISSIONS.PRODUCT_VIEW]}
                            />
                        }
                    >
                        <Route
                            path="products"
                            element={<ProductsPage />}
                        />

                        <Route
                            path="products/:id"
                            element={<ProductDetailsPage />}
                        />
                    </Route>

                    {/* PRODUCT MANAGEMENT — ADMIN AND MANAGER */}

                    <Route
                        element={
                            <RoleGuard
                                roles={[ROLES.ADMIN, ROLES.MANAGER]}
                                permissions={[PERMISSIONS.PRODUCT_MANAGE]}
                            />
                        }
                    >
                        <Route
                            path="products/new"
                            element={<CreateProductPage />}
                        />

                        <Route
                            path="products/:id/edit"
                            element={<EditProductPage />}
                        />
                    </Route>

                    {/* CATEGORIES */}

                    <Route
                        path="categories"
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.CATEGORY_MANAGE,
                                ]}
                            >
                                <Resources
                                    key="categories"
                                    kind="categories"
                                />
                            </RoleGuard>
                        }
                    />

                    {/* SUPPLIERS */}

                    <Route
                        path="suppliers"
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.SUPPLIER_MANAGE,
                                ]}
                            >
                                <Resources
                                    key="suppliers"
                                    kind="suppliers"
                                />
                            </RoleGuard>
                        }
                    />
                    <Route
                        element={
                            <RoleGuard
                                permissions={[PERMISSIONS.STOCK_VIEW]}
                            />
                        }
                    >
                        <Route
                            path="scanner"
                            element={<BarcodeScannerPage />}
                        />
                    </Route>

                    {/* STOCK MOVEMENTS */}

                    <Route
                        path="movements"
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.MOVEMENT_VIEW,
                                ]}
                            >
                                <Resources
                                    key="movements"
                                    kind="movements"
                                />
                            </RoleGuard>
                        }
                    />

                    {/* WAREHOUSE MANAGEMENT */}

                    <Route
                        element={
                            <RoleGuard
                                roles={[
                                    ROLES.ADMIN,
                                    ROLES.MANAGER,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="warehouses"
                            element={<WarehousesPage />}
                        />

                        <Route
                            path="warehouses/archived"
                            element={
                                <WarehousesPage key="archived" />
                            }
                        />

                        <Route
                            path="warehouses/:id"
                            element={<WarehouseDetailsPage />}
                        />
                    </Route>

                    {/* WAREHOUSE CRUD — ADMIN ONLY */}

                    <Route
                        element={
                            <RoleGuard roles={[ROLES.ADMIN]} />
                        }
                    >
                        <Route
                            path="warehouses/new"
                            element={<CreateWarehousePage />}
                        />

                        <Route
                            path="warehouses/:id/edit"
                            element={<EditWarehousePage />}
                        />
                    </Route>

                    {/* WAREHOUSE STOCKS */}

                    <Route
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.STOCK_VIEW,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="warehouse-stocks"
                            element={<WarehouseStocksPage />}
                        />
                    </Route>

                    {/* STOCK PREDICTION — V7 read-only operational data */}
                    <Route element={<RoleGuard permissions={[PERMISSIONS.STOCK_FORECAST_VIEW]} />}>
                        <Route path="stock-forecasts" element={<StockForecastPage />} />
                    </Route>

                    {/* STOCK ALERTS */}

                    <Route
                        element={
                            <RoleGuard
                                roles={[
                                    ROLES.ADMIN,
                                    ROLES.MANAGER,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="warehouse-stocks/low"
                            element={
                                <StockAlertsPage type="low" />
                            }
                        />

                        <Route
                            path="warehouse-stocks/out"
                            element={
                                <StockAlertsPage type="out" />
                            }
                        />
                    </Route>

                    {/* TRANSFER MANAGEMENT */}

                    <Route
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.TRANSFER_VIEW,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="transfers"
                            element={<TransfersPage />}
                        />

                        <Route
                            path="transfers/:id"
                            element={<TransferDetailsPage />}
                        />
                    </Route>

                    {/* CREATE TRANSFER */}

                    <Route
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.TRANSFER_CREATE,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="transfers/new"
                            element={<CreateTransferPage />}
                        />
                    </Route>

                    {/* NOTIFICATIONS */}

                    <Route
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.NOTIFICATION_VIEW,
                                ]}
                            />
                        }
                    >
                        <Route
                            path="notifications"
                            element={<NotificationsPage />}
                        />
                    </Route>

                    {/* USER MANAGEMENT */}

                    <Route
                        path="users"
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.USER_MANAGE,
                                ]}
                            >
                                <Resources
                                    key="users"
                                    kind="users"
                                />
                            </RoleGuard>
                        }
                    />

                    {/* COMMERCIAL V6 */}

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.COMMERCIAL_REPORT_VIEW]} />}
                    >
                        <Route path="commercial/reports" element={<CommercialReportsPage />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.COMMERCIAL_DASHBOARD_VIEW]} />}
                    >
                        <Route path="commercial/dashboard" element={<CommercialDashboardPage />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.CUSTOMER_MANAGE]} />}
                    >
                        <Route path="customers" element={<CustomersRoute />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.PURCHASE_ORDER_VIEW]} />}
                    >
                        <Route path="purchase-orders" element={<PurchaseOrdersRoute />} />
                        <Route path="purchase-orders/:id" element={<PurchaseOrdersRoute />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.PURCHASE_RECEIPT_VIEW]} />}
                    >
                        <Route path="purchase-receipts" element={<PurchaseReceiptsRoute />} />
                        <Route path="purchase-receipts/:id" element={<PurchaseReceiptsRoute />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.SALES_ORDER_VIEW]} />}
                    >
                        <Route path="sales-orders" element={<SalesOrdersRoute />} />
                        <Route path="sales-orders/:id" element={<SalesOrdersRoute />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.INVOICE_VIEW]} />}
                    >
                        <Route path="invoices" element={<InvoicesRoute />} />
                        <Route path="invoices/:id" element={<InvoicesRoute />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.INVOICE_PAYMENT_VIEW]} />}
                    >
                        <Route path="payments" element={<PaymentsRoute target="INVOICE" />} />
                        <Route path="payments/invoices" element={<PaymentsRoute target="INVOICE" />} />
                        <Route path="payments/invoices/:id" element={<PaymentsRoute target="INVOICE" />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.PURCHASE_PAYMENT_VIEW]} />}
                    >
                        <Route path="payments/purchases" element={<PaymentsRoute target="PURCHASE" />} />
                        <Route path="payments/purchases/:id" element={<PaymentsRoute target="PURCHASE" />} />
                    </Route>

                    <Route
                        element={<RoleGuard permissions={[PERMISSIONS.COMPANY_SETTINGS_VIEW]} />}
                    >
                        <Route path="settings/company" element={<CompanySettingsRoute />} />
                    </Route>

                    {/* PROFILE */}

                    <Route
                        path="profile"
                        element={
                            <RoleGuard
                                permissions={[
                                    PERMISSIONS.PROFILE_VIEW,
                                ]}
                            >
                                <Profile />
                            </RoleGuard>
                        }
                    />

                </Route>
                {/* END DASHBOARD LAYOUT */}

            </Route>
            {/* END PROTECTED ROUTES */}

            {/* ERROR ROUTES */}

            <Route
                path="/403"
                element={<ForbiddenPage />}
            />

            <Route
                path="*"
                element={<NotFoundPage />}
            />

        </Routes>
    );
}
