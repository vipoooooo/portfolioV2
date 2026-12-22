import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ProjectPage from "../../pages/ProjectPage";
import WorkPage from "../../pages/WorkPage";
import { projects } from "../../data/portfolio.data";
import { restoreBrowser, stubBrowser } from "../../test/browser";

const picture = (id: string) =>
  document.querySelector(`[data-flight-box="${id}"] [data-media]`);

beforeEach(() => stubBrowser());

afterEach(() => {
  cleanup();
  restoreBrowser();
});

describe("MediaSlot", () => {
  it.each(projects.map((project) => project.id))(
    "shows the same media node on tile and hero: %s",
    (id) => {
      const home = render(<WorkPage />, { wrapper: MemoryRouter });
      const onTile = picture(id);
      expect(onTile).toBeTruthy();
      home.unmount();

      render(<ProjectPage id={id} />, { wrapper: MemoryRouter });
      expect(picture(id)).toBe(onTile);
    }
  );
});
