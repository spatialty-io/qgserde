import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getSupportedRasterRenderers,
  getSupportedSymbolLayerClasses,
  getSupportedSymbolType,
  getSupportedVectorRenderers,
  isWmsColorRasterLayer,
  isWmsColorSource,
  isWmsElevationRasterLayer,
  isWmsElevationSource,
  parseWmsSource,
  validateLayer,
  validateProject,
} from "./constraints.ts";
import { createProject } from "./project.ts";
import type { QgsRasterLayer, QgsVectorLayer } from "./types.ts";

const wmsColorLayer = (
  overrides: Partial<QgsRasterLayer> = {},
): QgsRasterLayer => ({
  type: "raster",
  id: "wms_color_layer_001",
  name: "OSM",
  provider: "wms",
  source:
    "type=xyz&url=https://tile.openstreetmap.org/%7Bz%7D/%7Bx%7D/%7By%7D.png&zmax=19&zmin=0",
  renderer: { type: "singlebandcolordata", band: 1, opacity: 1 },
  ...overrides,
});

const wmsTerrainLayer = (
  overrides: Partial<QgsRasterLayer> = {},
): QgsRasterLayer => ({
  type: "raster",
  id: "wms_terrain_layer_1",
  name: "Terrain",
  provider: "wms",
  source:
    "type=xyz&url=https://example.com/%7Bz%7D/%7Bx%7D/%7By%7D.png&interpretation=terrariumterrain&zmax=15&zmin=0",
  renderer: { type: "hillshade", band: 1, azimuth: 315, angle: 45 },
  ...overrides,
});

const vectorLayer = (
  overrides: Partial<QgsVectorLayer> = {},
): QgsVectorLayer => ({
  type: "vector",
  id: "vector_layer_00001",
  name: "Vec",
  provider: "ogr",
  source: "./vec.gpkg",
  geometry: "Polygon",
  fields: [],
  ...overrides,
});

test("parseWmsSource decodes URI parameters, repeated keys, and numeric bounds", () => {
  const parsed = parseWmsSource(
    "type=xyz&url=https://example.com/%7Bz%7D/%7Bx%7D/%7By%7D.png&layers=a&layers=b&styles=s1&format=image/png&crs=EPSG:3857&zmin=0&zmax=18&interpretation=maptilerterrain",
  );
  assert.equal(parsed.type, "xyz");
  assert.equal(parsed.url, "https://example.com/{z}/{x}/{y}.png");
  assert.deepEqual(parsed.layers, ["a", "b"]);
  assert.deepEqual(parsed.styles, ["s1"]);
  assert.equal(parsed.format, "image/png");
  assert.equal(parsed.crs, "EPSG:3857");
  assert.equal(parsed.zmin, 0);
  assert.equal(parsed.zmax, 18);
  assert.equal(parsed.interpretation, "maptilerterrain");
  assert.equal(parsed.params.length, 10);

  // Malformed percent-encoding stays safe and never throws.
  const malformed = parseWmsSource("url=%E0%A4%A&zmax=invalid");
  assert.equal(malformed.url, "%E0%A4%A");
  assert.equal(malformed.zmax, undefined);
});

test("getSupportedRasterRenderers distinguishes color WMS, elevation WMS, and GDAL", () => {
  assert.deepEqual(getSupportedRasterRenderers(wmsColorLayer()), [
    "singlebandcolordata",
  ]);
  assert.deepEqual(getSupportedRasterRenderers(wmsTerrainLayer()), [
    "singlebandpseudocolor",
    "hillshade",
    "singlebandgray",
    "paletted",
    "contour",
  ]);
  // Unknown non-empty interpretation still uses single-band numeric renderers.
  assert.deepEqual(
    getSupportedRasterRenderers(
      wmsTerrainLayer({
        source:
          "type=xyz&url=https://example.com/t.png&interpretation=customdem",
      }),
    ),
    [
      "singlebandpseudocolor",
      "hillshade",
      "singlebandgray",
      "paletted",
      "contour",
    ],
  );
  const gdal = getSupportedRasterRenderers({
    provider: "gdal",
    source: "./dem.tif",
  });
  assert.equal(gdal.length, 7);
  assert.ok(gdal.includes("multibandcolor"));
  assert.ok(gdal.includes("singlebandcolordata"));
});

test("WMS type guards stay sound when renderer mismatches the source", () => {
  const colorOk = wmsColorLayer();
  assert.equal(isWmsColorSource(colorOk), true);
  assert.equal(isWmsElevationSource(colorOk), false);
  assert.equal(isWmsColorRasterLayer(colorOk), true);
  assert.equal(isWmsElevationRasterLayer(colorOk), false);

  const colorBad = wmsColorLayer({
    renderer: { type: "hillshade", band: 1, azimuth: 315 },
  });
  assert.equal(isWmsColorSource(colorBad), true);
  assert.equal(isWmsColorRasterLayer(colorBad), false);

  const terrainOk = wmsTerrainLayer();
  assert.equal(isWmsElevationSource(terrainOk), true);
  assert.equal(isWmsElevationRasterLayer(terrainOk), true);

  const terrainBad = wmsTerrainLayer({
    renderer: { type: "singlebandcolordata", band: 1 },
  });
  assert.equal(isWmsElevationSource(terrainBad), true);
  assert.equal(isWmsElevationRasterLayer(terrainBad), false);

  const unknownRenderer = wmsColorLayer({
    renderer: { type: "unknown", xmlType: "plugin" },
  });
  assert.equal(isWmsColorRasterLayer(unknownRenderer), true);
});

