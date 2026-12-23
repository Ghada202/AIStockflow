import { useSyncExternalStore } from "react";

function subscribe(callback: () => void): () => void {
    window.addEventListener("online", callback);
    window.addEventListener("offline", callback);
    return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
    };
}
const getSnapshot = () => navigator.onLine;
const getServerSnapshot = () => true;

export default function ConnectionNotice() {
    const online = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    if (online) return null;
    return (
        <div className="sf15-offline" role="status" aria-live="polite">
            <strong>Offline</strong>
            <span>Network access is unavailable. Check document status before retrying any save or payment.</span>
        </div>
    );
}
