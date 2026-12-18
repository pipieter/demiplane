import { Token } from "../../src/models/token";
import TokenMapView from "../../src/views/tokenmap";
import mocking from "../mocking";
import { beforeEach, describe, expect, test } from "vitest";

function assertDOMToken(token: Token) {
  const drawn = document.getElementById(token.id);
  expect(drawn instanceof SVGElement).toBe(true);

  if (token.type === "circle" || token.type === "rectangle") {
    if (token.border) {
      expect(drawn?.getAttribute("fill")).toBe("none");
      expect(drawn?.getAttribute("stroke")).toBe(token.color);
      expect(drawn?.getAttribute("stroke-width")).toBe(`${token.border}px`);
    } else {
      expect(drawn?.getAttribute("fill")).toBe(token.color);
      expect(drawn?.getAttribute("stroke")).toBe("none");
    }
  }

  switch (token.type) {
    case "circle": {
      const cx = token.x + token.w / 2;
      const cy = token.y + token.h / 2;

      const borderOffset = token.border ? token.border / 2 : 0;
      const rx = token.w / 2 - borderOffset;
      const ry = token.h / 2 - borderOffset;

      expect(drawn?.tagName).toBe("ellipse");
      expect(drawn?.getAttribute("cx")).toBeCloseTo(cx);
      expect(drawn?.getAttribute("cy")).toBeCloseTo(cy);
      expect(drawn?.getAttribute("rx")).toBeCloseTo(rx);
      expect(drawn?.getAttribute("ry")).toBeCloseTo(ry);
      expect(drawn?.getAttribute("transform")).toContain(`rotate(${token.r}`);
      break;
    }

    case "rectangle": {
      const borderOffset = token.border ? token.border / 2 : 0;
      const x = token.x + borderOffset;
      const y = token.y + borderOffset;
      const w = token.w - (token.border || 0);
      const h = token.h - (token.border || 0);

      expect(drawn?.tagName).toBe("rect");
      expect(drawn?.getAttribute("x")).toBeCloseTo(x);
      expect(drawn?.getAttribute("y")).toBeCloseTo(y);
      expect(drawn?.getAttribute("width")).toBeCloseTo(w);
      expect(drawn?.getAttribute("height")).toBeCloseTo(h);
      expect(drawn?.getAttribute("transform")).toContain(`rotate(${token.r}`);
      break;
    }

    case "line":
      expect(drawn?.tagName).toBe("line");
      expect(drawn?.getAttribute("x1")).toBeCloseTo(token.x);
      expect(drawn?.getAttribute("y1")).toBeCloseTo(token.y);
      expect(drawn?.getAttribute("x2")).toBeCloseTo(token.x + token.w);
      expect(drawn?.getAttribute("y2")).toBeCloseTo(token.y + token.h);
      expect(drawn?.getAttribute("transform")).toBeNull(); // We don't rotate lines.
      break;

    case "image":
      expect(drawn?.tagName).toBe("image");
      expect(drawn?.getAttribute("x")).toBeCloseTo(token.x);
      expect(drawn?.getAttribute("y")).toBeCloseTo(token.y);
      expect(drawn?.getAttribute("width")).toBeCloseTo(token.w);
      expect(drawn?.getAttribute("height")).toBeCloseTo(token.h);
      expect(drawn?.getAttribute("transform")).toContain(`rotate(${token.r}`);
      break;

    default:
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      throw new Error(`Unsupported token type: ${(token as any).type}`);
  }
}

describe("TokenView", () => {
  let view: TokenMapView;

  beforeEach(() => {
    view = new TokenMapView();
  });

  describe("Initialization", () => {
    test("should find all required DOM elements", () => {
      expect(view.layer).toBeDefined();
    });
  });

  describe("Token Creation", () => {
    test.each(mocking.token.getAllVariants())("should be able to create $type ($name)", (token) => {
      const shouldBeNull = document.getElementById(token.id);
      expect(shouldBeNull).toBeNull();

      view.create(token);
      assertDOMToken(token);
    });

    test("should apply off-board styling only when a token is fully outside the board", () => {
      const token = mocking.token.getRect({ x: 1100, y: 1100 });

      view.create(token);

      expect(document.getElementById(token.id)?.classList.contains("off-board")).toBe(true);
    });

    test("should not apply off-board styling to a token that partially overlaps the board", () => {
      const token = mocking.token.getRect({ x: -32, y: 64 });

      view.create(token);

      expect(document.getElementById(token.id)?.classList.contains("off-board")).toBe(false);
    });
  });

  describe("Token Redrawing", () => {
    test.each(mocking.token.getAllVariants())("should be able to create $type ($name)", (token) => {
      view.create(token);
      token.x += 100;
      token.y += 100;
      token.w += 100;
      token.h += 100;
      token.r += 100;

      view.redraw(token);
      assertDOMToken(token);
    });

    test("should update off-board styling when a token moves back onto the board", () => {
      const token = mocking.token.getRect({ x: 1100, y: 1100 });
      view.create(token);
      token.x = 64;
      token.y = 64;

      view.redraw(token);

      expect(document.getElementById(token.id)?.classList.contains("off-board")).toBe(false);
    });

    test("should refresh off-board styling when board dimensions change", () => {
      const token = mocking.token.getRect({ x: 500, y: 500 });
      view.create(token);
      view.layer.setAttribute("width", "400px");
      view.layer.setAttribute("height", "400px");

      view.refreshOffboardStyles([token]);

      expect(document.getElementById(token.id)?.classList.contains("off-board")).toBe(true);
    });
  });

  describe("Token Deletion", () => {
    test.each(mocking.token.getAllVariants())("should remove $type ($name) from the DOM", (token) => {
      view.create(token);

      expect(document.getElementById(token.id)).not.toBeNull();

      view.remove([token.id]);

      expect(document.getElementById(token.id)).toBeNull();
    });
  });
});
