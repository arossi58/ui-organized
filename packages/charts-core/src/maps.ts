/*!
 * @ui-organized/charts-core/maps bundles TopoJSON from world-atlas 2.0.2 and
 * us-atlas 3.0.1, each under this licence:
 *
 * Copyright 2013-2019 Michael Bostock
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
 * AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
 * LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
 * OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
 * PERFORMANCE OF THIS SOFTWARE.
 *
 * The shapes are Natural Earth's (world-atlas) and the US Census Bureau's
 * cartographic boundaries (us-atlas), both in the public domain.
 */
/**
 * Shapes for MapChart, as `@ui-organized/charts-core/maps`.
 *
 * A separate entry, so map data reaches only a bundle that imports it:
 * MapChart's `topology` is a required prop, and nothing in the main entry
 * imports this one. Each shape set is its own export, so a page that draws
 * only the United States carries no world.
 *
 * Any TopoJSON fits `topology`; these are a starting point, not the only
 * source. To swap one, import another file and pass it instead.
 */
import worldCountries110m from "world-atlas/countries-110m.json";
import usStates10m from "us-atlas/states-10m.json";

import type { ChartTopology } from "./types.js";

/**
 * Every country, at 1:110 million (world-atlas `countries-110m`), 39 KB
 * gzipped. Objects: `countries`, each with its ISO 3166-1 numeric code as
 * `id` (`"840"`) and its name as `properties.name` ("United States of
 * America"); and `land`, the countries merged, for a backdrop without borders.
 */
export const worldCountries: ChartTopology = worldCountries110m;

/**
 * Every US state, the District of Columbia and the territories, at 1:10
 * million (us-atlas `states-10m`), 37 KB gzipped. Objects: `states`, each
 * with its two-digit FIPS code as `id` (`"06"`) and its name as
 * `properties.name` ("California"); and `nation`, the outline. Draw it with
 * `projection="albersUsa"`, which insets Alaska and Hawaii.
 */
export const usStates: ChartTopology = usStates10m;
