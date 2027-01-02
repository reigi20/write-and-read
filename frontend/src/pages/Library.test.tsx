import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Library from "./Library";

const reply = (status: number, body: unknown) =>
  Promise.resolve({
    ok: status < 400,
    status,
    json: () => Promise.resolve(body),
  });

const card = {
  id: 7,
  title: "The Lighthouse",
  synopsis: null,
  coverUrl: null,
  status: "ongoing",
  createdAt: "2026-12-01T10:00:00.000Z",
  genre: { id: 1, name: "Fantasy" },
  author: { id: 2, username: "ana", displayName: "Ana Ruiz", avatarUrl: null },
  tags: [],
  likeCount: 0,
  authorFollowerCount: 1,
  chapterCount: 2,
};

const purchase = {
  id: 1,
  amountCents: 99,
  currency: "eur",
  purchasedAt: "2026-12-20T10:00:00.000Z",
  work: { id: 3, title: "Bought Story" },
  chapter: { number: 2, title: "Two" },
};

// Answers each URL with the data it would really return.
function mockApi(purchases: unknown[], followed: unknown[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      url.includes("/works/following")
        ? reply(200, { items: followed })
        : reply(200, { items: purchases }),
    ),
  );
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Library />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Library page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows empty messages when there is nothing yet", async () => {
    mockApi([], []);
    setup();
    expect(
      await screen.findByText(/No works from followed authors yet/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You haven't bought any chapters yet."),
    ).toBeInTheDocument();
  });

  it("lists the works of followed authors and the bought chapters", async () => {
    mockApi([purchase], [card]);
    setup();
    expect(
      await screen.findByRole("link", { name: "The Lighthouse" }),
    ).toHaveAttribute("href", "/works/7");
    expect(screen.getByText("Bought Story — Chapter 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read" })).toHaveAttribute(
      "href",
      "/works/3/chapters/2",
    );
  });

  it("shows the error when the purchases cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        reply(500, { error: { code: "INTERNAL", message: "Server exploded" } }),
      ),
    );
    setup();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Server exploded",
    );
  });
});
