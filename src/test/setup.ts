import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

// jsdom has no layout engine.
window.scrollTo = () => {};

// jsdom does not implement modal dialogs.
HTMLDialogElement.prototype.showModal ??= function () {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function () {
  this.removeAttribute("open");
};

beforeEach(() => {
  localStorage.clear();
  location.hash = "";
});
afterEach(cleanup);
