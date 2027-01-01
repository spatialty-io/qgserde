import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { QgsProject, QgsRasterLayer } from "../src/index.ts";
import {
  parseJson,
  parseQgs,
  serializeJson,
  serializeQgs,
} from "../src/index.ts";
import { findChild, findChildren, getText, readXml } from "../src/xml.ts";

const fixture = () =>
  parseQgs(
    readFileSync(
      new URL("./fixtures/qgis3-raster-styles.qgs", import.meta.url),
      "utf8",
    ),
  );

function raster(project: QgsProject, name: string): QgsRasterLayer {
  const layer = project.layers.find((item) => item.name === name);
  if (layer?.type !== "raster") throw new Error(`Expected raster ${name}`);
  return layer;
}

test("reads raster pipes written by QGIS", () => {
  const project = fixture();
  const gray = raster(project, "gray");
  assert.equal(gray.renderer?.type, "singlebandgray");
  if (gray.renderer?.type !== "singlebandgray")
    throw new Error("Expected singlebandgray");
  assert.equal(gray.renderer.grayBand, 1);
  assert.deepEqual(gray.renderer.contrastEnhancement, {
    minValue: 1,
    maxValue: 4,
    algorithm: "StretchToMinimumMaximum",
  });
  assert.equal(gray.renderer.minMaxOrigin?.limits, "None");
  assert.equal(gray.brightnessContrast?.brightness, 10);
  assert.equal(gray.hueSaturation?.grayscaleMode, 2);
  assert.equal(gray.resamplingStage, "resamplingFilter");
  assert.equal(gray.providerResampling?.zoomedInResamplingMethod, "bilinear");
  const plain = (value: unknown) =>
    JSON.parse(
      JSON.stringify(value, (key, item) =>
        key === "extensions" ? undefined : item,
      ),
    );
  assert.deepEqual(plain(gray.noData), [
    { band: 1, useSourceNoData: true, ranges: [{ min: 1, max: 1 }] },
  ]);

  const pseudoRenderer = raster(project, "pseudo").renderer;
  if (pseudoRenderer?.type !== "singlebandpseudocolor")
    throw new Error("Expected singlebandpseudocolor");
  const shader = pseudoRenderer.shader;
  assert.equal(shader?.attributes?.colorRampType, "INTERPOLATED");
  assert.equal(shader?.colorRamp?.properties.color2, "255,0,0,255");
  assert.deepEqual(
    shader?.items?.map((item) => item.label),
    ["low", "high"],
  );
  assert.equal(shader?.legend?.useContinuousLegend, true);
  const palettedRenderer = raster(project, "paletted").renderer;
  if (palettedRenderer?.type !== "paletted")
    throw new Error("Expected paletted");
  assert.equal(palettedRenderer.palette?.length, 2);
  const rgb = raster(project, "rgb").renderer;
  if (rgb?.type !== "multibandcolor")
    throw new Error("Expected multibandcolor");
  assert.deepEqual(
    [rgb.redBand, rgb.greenBand, rgb.blueBand, rgb.opacity],
    [1, 2, 3, 0.7],
  );
  assert.equal(
    rgb.transparency?.threeValuePixelList?.[0]?.percentTransparent,
    100,
  );
  assert.equal(rgb.blueContrastEnhancement?.maxValue, 4);
  const hillshade = raster(project, "hillshade").renderer;
  if (hillshade?.type !== "hillshade") throw new Error("Expected hillshade");
  assert.equal(hillshade.azimuth, 315);
});

test("edits raster pipes and keeps unmodeled children in place", () => {
  const project = fixture();
  const pseudo = raster(project, "pseudo");
  if (pseudo.renderer?.type !== "singlebandpseudocolor")
    throw new Error("Expected singlebandpseudocolor");
  const shader = pseudo.renderer.shader!;
  shader.items!.splice(1, 0, {
    value: 2,
    color: "#00ff00",
    alpha: 255,
    label: "mid",
  });
  shader.attributes!.colorRampType = "DISCRETE";
  const gray = raster(project, "gray");
  if (gray.renderer?.type !== "singlebandgray")
    throw new Error("Expected singlebandgray");
  delete gray.renderer.contrastEnhancement;
  gray.renderer.minMaxOrigin!.limits = "MinMax";
  gray.hueSaturation = { saturation: 10 };
  delete gray.noData;
  const rgb = raster(project, "rgb");
  delete rgb.renderer!.transparency;

  for (const output of [
    serializeQgs(project, { version: "3.34" }),
    serializeQgs(parseJson(serializeJson(project)), { version: "4.2" }),
  ]) {
    const reparsed = parseQgs(output);
    const pseudo2 = raster(reparsed, "pseudo").renderer;
    if (pseudo2?.type !== "singlebandpseudocolor")
      throw new Error("Expected singlebandpseudocolor");
    assert.deepEqual(
      pseudo2.shader?.items?.map((i) => i.label),
      ["low", "mid", "high"],
    );
    const layer = findChildren(
      findChild(readXml(output).root, "projectlayers")!,
      "maplayer",
    ).find((item) => getText(findChild(item, "layername")!) === "gray")!;
    assert.equal(findChild(layer, "noData"), undefined);
    const renderer = findChild(findChild(layer, "pipe")!, "rasterrenderer")!;
    assert.equal(renderer.attributes.type, "singlebandgray");
    assert.equal(findChild(renderer, "contrastEnhancement"), undefined);
    // The legend's nested numeric format stays with its element.
    assert.ok(
      findChild(findChild(renderer, "rampLegendSettings")!, "numericFormat"),
    );
    assert.deepEqual(
      findChild(findChild(layer, "pipe")!, "huesaturation")!.attributes,
      { saturation: "10" },
    );
    const gray2 = raster(reparsed, "gray");
    assert.equal(gray2.renderer?.minMaxOrigin?.limits, "MinMax");
    assert.equal(gray2.noData, undefined);
    assert.equal(raster(reparsed, "rgb").renderer?.transparency, undefined);
    assert.equal(pseudo2.shader?.attributes?.colorRampType, "DISCRETE");
  }
});

