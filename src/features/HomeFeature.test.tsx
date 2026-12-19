import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import HomeFeature from "./HomeFeature";

const STORAGE_KEY = "universal-creation-studio.projects.v1";

type SavedProject = {
  id: string;
  name: string;
  kind: "app" | "game" | "website";
  createdAt: string;
  updatedAt: string;
};

function seedProject(name: string, kind: SavedProject["kind"] = "website") {
  const timestamp = "2026-12-18T00:00:00.000Z";
  const saved: SavedProject[] = [{
    id: "known-project",
    name,
    kind,
    createdAt: timestamp,
    updatedAt: timestamp
  }];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
}

function readSavedProjects(): SavedProject[] {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as SavedProject[];
}

function openCreateDialog() {
  fireEvent.click(screen.getByRole("button", { name: /New Project/ }));
  return screen.getByRole("dialog", { name: "Create a project" });
}

describe("Universal Creation Studio home and project feature", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("creates a website project, stores its type, and shows it in Projects", async () => {
    render(<HomeFeature />);

    expect(screen.getByRole("heading", { name: "Hello, Creator." })).toBeInTheDocument();
    expect(screen.getByText("No projects yet")).toBeInTheDocument();

    const dialog = openCreateDialog();
    fireEvent.change(within(dialog).getByLabelText("Project name"), { target: { value: "My First Website" } });
    fireEvent.change(within(dialog).getByLabelText("Project type"), { target: { value: "website" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Project" }));

    expect(await screen.findByText("My First Website")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent('"My First Website" was saved in this browser.');
    expect(readSavedProjects()).toEqual([
      expect.objectContaining({ name: "My First Website", kind: "website" })
    ]);
    expect(screen.getByText(/Website · Updated/)).toBeInTheDocument();
  });

  it("trims whitespace from project names before saving", async () => {
    render(<HomeFeature />);
    const dialog = openCreateDialog();

    fireEvent.change(within(dialog).getByLabelText("Project name"), { target: { value: "  Trimmed Project  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Project" }));

    expect(await screen.findByText("Trimmed Project")).toBeInTheDocument();
    expect(readSavedProjects()[0].name).toBe("Trimmed Project");
  });

  it("rejects an empty project name and does not create a project", async () => {
    render(<HomeFeature />);
    const dialog = openCreateDialog();
    const form = dialog.querySelector("form");

    if (!form) {
      throw new Error("The Create Project dialog is missing its form.");
    }

    fireEvent.submit(form);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Enter a name for your project.");
    expect(readSavedProjects()).toHaveLength(0);
    expect(screen.getByRole("dialog", { name: "Create a project" })).toBeInTheDocument();
  });

  it("uses the Game Creator action to preselect Game", async () => {
    render(<HomeFeature />);
    fireEvent.click(screen.getByRole("button", { name: /Game Creator/ }));

    const dialog = screen.getByRole("dialog", { name: "Create a project" });
    expect(within(dialog).getByLabelText("Project type")).toHaveValue("game");

    fireEvent.change(within(dialog).getByLabelText("Project name"), { target: { value: "First Game" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Project" }));

    expect(await screen.findByText("First Game")).toBeInTheDocument();
    expect(readSavedProjects()[0].kind).toBe("game");
    expect(screen.getByText(/Game · Updated/)).toBeInTheDocument();
  });

  it("restores saved projects after the component is mounted again", () => {
    seedProject("Saved Workspace", "app");

    render(<HomeFeature />);

    expect(screen.getByText("Saved Workspace")).toBeInTheDocument();
    expect(screen.getByText(/Mobile app · Updated/)).toBeInTheDocument();
  });

  it("closes the project dialog on Cancel without changing saved data", () => {
    render(<HomeFeature />);
    const dialog = openCreateDialog();

    fireEvent.change(within(dialog).getByLabelText("Project name"), { target: { value: "Unsubmitted Project" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog", { name: "Create a project" })).not.toBeInTheDocument();
    expect(readSavedProjects()).toHaveLength(0);
  });

  it("keeps a project when the deletion confirmation is cancelled", () => {
    seedProject("Keep This Project");
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<HomeFeature />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Keep This Project" }));

    expect(confirmSpy).toHaveBeenCalledWith('Delete "Keep This Project" from this browser?');
    expect(screen.getByText("Keep This Project")).toBeInTheDocument();
    expect(readSavedProjects()).toHaveLength(1);
  });

  it("deletes a project only after confirmation and persists the deletion", async () => {
    seedProject("Remove This Project");
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<HomeFeature />);
    fireEvent.click(screen.getByRole("button", { name: "Delete Remove This Project" }));

    await waitFor(() => expect(screen.queryByText("Remove This Project")).not.toBeInTheDocument());
    await waitFor(() => expect(readSavedProjects()).toHaveLength(0));
    expect(screen.getByRole("status")).toHaveTextContent('"Remove This Project" was removed from this browser.');
    expect(screen.getByText("No projects yet")).toBeInTheDocument();
  });

  it("does not pretend the AI connection exists or send an AI request", () => {
    render(<HomeFeature />);
    fireEvent.click(screen.getByRole("button", { name: /AI Builder/ }));

    expect(screen.getByRole("dialog", { name: "AI connection is not configured yet" })).toBeInTheDocument();
    expect(screen.getByText(/no AI request has been made/i)).toBeInTheDocument();
  });

  it("handles corrupted local storage without crashing", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not valid json");

    render(<HomeFeature />);

    expect(screen.getByRole("heading", { name: "Hello, Creator." })).toBeInTheDocument();
    expect(screen.getByText("No projects yet")).toBeInTheDocument();
  });

  it("shows a clear notice when browser storage cannot be written", async () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Storage quota exceeded", "QuotaExceededError");
    });

    render(<HomeFeature />);

    expect(await screen.findByRole("status")).toHaveTextContent("Browser storage is unavailable");
  });
});
