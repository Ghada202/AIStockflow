import {
    describe,
    it,
    expect,
} from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import StatusBadge from "../StatusBadge";

describe("StatusBadge", () => {
    it("renders low stock status", () => {
        render(
            <StatusBadge status="LOW_STOCK" />
        );

        expect(
            screen.getByText("Low stock")
        ).toHaveClass("sf-badge--warning");
    });

    it("renders out of stock status", () => {
        render(
            <StatusBadge status="OUT_OF_STOCK" />
        );

        expect(
            screen.getByText("Out of stock")
        ).toHaveClass("sf-badge--danger");
    });

    it("renders completed transfers", () => {
        render(
            <StatusBadge status="COMPLETED" />
        );

        expect(
            screen.getByText("Completed")
        ).toHaveClass("sf-badge--success");
    });

    it("handles unknown statuses", () => {
        render(
            <StatusBadge status="CUSTOM_STATUS" />
        );

        expect(
            screen.getByText("CUSTOM STATUS")
        ).toHaveClass("sf-badge--neutral");
    });
});