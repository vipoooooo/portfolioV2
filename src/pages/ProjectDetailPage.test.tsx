import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { projects } from "../data/projects.data";
import ProjectDetailPage from "./ProjectDetailPage";

const renderProject = (id: string) =>
  render(
    <MemoryRouter initialEntries={[`/project/${id}`]}>
      <Routes>
        <Route path="/project/:id" element={<ProjectDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ProjectDetailPage", () => {
  it("shows an open project and sets the tab title", () => {
    renderProject("filelog");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Filelog"
    );
    expect(document.title).toBe("Filelog | Viphou Chhun");
  });

  it("keeps locked projects private when opened by URL", () => {
    renderProject("billzone");
    expect(screen.getByText("Project not found")).toBeTruthy();
    expect(screen.queryByText(/BillZone/)).toBeNull();
  });

  it("ships no case study details for locked projects", () => {
    const locked = projects.filter((project) => project.active === false);
    expect(locked.every((project) => !project.details)).toBe(true);
  });
});
