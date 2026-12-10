import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConsentForm } from "./ConsentForm";

const label = "Acepto que mi voz se grabe para recibir retroalimentación";

describe("Recording consent form", () => {
  it("requires affirmative consent before requesting microphone access", async () => {
    const onRequest = vi.fn(async () => {});
    const onConsentChange = vi.fn();
    render(<ConsentForm busy={false} canRequest onRequest={onRequest} onConsentChange={onConsentChange} />);
    const button = screen.getByRole("button", { name: "Permitir micrófono" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onRequest).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: label }));
    expect(onConsentChange).toHaveBeenCalledWith(true);
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await waitFor(() => expect(onRequest).toHaveBeenCalledTimes(1));
  });

  it("reports consent revocation and disables permission request", () => {
    const onConsentChange = vi.fn();
    render(<ConsentForm busy={false} canRequest onRequest={vi.fn()} onConsentChange={onConsentChange} />);
    const checkbox = screen.getByRole("checkbox", { name: label });
    fireEvent.click(checkbox);
    fireEvent.click(checkbox);
    expect(onConsentChange).toHaveBeenLastCalledWith(false);
    expect((screen.getByRole("button", { name: "Permitir micrófono" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("does not allow a second request while busy", () => {
    render(<ConsentForm busy canRequest onRequest={vi.fn()} onConsentChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: label }));
    expect((screen.getByRole("button", { name: "Permitir micrófono" }) as HTMLButtonElement).disabled).toBe(true);
  });
});