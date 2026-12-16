import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FeatureBoundary } from "../FeatureBoundary";

function BrokenFeature(): never {
  throw new Error("deliberate test failure");
}

function HealthyFeature() {
  return <p>Healthy feature still works</p>;
}

describe("feature error isolation", () => {
  it("contains one render error while a sibling remains visible", () => {
    render(
      <div>
        <FeatureBoundary featureName="Broken module"><BrokenFeature /></FeatureBoundary>
        <FeatureBoundary featureName="Healthy module"><HealthyFeature /></FeatureBoundary>
      </div>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Broken module could not be displayed");
    expect(screen.getByText("Healthy feature still works")).toBeInTheDocument();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
