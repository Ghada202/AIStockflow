export type WarehouseSelection = number | "all";

const PREFIX = "stockflow_selected_warehouse";

function getKey(userId: number): string {
    return `${PREFIX}_${userId}`;
}

export const warehouseStorage = {
    get(userId: number): WarehouseSelection | null {
        const value = sessionStorage.getItem(
            getKey(userId)
        );

        if (value === null) {
            return null;
        }

        if (value === "all") {
            return "all";
        }

        const id = Number(value);

        return Number.isSafeInteger(id) && id > 0
            ? id
            : null;
    },

    set(
        userId: number,
        selection: WarehouseSelection
    ): void {
        sessionStorage.setItem(
            getKey(userId),
            String(selection)
        );
    },

    remove(userId: number): void {
        sessionStorage.removeItem(
            getKey(userId)
        );
    },
};