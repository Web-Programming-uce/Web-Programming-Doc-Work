
import {
  screen,
} from "@testing-library/react";

import {
  describe,
  expect,
  it,
} from "vitest";

import { useChallengeQuery } from "./queries";

import {
  renderWithProviders,
} from "../../test/renderWithProviders";

function ChallengeProbe({ id }: { id: string }) {
  const {
    data,
    isPending,
    isError,
  } = useChallengeQuery(id);

  if (isPending) {
    return <p role="status">Loading</p>;
  }

  if (isError) {
    return <p role="alert">Challenge not found</p>;
  }

  return <h1>{data?.title}</h1>;
}

describe("Individual challenge query", () => {
  it("loads an individual challenge", async () => {
    renderWithProviders(
      <ChallengeProbe id="intro" />,
    );

    expect(
      await screen.findByRole("heading", {
        name: "Preséntate",
      }),
    ).toBeTruthy();
  });

  it("handles a missing challenge", async () => {
    renderWithProviders(
      <ChallengeProbe id="missing" />,
    );

    expect(
      await screen.findByRole("alert"),
    ).toBeTruthy();
  });

  it("stores the challenge under its query key", async () => {
    const { queryClient } = renderWithProviders(
      <ChallengeProbe id="intro" />,
    );

    await screen.findByRole("heading", {
      name: "Preséntate",
    });

    expect(
      queryClient.getQueryData([
        "challenge",
        "intro",
      ]),
    ).toMatchObject({
      id: "intro",
      language: "ES",
      durationSeconds: 60,
    });
  });
});
