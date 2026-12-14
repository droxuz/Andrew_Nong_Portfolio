import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { routes } from "./routes";
import { contacts, experience, pages, profile, projects } from "./content";

const visit = (path) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);

test("home shows the menu and the portrait", () => {
  visit("/");
  const menu = screen.getByRole("navigation", { name: "Main" });
  pages.forEach((p) => expect(menu).toHaveTextContent(p.label));
  expect(screen.getByAltText(profile.portrait.alt)).toBeInTheDocument();
});

test("projects page lists every project with all of its links", () => {
  visit("/projects");
  projects.forEach((p) => expect(screen.getByRole("heading", { name: p.name })).toBeInTheDocument());
  const hrefs = screen.getAllByRole("link", { name: /repository|live site/i }).map((a) => a.getAttribute("href"));
  expect(hrefs).toEqual(projects.flatMap((p) => p.links.map((l) => l.href)));
});

test("about page shows current experience", () => {
  visit("/about");
  experience.forEach((x) => expect(screen.getByRole("heading", { name: x.role })).toBeInTheDocument());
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

test("clicking the email on the contact page copies it", async () => {
  const writeText = jest.fn().mockResolvedValue();
  Object.assign(navigator, { clipboard: { writeText } });
  visit("/contact");
  const email = contacts.find((c) => c.label === "Email").value;
  const main = screen.getByRole("main");
  fireEvent.click(within(main).getByRole("button", { name: new RegExp(email) }));
  expect(writeText).toHaveBeenCalledWith(email);
  expect(await within(main).findByText("Copied")).toBeInTheDocument();
});
