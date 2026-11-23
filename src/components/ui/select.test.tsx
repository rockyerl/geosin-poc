import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "./select";

type Fruit = "apple" | "pear";
const OPTIONS: { value: Fruit; label: string }[] = [
  { value: "apple", label: "Apel" },
  { value: "pear", label: "Pir" },
];

describe("Select", () => {
  it("renders one option per entry with its label and value", () => {
    render(<Select aria-label="Buah" value="apple" options={OPTIONS} onValueChange={() => {}} />);

    const options = screen.getAllByRole("option") as HTMLOptionElement[];

    expect(options.map((o) => [o.value, o.textContent])).toEqual([
      ["apple", "Apel"],
      ["pear", "Pir"],
    ]);
    expect(screen.getByRole("combobox", { name: "Buah" })).toHaveValue("apple");
  });

  it("calls onValueChange with the chosen typed value", async () => {
    const onValueChange = vi.fn();
    render(
      <Select aria-label="Buah" value="apple" options={OPTIONS} onValueChange={onValueChange} />,
    );

    await userEvent.setup().selectOptions(screen.getByRole("combobox", { name: "Buah" }), "pear");

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("pear");
  });

  it("shows the focus border from a utility class so it outranks the base layer", () => {
    render(<Select aria-label="Buah" value="apple" options={OPTIONS} onValueChange={() => {}} />);

    expect(screen.getByRole("combobox", { name: "Buah" })).toHaveClass("focus-visible:border-ring");
  });

  it("sizes the control from the density token and merges a caller class", () => {
    render(
      <Select
        aria-label="Buah"
        className="w-40"
        value="apple"
        options={OPTIONS}
        onValueChange={() => {}}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Buah" })).toHaveClass("h-control", "w-40");
  });
});
