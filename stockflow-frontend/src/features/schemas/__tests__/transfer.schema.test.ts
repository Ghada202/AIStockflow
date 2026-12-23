import {
    describe,
    it,
    expect,
} from "vitest";

import {
    transferSchema,
} from "../../transfers/schemas/transfer.schema";

const validTransfer = {
    sourceWarehouseId: 1,
    destinationWarehouseId: 2,
    reason: "Replenishment",
    items: [
        {
            productId: 1,
            quantity: 10,
        },
    ],
};

describe("transferSchema", () => {
    it("accepts a valid transfer", () => {
        expect(
            transferSchema.safeParse(
                validTransfer
            ).success
        ).toBe(true);
    });

    it("rejects identical warehouses", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                destinationWarehouseId: 1,
            }).success
        ).toBe(false);
    });

    it("rejects empty items", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [],
            }).success
        ).toBe(false);
    });

    it("rejects zero quantity", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [
                    {
                        productId: 1,
                        quantity: 0,
                    },
                ],
            }).success
        ).toBe(false);
    });

    it("rejects negative quantity", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [
                    {
                        productId: 1,
                        quantity: -5,
                    },
                ],
            }).success
        ).toBe(false);
    });

    it("rejects decimal quantity", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [
                    {
                        productId: 1,
                        quantity: 2.5,
                    },
                ],
            }).success
        ).toBe(false);
    });

    it("rejects duplicate products", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [
                    {
                        productId: 1,
                        quantity: 5,
                    },
                    {
                        productId: 1,
                        quantity: 10,
                    },
                ],
            }).success
        ).toBe(false);
    });

    it("accepts multiple different products", () => {
        expect(
            transferSchema.safeParse({
                ...validTransfer,
                items: [
                    {
                        productId: 1,
                        quantity: 5,
                    },
                    {
                        productId: 2,
                        quantity: 10,
                    },
                ],
            }).success
        ).toBe(true);
    });
});