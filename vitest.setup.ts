import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { installDomStubs } from "./src/test/dom-stubs";
import { installMatchMedia, resetMatchMedia } from "./src/test/match-media";

// The 1 s default is too tight when the full suite runs jsdom files in parallel: a route
// redirect (role-guard test) missed it under load, failing 3 of 4 runs. Still inside testTimeout.
configure({ asyncUtilTimeout: 3000 });

installMatchMedia();
installDomStubs();

// Same starting point as index.html. Each test file gets a fresh jsdom whose <html> is bare,
// so this runs before every test, not only after.
function resetDocument(): void {
  localStorage.clear();
  resetMatchMedia();
  document.documentElement.className = "dark";
  document.documentElement.setAttribute("lang", "id");
  document.documentElement.dataset.density = "compact";
}

beforeEach(resetDocument);

afterEach(() => {
  cleanup();
  resetDocument();
});
