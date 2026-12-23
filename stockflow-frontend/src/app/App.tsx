import AppRouter from "./router";
import RouteContentBoundary from "../components/common/RouteContentBoundary";
import "../styles/v6-polish.css";

export default function App() {
    return (
        <RouteContentBoundary>
            <AppRouter />
        </RouteContentBoundary>
    );
}
