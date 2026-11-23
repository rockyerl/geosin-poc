import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { installMatchMedia, resetMatchMedia } from "./src/test/match-media";

installMatchMedia();

// Same starting point as index.html. Each test file gets a fresh jsdom whose <html> is bare,
// so this runs before every test, not only after.
function resetDocument(): void {
  localStorage.clear();
  resetMatchMedia();
  document.documentElement.className = "dark";
  document.documentElement.setAttribute("lang", "id");
}

beforeEach(resetDocument);

afterEach(() => {
  cleanup();
  resetDocument();
});
