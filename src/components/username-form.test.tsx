import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { UsernameForm } from "./username-form";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/actions/loginname", () => ({
  sendLoginname: vi.fn(),
}));

describe("UsernameForm", () => {
  afterEach(cleanup);

  test("should autofocus the loginName input on mount", () => {
    const { getByTestId } = render(
      <UsernameForm loginName="" requestId={undefined} loginSettings={undefined} submit={false} allowRegister={false} />,
    );
    expect(getByTestId("username-text-input")).toHaveFocus();
  });

  test("uses a placeholder and a full-width primary action", () => {
    const { getByTestId } = render(
      <UsernameForm loginName="" requestId={undefined} loginSettings={undefined} submit={false} allowRegister={false} />,
    );

    expect(getByTestId("username-text-input")).toHaveAttribute("placeholder", "placeholder");
    expect(getByTestId("submit-button")).toHaveClass("w-full");
  });

  test("only shows back to accounts when a remembered account exists", () => {
    const props = {
      loginName: "",
      requestId: undefined,
      loginSettings: undefined,
      submit: false,
      allowRegister: false,
    };
    const { queryByText, rerender, getByText } = render(<UsernameForm {...props} />);

    expect(queryByText("backToAccounts")).not.toBeInTheDocument();
    rerender(<UsernameForm {...props} hasRememberedAccounts />);
    fireEvent.click(getByText("backToAccounts"));
    expect(push).toHaveBeenCalledWith("/accounts");
  });
});
