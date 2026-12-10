import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useAudioPreview } from "./useAudioPreview";

it("releases old preview URLs when replaced and unmounted", () => {
  const create = vi.fn().mockReturnValueOnce("blob:first").mockReturnValueOnce("blob:second");
  const revoke = vi.fn();
  class TestURL extends URL {
    static createObjectURL = create;
    static revokeObjectURL = revoke;
  }
  vi.stubGlobal("URL", TestURL);
  const first = new Blob(["first"], { type: "audio/webm" });
  const second = new Blob(["second"], { type: "audio/webm" });
  const { result, rerender, unmount } = renderHook(({ blob }: { blob: Blob | null }) => useAudioPreview(blob), { initialProps: { blob: first } });
  expect(result.current).toBe("blob:first");
  rerender({ blob: second });
  expect(revoke).toHaveBeenCalledWith("blob:first");
  expect(result.current).toBe("blob:second");
  unmount();
  expect(revoke).toHaveBeenCalledWith("blob:second");
});