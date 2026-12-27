import { describe, expect, it } from "vitest";
import { buildQueryParams } from "./query-params";

describe("buildQueryParams", () => {
  it("omits empty values and serializes the remaining params", () => {
    expect(
      buildQueryParams({
        search: " yerba ",
        category_uuid: undefined,
        margin_status: "",
        page: 2,
        limit: 10,
      }),
    ).toEqual({
      search: "yerba",
      page: "2",
      limit: "10",
    });
  });
});