test("getSupportedVectorRenderers filters by geometry and nested wrapper context", () => {
  const point = getSupportedVectorRenderers({ geometry: "Point" });
  assert.ok(point.includes("heatmapRenderer"));
  assert.ok(point.includes("pointCluster"));
  assert.ok(point.includes("pointDisplacement"));
  assert.ok(!point.includes("invertedPolygonRenderer"));
  assert.ok(!point.includes("25dRenderer"));

  const line = getSupportedVectorRenderers({ geometry: "Line" });
  assert.ok(!line.includes("heatmapRenderer"));
  assert.ok(!line.includes("invertedPolygonRenderer"));
  assert.ok(line.includes("mergedFeatureRenderer"));

  const polygon = getSupportedVectorRenderers({ geometry: "Polygon" });
  assert.ok(polygon.includes("invertedPolygonRenderer"));
  assert.ok(polygon.includes("25dRenderer"));
  assert.ok(!polygon.includes("pointCluster"));
  assert.ok(!polygon.includes("heatmapRenderer"));

  assert.deepEqual(getSupportedVectorRenderers({ geometry: "NoGeometry" }), [
    "nullSymbol",
  ]);
  assert.equal(getSupportedVectorRenderers({}).length, 11);

  assert.deepEqual(
    getSupportedVectorRenderers({ geometry: "Point" }, { nested: true }),
    ["singleSymbol", "categorizedSymbol", "graduatedSymbol", "RuleRenderer"],
  );
  assert.deepEqual(
    getSupportedVectorRenderers({ geometry: "NoGeometry" }, { nested: true }),
    [],
  );
});

test("symbol helpers match geometry and built-in QGIS symbol layer classes", () => {
  assert.equal(getSupportedSymbolType("Point"), "marker");
  assert.equal(getSupportedSymbolType("Line"), "line");
  assert.equal(getSupportedSymbolType("Polygon"), "fill");
  assert.equal(getSupportedSymbolType("NoGeometry"), undefined);
  assert.equal(getSupportedSymbolType(undefined), undefined);

  assert.ok(getSupportedSymbolLayerClasses("marker").includes("SimpleMarker"));
  assert.ok(getSupportedSymbolLayerClasses("line").includes("SimpleLine"));
  assert.ok(getSupportedSymbolLayerClasses("fill").includes("SimpleFill"));
  assert.ok(getSupportedSymbolLayerClasses("fill").includes("SimpleLine"));
});

test("validateLayer reports raster, vector, nested, symbol, and unknown interpretation issues", () => {
  assert.deepEqual(validateLayer(wmsColorLayer()), []);
  assert.deepEqual(validateLayer(wmsTerrainLayer()), []);

  const badWms = validateLayer(
    wmsColorLayer({ renderer: { type: "hillshade", band: 1 } }),
  );
  assert.equal(badWms.length, 1);
  assert.equal(badWms[0]?.code, "UNSUPPORTED_RASTER_RENDERER");
  assert.equal(badWms[0]?.severity, "error");
  assert.deepEqual(badWms[0]?.expected, ["singlebandcolordata"]);

  const unknownInterp = validateLayer(
    wmsTerrainLayer({
      source:
        "type=xyz&url=https://example.com/t.png&interpretation=futureterrain",
      renderer: { type: "hillshade", band: 1 },
    }),
  );
  assert.equal(unknownInterp.length, 1);
  assert.equal(unknownInterp[0]?.code, "UNKNOWN_WMS_INTERPRETATION");
  assert.equal(unknownInterp[0]?.severity, "warning");
  assert.equal(unknownInterp[0]?.actual, "futureterrain");

  const badContourSymbol = validateLayer({
    type: "raster",
    id: "contour_layer_0001",
    name: "Contours",
    provider: "gdal",
    source: "./dem.tif",
    renderer: {
      type: "contour",
      band: 1,
      interval: 10,
      symbol: { type: "fill", layers: [] },
    },
  });
  assert.equal(badContourSymbol.length, 1);
  assert.equal(badContourSymbol[0]?.code, "SYMBOL_GEOMETRY_MISMATCH");

  const badPoly = validateLayer(
    vectorLayer({
      geometry: "Polygon",
      renderer: { type: "pointCluster" },
    }),
  );
  assert.equal(badPoly.length, 1);
  assert.equal(badPoly[0]?.code, "UNSUPPORTED_VECTOR_RENDERER");

  const badNested = validateLayer(
    vectorLayer({
      geometry: "Point",
      renderer: {
        type: "pointCluster",
        clusterSymbol: { type: "fill", layers: [] },
        renderer: { type: "heatmapRenderer" },
      },
    }),
  );
  assert.deepEqual(
    badNested.map((d) => d.code),
    ["SYMBOL_GEOMETRY_MISMATCH", "UNSUPPORTED_NESTED_VECTOR_RENDERER"],
  );

  const badSymbol = validateLayer(
    vectorLayer({
      geometry: "Line",
      renderer: {
        type: "singleSymbol",
        symbol: { type: "marker", layers: [] },
      },
    }),
  );
  assert.equal(badSymbol.length, 1);
  assert.equal(badSymbol[0]?.code, "SYMBOL_GEOMETRY_MISMATCH");
  assert.deepEqual(badSymbol[0]?.expected, ["line"]);

  const project = createProject({ title: "Check" });
  project.layers.push(
    wmsColorLayer({ renderer: { type: "hillshade", band: 1 } }),
    vectorLayer({ geometry: "Polygon", renderer: { type: "heatmapRenderer" } }),
  );
  assert.deepEqual(
    validateProject(project).map((d) => d.code),
    ["UNSUPPORTED_RASTER_RENDERER", "UNSUPPORTED_VECTOR_RENDERER"],
  );
});
