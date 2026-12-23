import {
    describe,
    it,
    expect,
} from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import DataTable, {
    type DataTableColumn,
} from "../DataTable";

interface Product {
    id: number;
    name: string;
    quantity: number;
}

const columns: DataTableColumn<Product>[] = [
    {
        key: "name",
        header: "Product",
        render: (row) => row.name,
    },
    {
        key: "quantity",
        header: "Quantity",
        render: (row) => row.quantity,
    },
];

describe("DataTable", () => {
    it("renders table data", () => {
        render(
            <DataTable
                columns={columns}
                data={[
                    {
                        id: 1,
                        name: "Keyboard",
                        quantity: 25,
                    },
                ]}
                rowKey={(row) => row.id}
            />
        );

        expect(
            screen.getByText("Keyboard")
        ).toBeInTheDocument();

        expect(
            screen.getByText("25")
        ).toBeInTheDocument();
    });

    it("renders the empty state", () => {
        render(
            <DataTable
                columns={columns}
                data={[]}
                rowKey={(row) => row.id}
            />
        );

        expect(
            screen.getByText("No records found")
        ).toBeInTheDocument();
    });

    it("renders the loading state", () => {
        render(
            <DataTable
                columns={columns}
                data={[]}
                rowKey={(row) => row.id}
                loading
            />
        );

        expect(
            screen.getByText("Loading data...")
        ).toBeInTheDocument();
    });
});