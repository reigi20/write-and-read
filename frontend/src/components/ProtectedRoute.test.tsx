import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";

const reply = (status: number, body: unknown) =>
  Promise.resolve({
    ok: status < 400,
    status,
    json: () => Promise.resolve(body),
  });

function setup() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<p>Secret dashboard</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("sends a visitor without a session to the login page", async () => {
    setup();
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret dashboard")).toBeNull();
  });

  it("shows the page when the stored token is valid", async () => {
    localStorage.setItem("wr_token", "abc");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => reply(200, { user: { id: 1, username: "ana" } })),
    );
    setup();
    expect(await screen.findByText("Secret dashboard")).toBeInTheDocument();
  });

  it("logs out when the stored token is rejected", async () => {
    localStorage.setItem("wr_token", "expired");
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        reply(401, { error: { code: "UNAUTHORIZED", message: "Expired" } }),
      ),
    );
    setup();
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(localStorage.getItem("wr_token")).toBeNull();
  });
});
