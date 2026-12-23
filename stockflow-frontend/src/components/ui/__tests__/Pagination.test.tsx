import {
    describe,
    it,
    expect,
    vi,
} from "vitest";

import {
    render,
    screen,
    fireEvent,
} from "@testing-library/react";

import Pagination from "../Pagination";

describe("Pagination", () => {
    it("disables previous page on first page", () => {
        render(
            <Pagination
                page={0}
                size={20}
                totalElements={100}
                totalPages={5}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: "Previous page",
            })
        ).toBeDisabled();
    });

    it("requests the next zero-based page", () => {
        const onPageChange = vi.fn();

        render(
            <Pagination
                page={0}
                size={20}
                totalElements={100}
                totalPages={5}
                onPageChange={onPageChange}
            />
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Next page",
            })
        );

        expect(onPageChange).toHaveBeenCalledWith(1);
    });

    it("disables next page on last page", () => {
        render(
            <Pagination
                page={4}
                size={20}
                totalElements={100}
                totalPages={5}
                onPageChange={vi.fn()}
            />
        );

        expect(
            screen.getByRole("button", {
                name: "Next page",
            })
        ).toBeDisabled();
    });
});