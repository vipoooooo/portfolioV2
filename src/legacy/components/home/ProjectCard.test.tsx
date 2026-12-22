import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import type { Project } from "../../types/project.types";
import ProjectCard from "./ProjectCard";

const project: Project = {
  id: "demo",
  title: "Demo project",
  client: "Client",
  date: "Jan 01, 2026",
  description: "Description",
  image: "/demo.webp",
  color: "#fff",
};

const renderCard = (overrides: Partial<Project> = {}) =>
  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={<ProjectCard project={{ ...project, ...overrides }} />}
        />
        <Route path="/legacy/project/:id" element={<p>Case study</p>} />
      </Routes>
    </MemoryRouter>
  );

afterEach(cleanup);

describe("ProjectCard", () => {
  it("opens the case study from the keyboard", async () => {
    const user = userEvent.setup();
    renderCard();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link"));
    await user.keyboard("{Enter}");
    expect(screen.getByText("Case study")).toBeTruthy();
  });

  it("does not link to a locked project", () => {
    renderCard({ active: false });
    expect(screen.getByText("Demo project")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
