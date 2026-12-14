import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { routes } from "./routes";
import { pages, projects } from "./content";

const visit = (path) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);

test("home shows the menu and the portrait", () => {
  visit("/");
  const menu = screen.getByRole("navigation", { name: "Main" });
  pages.forEach((p) => expect(menu).toHaveTextContent(p.label));
  expect(screen.getByAltText("Andrew Nong in a black blazer and glasses")).toBeInTheDocument();
});

test("projects page lists every project with its link", () => {
  visit("/projects");
  projects.forEach((p) => expect(screen.getByRole("heading", { name: p.name })).toBeInTheDocument());
  expect(screen.getAllByRole("link", { name: /repository|live site/ })).toHaveLength(projects.length);
});

test("the menu marks the current page", () => {
  visit("/about");
  expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
});

test("an unknown address shows a way back", () => {
  visit("/nope");
  expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "go to the home page" })).toHaveAttribute("href", "/");
});
