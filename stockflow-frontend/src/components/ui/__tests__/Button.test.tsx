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

import Button from "../Button";

describe("Button", () => {
    it("renders its label", () => {
        render(<Button>Save</Button>);

        expect(
            screen.getByRole("button", {
                name: "Save",
            })
        ).toBeInTheDocument();
    });

    it("handles click events", () => {
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Save
            </Button>
        );

        fireEvent.click(
            screen.getByRole("button")
        );

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("is disabled while loading", () => {
        render(
            <Button loading>
                Saving
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toBeDisabled();
    });

    it("uses the danger variant", () => {
        render(
            <Button variant="danger">
                Archive
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass("sf-button--danger");
    });
});