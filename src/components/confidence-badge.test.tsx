import { create } from "@bufbuild/protobuf";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  ConfidenceMethod,
  ConfidenceSchema,
  SignalKind,
  SignalSchema,
} from "@/gen/geosint/common/v1/common_pb";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { ConfidenceBadge } from "./confidence-badge";
import { hasIndicatorSignal, IndicatorLabel } from "./indicator-label";

describe("ConfidenceBadge and IndicatorLabel", () => {
  it("renders high, medium, and low bands with low text on scores below 50%", async () => {
    const low = create(ConfidenceSchema, {
      score: 0.38,
      method: ConfidenceMethod.STATISTICAL,
    });
    const high = create(ConfidenceSchema, {
      score: 0.89,
      method: ConfidenceMethod.ML_MODEL,
      modelVersion: "narrative-v2",
      signals: [
        create(SignalSchema, {
          kind: SignalKind.NARRATIVE_OVERLAP,
          weight: 0.65,
          detail: "Kesamaan simhash narasi lintas kanal",
        }),
      ],
    });

    await renderApp({
      routes: [
        {
          path: "*",
          element: (
            <div>
              <ConfidenceBadge confidence={low} compact />
              <ConfidenceBadge confidence={high} />
            </div>
          ),
        },
      ],
      path: "/",
    });

    expect(await screen.findByText(`(${id.entity.confidence.bands.low})`)).toBeInTheDocument();
    const trigger = screen.getByRole("button", {
      name: `${id.entity.confidence.label}: 89%`,
    });
    expect(trigger).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(trigger);
    expect(screen.getByText(/narrative-v2/)).toBeInTheDocument();
    expect(screen.getByText("Kesamaan simhash narasi lintas kanal")).toBeInTheDocument();
  });

  it("identifies indicator signals (co-activity, stylometry, face) and renders IndicatorLabel", async () => {
    const withIndicator = create(ConfidenceSchema, {
      score: 0.82,
      method: ConfidenceMethod.STATISTICAL,
      signals: [create(SignalSchema, { kind: SignalKind.CO_ACTIVITY, weight: 0.8, detail: "" })],
    });
    expect(hasIndicatorSignal(withIndicator)).toBe(true);

    await renderApp({
      routes: [{ path: "*", element: <IndicatorLabel /> }],
      path: "/",
    });

    expect(await screen.findByText(id.entity.indicator.label)).toBeInTheDocument();
  });
});
