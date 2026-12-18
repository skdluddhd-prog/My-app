import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import HomeFeature from "./HomeFeature";

describe("Universal Creation Studio home and project feature", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("creates a project and shows it in the Projects view", async () => {
    render(<HomeFeature />);

    expect(screen.getByRole("heading", { name: "Hello, Creator." })).toBeInTheDocument();
    expect(screen.getByText("No projects yet")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /New Project/ }));
    const dialog = screen.getByRole("dialog", { name: "Create a project" });
    fireEvent.change(within(dialog).getByLabelText("Project name"), { target: { value: "My First Website" } });
    fireEvent.change(within(dialog).getByLabelText("Project type"), { target: { value: "website" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Project" }));

    expect(await screen.findByText("My First Website")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent('"My First Website" was saved in this browser.');
    expect(JSON.parse(window.localStorage.getItem("universal-creation-studio.projects.v1") ?? "[]")).toHaveLength(1);
  });

  it("restores saved projects after the component is mounted again", () => {
    const saved = [{
      id: "known-project",
      name: "Saved Workspace",
      kind: "app",
      createdAt: "2026-12-18T00:00:00.000Z",
      updatedAt: "2026-12-18T00:00:00.000Z"
    }];
    window.localStorage.setItem("universal-creation-studio.projects.v1", JSON.stringify(saved));

    render(<HomeFeature />);
    expect(screen.getByText("Saved Workspace")).toBeInTheDocument();
    expect(screen.getByText("Mobile app · Updated Dec 18, 2026")).toBeInTheDocument();
  });

  it("does not pretend the AI connection exists", () => {
    render(<HomeFeature />);
    fireEvent.click(screen.getByRole("button", { name: /AI Builder/ }));
    expect(screen.getByRole("dialog", { name: "AI connection is not configured yet" })).toBeInTheDocument();
    expect(screen.getByText(/no AI request has been made/i)).toBeInTheDocument();
  });
});
