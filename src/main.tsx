import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { routeTree } from "../app/routeTree.gen";
import { NotFound } from "./components/NotFound";
import { initSentry, Sentry } from "./lib/sentry";
import { captureReferral } from "./lib/referral";
import "./vendor-styles";
import "./index.css";

// Before the router can rewrite the address
captureReferral(window.location.search);

// Create a new router instance
const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFound,
  // Route errors are caught by the router's error boundary, so report them here.
  defaultOnCatch: (error) => {
    Sentry.captureException(error);
  },
});

initSentry(router);

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
