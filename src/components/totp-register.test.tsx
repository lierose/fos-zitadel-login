import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { TotpRegister } from "./totp-register";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/actions/verify", () => ({
  verifyTOTP: vi.fn(),
}));

vi.mock("@/lib/actions/flow", () => ({
  handleServerActionResponse: vi.fn(),
  completeFlowOrGetUrl: vi.fn(),
}));

vi.mock("qrcode.react", () => ({
  QRCodeSVG: ({ value }: { value: string }) => <svg data-testid="qr-code" data-value={value} />,
}));

describe("TotpRegister", () => {
  afterEach(cleanup);

  test("should autofocus the code input on mount", () => {
    const { getByTestId } = render(<TotpRegister uri="otpauth://totp/test" secret="SECRET" />);
    expect(getByTestId("code-text-input")).toHaveFocus();
  });

  test("uses the provider's enrollment link unchanged and keeps the secret out of visible text", async () => {
    const uri = "otpauth://totp/IFA%20Systems%20FOS%20RevOps:test?issuer=IFA%20Systems%20FOS%20RevOps&secret=EXAMPLE";
    const { getByTestId, getByText, container } = render(<TotpRegister uri={uri} secret="EXAMPLE" />);
    expect(getByTestId("qr-code")).toHaveAttribute("data-value", uri);
    expect(getByText("IFA Systems FOS RevOps")).toHaveAttribute("href", uri);
    expect(container.textContent).not.toContain("EXAMPLE");
    fireEvent.input(getByTestId("code-text-input"), { target: { value: "012-345" } });
    expect(getByTestId("code-text-input")).toHaveValue("012 345");
    await waitFor(() => expect(getByTestId("submit-button")).toBeEnabled());
  });
});
