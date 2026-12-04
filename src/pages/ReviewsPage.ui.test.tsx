import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://kordev.team/reviews/" });
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document,
  HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement,
  Node: dom.window.Node, NodeFilter: dom.window.NodeFilter,
  MutationObserver: dom.window.MutationObserver,
  CustomEvent: dom.window.CustomEvent,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  IS_REACT_ACT_ENVIRONMENT: true,
});
const require = createRequire(import.meta.url);
const { render, screen, fireEvent, cleanup, waitFor } = require("@testing-library/react");
const { MemoryRouter } = require("react-router-dom");
const { ReviewsPage } = require("./ReviewsPage");

test("screenshot links open a labelled dialog and Escape returns focus to the link", async () => {
  render(<MemoryRouter><ReviewsPage /></MemoryRouter>);
  const trigger = screen.getByRole("link", { name: "Увеличить скриншот: О сроках, понятном языке и доработках" });
  trigger.focus();
  fireEvent.click(trigger);
  await waitFor(() => assert.ok(screen.getByRole("dialog", { name: "О сроках, понятном языке и доработках" })));
  fireEvent.keyDown(document.activeElement, { key: "Escape" });
  await waitFor(() => assert.equal(screen.queryByRole("dialog"), null));
  await waitFor(() => assert.equal(document.activeElement, trigger));
  cleanup();
});
