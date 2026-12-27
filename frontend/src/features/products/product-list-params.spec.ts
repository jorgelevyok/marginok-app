import { describe, expect, it } from "vitest";
import {
  mergeProductListQuery,
  parseProductListSearchParams,
  productListSearchParamsNeedReplace,
  serializeProductListSearchParams,
} from "./product-list-params";

describe("product list URL params", () => {
  it("applies defaults when parameters are absent", () => {
    expect(parseProductListSearchParams(new URLSearchParams())).toEqual({
      search: undefined,
      category_uuid: undefined,
      margin_status: undefined,
      sort_by: "name",
      sort_order: "asc",
      page: 1,
      limit: 10,
    });
  });

  it("normalizes invalid pagination, sorting, UUID and margin values", () => {
    const parsed = parseProductListSearchParams(
      new URLSearchParams(
        "page=-2&limit=101&category_uuid=lacteos&sort_by=stock&sort_order=up&margin_status=alto&search=",
      ),
    );

    expect(parsed).toEqual({
      search: undefined,
      category_uuid: undefined,
      margin_status: undefined,
      sort_by: "name",
      sort_order: "asc",
      page: 1,
      limit: 10,
    });
  });

  it("normalizes a non-numeric or zero page", () => {
    expect(
      parseProductListSearchParams(new URLSearchParams("page=abc")).page,
    ).toBe(1);
    expect(parseProductListSearchParams(new URLSearchParams("page=0")).page).toBe(
      1,
    );
  });

  it("keeps special characters in a valid search", () => {
    const parsed = parseProductListSearchParams(
      new URLSearchParams("search=yerba%20%26%20mate"),
    );

    expect(parsed.search).toBe("yerba & mate");
  });

  it("uses the first value when a parameter is duplicated", () => {
    const parsed = parseProductListSearchParams(
      new URLSearchParams("search=yerba&search=aceite"),
    );

    expect(parsed.search).toBe("yerba");
    expect(
      productListSearchParamsNeedReplace(
        new URLSearchParams("search=yerba&search=aceite"),
        serializeProductListSearchParams(parsed),
      ),
    ).toBe(true);
  });

  it("resets the page when a filter or the limit changes", () => {
    const current = parseProductListSearchParams(
      new URLSearchParams("search=yerba&page=2&limit=10"),
    );

    expect(mergeProductListQuery(current, { search: "aceite" }).page).toBe(1);
    expect(mergeProductListQuery(current, { limit: 20 }).page).toBe(1);
    expect(mergeProductListQuery(current, { page: 2 }).search).toBe("yerba");
  });
});
