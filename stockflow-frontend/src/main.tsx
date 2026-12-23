import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import "./styles/components.css";
import { ThemeProvider } from "./context/Theme";
import { AuthProvider } from "./context/Auth";
import "./styles/dashboard-layout.css";
import "./styles/dashboard-v5.css";
import "./styles/warehouses.css";
import "./styles/warehouse-stocks.css";
import "./styles/transfers.css";
import "./styles/notifications.css";
import "./styles/products.css";
import "./styles/scanner.css";
import {
    WarehouseProvider,
} from "./context/WarehouseContext";

import { AppProviders } from "./app/AppProviders";

import App from "./app/App";

import "./index.css";
import "./role-colors.css";
import "./warehouse-selector.css";

createRoot(
    document.getElementById("root")!
).render(
    <AppProviders>
        <ThemeProvider>
            <BrowserRouter>
                <AuthProvider>

                    <WarehouseProvider>

                        <App />

                        <Toaster
                            richColors
                            position="top-right"
                        />

                    </WarehouseProvider>

                </AuthProvider>
            </BrowserRouter>
        </ThemeProvider>
    </AppProviders>
);