test("writes file-based raster attribute tables", () => {
  const project = fixture();
  const gray = raster(project, "gray");
  gray.attributeTables = [{ band: 1, path: "./gray.vat.dbf" }];
  const output = serializeQgs(parseJson(serializeJson(project)), {
    version: "3.44",
  });
  const layer = findChildren(
    findChild(readXml(output).root, "projectlayers")!,
    "maplayer",
  ).find((item) => getText(findChild(item, "layername")!) === "gray")!;
  const table = findChild(
    findChild(layer, "FileBasedAttributeTables")!,
    "AttributeTable",
  )!;
  assert.deepEqual(table.attributes, { band: "1", path: "./gray.vat.dbf" });
  assert.deepEqual(raster(parseQgs(output), "gray").attributeTables, [
    { band: 1, path: "./gray.vat.dbf" },
  ]);
});

test("round-trips contour symbols, unknown raster renderers, and nan bounds", () => {
  const input =
    '<qgis version="4.2.0"><projectlayers>' +
    '<maplayer type="raster"><id>contour_layer_0001</id><layername>contour</layername><provider>gdal</provider><datasource>./dem.tif</datasource><pipe>' +
    '<rasterrenderer type="contour" opacity="0.8" alphaBand="-1" band="1" contour-interval="10" contour-index-interval="50" downscale="4">' +
    "<symbols>" +
    '<symbol type="line" name="contour" alpha="1"><layer class="SimpleLine" enabled="1"><Option type="Map"><Option name="line_color" type="QString" value="80,80,80,255"/></Option></layer></symbol>' +
    '<symbol type="line" name="index-contour" alpha="1"><layer class="SimpleLine" enabled="1"><Option type="Map"><Option name="line_width" type="QString" value="0.6"/></Option></layer></symbol>' +
    "</symbols></rasterrenderer></pipe></maplayer>" +
    '<maplayer type="raster"><id>pseudo_nan_layer_01</id><layername>nan</layername><provider>gdal</provider><datasource>./dem.tif</datasource><pipe>' +
    '<rasterrenderer type="singlebandpseudocolor" band="1" classificationMin="nan" classificationMax="nan" opacity="1"/>' +
    "</pipe></maplayer>" +
    '<maplayer type="raster"><id>unknown_raster_0001</id><layername>custom</layername><provider>gdal</provider><datasource>./dem.tif</datasource><pipe>' +
    '<rasterrenderer type="singlecolor" opacity="0.5" color="255,0,0,255"><extra flag="1"/></rasterrenderer>' +
    "</pipe></maplayer>" +
    "</projectlayers></qgis>";

  const project = parseQgs(input);
  const contour = raster(project, "contour").renderer;
  assert.equal(contour?.type, "contour");
  if (contour?.type !== "contour") throw new Error("Expected contour");
  assert.equal(contour.interval, 10);
  assert.equal(contour.indexInterval, 50);
  assert.equal(contour.downscale, 4);
  assert.equal(contour.symbol?.type, "line");
  assert.equal(contour.indexSymbol?.layers[0]?.properties.line_width, "0.6");

  const nanRenderer = raster(project, "nan").renderer;
  assert.equal(nanRenderer?.type, "singlebandpseudocolor");
  if (nanRenderer?.type !== "singlebandpseudocolor")
    throw new Error("Expected singlebandpseudocolor");
  assert.equal(nanRenderer.classificationMin, undefined);

  const custom = raster(project, "custom").renderer;
  assert.equal(custom?.type, "unknown");
  if (custom?.type !== "unknown") throw new Error("Expected unknown");
  assert.equal(custom.xmlType, "singlecolor");
  assert.equal(custom.opacity, 0.5);

  for (const output of [
    serializeQgs(project, { version: "4.2" }),
    serializeQgs(parseJson(serializeJson(project)), { version: "4.2" }),
  ]) {
    assert.match(output, /classificationMin="nan"/u);
    assert.match(output, /classificationMax="nan"/u);
    assert.match(output, /type="singlecolor"/u);
    assert.match(output, /color="255,0,0,255"/u);
    assert.match(output, /<extra flag="1"\/>/u);
    const reparsed = parseQgs(output);
    const c2 = raster(reparsed, "contour").renderer;
    assert.equal(c2?.type, "contour");
    if (c2?.type === "contour") {
      assert.equal(c2.interval, 10);
      assert.equal(c2.indexSymbol?.layers[0]?.properties.line_width, "0.6");
    }
  }
});
