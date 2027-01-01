import type {
  QgsGeometryType,
  QgsMapLayer,
  QgsProject,
  QgsRasterLayer,
  QgsRasterRenderer,
  QgsRasterRendererType,
  QgsRendererRule,
  QgsSingleBandColorDataRenderer,
  QgsSingleBandNumericRasterRenderer,
  QgsSymbol,
  QgsSymbolType,
  QgsUnknownRasterRenderer,
  QgsVectorLayer,
  QgsVectorRenderer,
  QgsVectorRendererType,
} from "./types.ts";

/** Known QGIS WMS / XYZ elevation tile interpretation values. */
export type QgsWmsInterpretation =
  | ""
  | "maptilerterrain"
  | "terrariumterrain"
  | (string & {});

/** Parsed parameters of a QGIS `wms` provider data source URI. */
export interface QgsWmsSource {
  /** Sub-provider type, such as `xyz`, `mbtiles`, or `wmst`. */
  type?: string;
  /** Endpoint or tile URL template. */
  url?: string;
  /** Requested WMS layer names, in order. */
  layers: string[];
  /** Requested WMS style names, in order. */
  styles: string[];
  /** Requested image format, such as `image/png`. */
  format?: string;
  /** Requested CRS identifier, such as `EPSG:3857`. */
  crs?: string;
  /** Minimum zoom level for XYZ or tile sources. */
  zmin?: number;
  /** Maximum zoom level for XYZ or tile sources. */
  zmax?: number;
  /** Elevation tile encoding, such as `maptilerterrain` or `terrariumterrain`. */
  interpretation?: QgsWmsInterpretation;
  /** All decoded key-value pairs in source order. */
  params: ReadonlyArray<readonly [string, string]>;
}

/** A WMS raster layer delivering color tiles, narrowed to compatible renderers. */
export type QgsWmsColorRasterLayer = QgsRasterLayer & {
  /** WMS provider identifier. */
  provider: "wms";
  /** Renderer compatible with color WMS/XYZ tiles. */
  renderer?: QgsSingleBandColorDataRenderer | QgsUnknownRasterRenderer;
};

/** A WMS raster layer delivering elevation-encoded tiles, narrowed to compatible renderers. */
export type QgsWmsElevationRasterLayer = QgsRasterLayer & {
  /** WMS provider identifier. */
  provider: "wms";
  /** Single-band numeric renderer compatible with elevation-encoded tiles. */
  renderer?: QgsSingleBandNumericRasterRenderer | QgsUnknownRasterRenderer;
};

/** Options controlling vector renderer compatibility checks. */
export interface SupportedVectorRendererOptions {
  /**
   * When `true`, returns only renderers allowed as the inner `renderer` of a
   * wrapper renderer (`pointCluster`, `pointDisplacement`,
   * `invertedPolygonRenderer`, or `mergedFeatureRenderer`).
   */
  nested?: boolean;
}

/** Severity of a model validation diagnostic. */
export type QgsDiagnosticSeverity = "error" | "warning";

/** Machine-readable category of a model validation diagnostic. */
export type QgsDiagnosticCode =
  | "UNSUPPORTED_RASTER_RENDERER"
  | "UNSUPPORTED_VECTOR_RENDERER"
  | "UNSUPPORTED_NESTED_VECTOR_RENDERER"
  | "SYMBOL_GEOMETRY_MISMATCH"
  | "UNKNOWN_WMS_INTERPRETATION";

/** Semantic constraint violation or warning detected on a layer or project. */
export interface QgsDiagnostic {
  /** Machine-readable diagnostic category. */
  code: QgsDiagnosticCode;
  /** Severity level. */
  severity: QgsDiagnosticSeverity;
  /** ID of the layer that produced this diagnostic. */
  layerId: string;
  /** Human-readable explanation of the issue. */
  message: string;
  /** Actual value found in the model, when applicable. */
  actual?: string;
  /** Valid values expected by QGIS, when applicable. */
  expected?: readonly string[];
}

const ALL_RASTER_RENDERERS: readonly QgsRasterRendererType[] = [
  "singlebandpseudocolor",
  "hillshade",
  "singlebandgray",
  "multibandcolor",
  "paletted",
  "contour",
  "singlebandcolordata",
];

const WMS_COLOR_RASTER_RENDERERS: readonly QgsRasterRendererType[] = [
  "singlebandcolordata",
];

const WMS_ELEVATION_RASTER_RENDERERS: readonly QgsRasterRendererType[] = [
  "singlebandpseudocolor",
  "hillshade",
  "singlebandgray",
  "paletted",
  "contour",
];

const KNOWN_WMS_INTERPRETATIONS: readonly string[] = [
  "maptilerterrain",
  "terrariumterrain",
];

const ALL_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "singleSymbol",
  "categorizedSymbol",
  "graduatedSymbol",
  "RuleRenderer",
  "nullSymbol",
  "heatmapRenderer",
  "pointDisplacement",
  "pointCluster",
  "invertedPolygonRenderer",
  "mergedFeatureRenderer",
  "25dRenderer",
];

const POINT_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "singleSymbol",
  "categorizedSymbol",
  "graduatedSymbol",
  "RuleRenderer",
  "nullSymbol",
  "heatmapRenderer",
  "pointDisplacement",
  "pointCluster",
  "mergedFeatureRenderer",
];

const LINE_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "singleSymbol",
  "categorizedSymbol",
  "graduatedSymbol",
  "RuleRenderer",
  "nullSymbol",
  "mergedFeatureRenderer",
];

const POLYGON_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "singleSymbol",
  "categorizedSymbol",
  "graduatedSymbol",
  "RuleRenderer",
  "nullSymbol",
  "invertedPolygonRenderer",
  "mergedFeatureRenderer",
  "25dRenderer",
];

const NO_GEOMETRY_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "nullSymbol",
];

const NESTED_VECTOR_RENDERERS: readonly QgsVectorRendererType[] = [
  "singleSymbol",
  "categorizedSymbol",
  "graduatedSymbol",
  "RuleRenderer",
];

const MARKER_SYMBOL_LAYER_CLASSES: readonly string[] = [
  "SimpleMarker",
  "SvgMarker",
  "FontMarker",
  "EllipseMarker",
  "FilledMarker",
  "RasterMarker",
  "AnimatedMarker",
  "VectorField",
  "MaskMarker",
  "GeometryGenerator",
];

const LINE_SYMBOL_LAYER_CLASSES: readonly string[] = [
  "SimpleLine",
  "MarkerLine",
  "ArrowLine",
  "HashLine",
  "InterpolatedLine",
  "RasterLine",
  "Lineburst",
  "GeometryGenerator",
];

const FILL_SYMBOL_LAYER_CLASSES: readonly string[] = [
  "SimpleFill",
  "GradientFill",
  "ShapeburstFill",
  "LinePatternFill",
  "PointPatternFill",
  "SVGFill",
  "RasterFill",
  "CentroidFill",
  "RandomMarkerFill",
  "SimpleLine",
  "MarkerLine",
  "ArrowLine",
  "HashLine",
  "InterpolatedLine",
  "RasterLine",
  "Lineburst",
  "GeometryGenerator",
];

function decodeParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function parseIntParam(raw: string): number | undefined {
  if (!/^-?\d+$/u.test(raw)) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
}

/**
 * Parse a QGIS `wms` provider data source URI into its typed parameters.
 *
 * The raw `source` string on the layer remains authoritative; this function
 * provides a read-only view for inspecting settings such as `type`, `url`,
 * `zmin`, `zmax`, and `interpretation`.
 */
export function parseWmsSource(source: string): QgsWmsSource {
  const params: Array<readonly [string, string]> = [];
  const layers: string[] = [];
  const styles: string[] = [];
  const result: QgsWmsSource = { layers, styles, params };
  if (!source) return result;
  for (const part of source.split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    const key = decodeParam(eq === -1 ? part : part.slice(0, eq));
    const value = eq === -1 ? "" : decodeParam(part.slice(eq + 1));
    params.push([key, value]);
    switch (key) {
      case "type":
        if (result.type === undefined) result.type = value;
        break;
      case "url":
        if (result.url === undefined) result.url = value;
        break;
      case "layers":
        layers.push(value);
        break;
      case "styles":
        styles.push(value);
        break;
      case "format":
        if (result.format === undefined) result.format = value;
        break;
      case "crs":
        if (result.crs === undefined) result.crs = value;
        break;
      case "zmin": {
        if (result.zmin === undefined) {
          const parsed = parseIntParam(value);
          if (parsed !== undefined) result.zmin = parsed;
        }
        break;
      }
      case "zmax": {
        if (result.zmax === undefined) {
          const parsed = parseIntParam(value);
          if (parsed !== undefined) result.zmax = parsed;
        }
        break;
      }
      case "interpretation":
        if (result.interpretation === undefined) result.interpretation = value;
        break;
    }
  }
  return result;
}

function isWmsProvider(provider: string): boolean {
  return provider.toLowerCase() === "wms";
}

function isSingleBandNumericRenderer(
  renderer: QgsRasterRenderer,
): renderer is QgsSingleBandNumericRasterRenderer {
  return (
    renderer.type === "singlebandpseudocolor" ||
    renderer.type === "hillshade" ||
    renderer.type === "singlebandgray" ||
    renderer.type === "paletted" ||
    renderer.type === "contour"
  );
}

/** Whether a raster layer uses the `wms` provider for color tiles (no elevation `interpretation`). */
export function isWmsColorSource(
  layer: Pick<QgsRasterLayer, "provider" | "source">,
): boolean {
  if (!isWmsProvider(layer.provider)) return false;
  const interpretation = parseWmsSource(layer.source).interpretation ?? "";
  return interpretation === "";
}

/** Whether a raster layer uses the `wms` provider with an elevation tile `interpretation`. */
export function isWmsElevationSource(
  layer: Pick<QgsRasterLayer, "provider" | "source">,
): boolean {
  if (!isWmsProvider(layer.provider)) return false;
  const interpretation = parseWmsSource(layer.source).interpretation ?? "";
  return interpretation !== "";
}

/**
 * Type guard for a color WMS/XYZ raster layer whose renderer is compatible with
 * color tile data (`singlebandcolordata`, `unknown`, or absent).
 */
export function isWmsColorRasterLayer(
  layer: QgsMapLayer,
): layer is QgsWmsColorRasterLayer {
  if (layer.type !== "raster" || !isWmsColorSource(layer)) return false;
  return (
    layer.renderer === undefined ||
    layer.renderer.type === "singlebandcolordata" ||
    layer.renderer.type === "unknown"
  );
}

/**
 * Type guard for an elevation-interpreted WMS/XYZ raster layer whose renderer
 * is compatible with single-band numeric elevation data.
 */
export function isWmsElevationRasterLayer(
  layer: QgsMapLayer,
): layer is QgsWmsElevationRasterLayer {
  if (layer.type !== "raster" || !isWmsElevationSource(layer)) return false;
  return (
    layer.renderer === undefined ||
    layer.renderer.type === "unknown" ||
    isSingleBandNumericRenderer(layer.renderer)
  );
}

/**
 * Return the QGIS raster renderer types supported for a raster layer based on
 * its provider and data source URI.
 *
 * Color WMS/XYZ layers support only `singlebandcolordata`. Elevation-interpreted
 * WMS/XYZ layers support single-band numeric renderers. Other providers (such as
 * `gdal`) return all modeled raster renderer types because band count depends on
 * the external data source.
 */
export function getSupportedRasterRenderers(
  layer: Pick<QgsRasterLayer, "provider" | "source">,
): readonly QgsRasterRendererType[] {
  if (isWmsProvider(layer.provider)) {
    const interpretation = parseWmsSource(layer.source).interpretation ?? "";
    return interpretation === ""
      ? WMS_COLOR_RASTER_RENDERERS
      : WMS_ELEVATION_RASTER_RENDERERS;
  }
  return ALL_RASTER_RENDERERS;
}

function normalizeGeometry(
  geometry?: QgsGeometryType,
): "Point" | "Line" | "Polygon" | "NoGeometry" | undefined {
  if (!geometry) return undefined;
  const lower = geometry.toLowerCase();
  if (lower === "point") return "Point";
  if (lower === "line") return "Line";
  if (lower === "polygon") return "Polygon";
  if (lower === "nogeometry") return "NoGeometry";
  return undefined;
}

/**
 * Return the QGIS vector renderer types supported for a vector layer's geometry.
 *
 * Pass `{ nested: true }` when checking renderers embedded inside a wrapper
 * renderer (`pointCluster`, `pointDisplacement`, `invertedPolygonRenderer`, or
 * `mergedFeatureRenderer`).
 */
export function getSupportedVectorRenderers(
  layer: Pick<QgsVectorLayer, "geometry">,
  options?: SupportedVectorRendererOptions,
): readonly QgsVectorRendererType[] {
  const geom = normalizeGeometry(layer.geometry);
  if (options?.nested) {
    return geom === "NoGeometry" ? [] : NESTED_VECTOR_RENDERERS;
  }
  switch (geom) {
    case "Point":
      return POINT_VECTOR_RENDERERS;
    case "Line":
      return LINE_VECTOR_RENDERERS;
    case "Polygon":
      return POLYGON_VECTOR_RENDERERS;
    case "NoGeometry":
      return NO_GEOMETRY_VECTOR_RENDERERS;
    default:
      return ALL_VECTOR_RENDERERS;
  }
}

/**
 * Return the QGIS symbol type matching a vector layer geometry, or `undefined`
 * when the geometry is missing, unknown, or `NoGeometry`.
 */
export function getSupportedSymbolType(
  geometry?: QgsGeometryType,
): QgsSymbolType | undefined {
  switch (normalizeGeometry(geometry)) {
    case "Point":
      return "marker";
    case "Line":
      return "line";
    case "Polygon":
      return "fill";
    default:
      return undefined;
  }
}

/** Return the built-in QGIS symbol layer classes compatible with a symbol type. */
export function getSupportedSymbolLayerClasses(
  symbolType: QgsSymbolType,
): readonly string[] {
  switch (symbolType) {
    case "marker":
      return MARKER_SYMBOL_LAYER_CLASSES;
    case "line":
      return LINE_SYMBOL_LAYER_CLASSES;
    case "fill":
      return FILL_SYMBOL_LAYER_CLASSES;
  }
}

function checkSymbolType(
  diagnostics: QgsDiagnostic[],
  layerId: string,
  symbol: QgsSymbol | undefined,
  expected: QgsSymbolType,
  context: string,
): void {
  if (!symbol || symbol.type === expected) return;
  diagnostics.push({
    code: "SYMBOL_GEOMETRY_MISMATCH",
    severity: "error",
    layerId,
    message: `${context} expects a "${expected}" symbol, got "${symbol.type}"`,
    actual: symbol.type,
    expected: [expected],
  });
}

function validateRuleSymbols(
  diagnostics: QgsDiagnostic[],
  layerId: string,
  rule: QgsRendererRule,
  expected: QgsSymbolType,
): void {
  checkSymbolType(diagnostics, layerId, rule.symbol, expected, "Rule symbol");
  for (const child of rule.children)
    validateRuleSymbols(diagnostics, layerId, child, expected);
}

function validateVectorRenderer(
  diagnostics: QgsDiagnostic[],
  layer: QgsVectorLayer,
  renderer: QgsVectorRenderer,
  nested: boolean,
  depth = 0,
): void {
  if (depth > 64) return;
  if (renderer.type !== "unknown") {
    const supported = getSupportedVectorRenderers(layer, { nested });
    if (!supported.includes(renderer.type)) {
      diagnostics.push({
        code: nested
          ? "UNSUPPORTED_NESTED_VECTOR_RENDERER"
          : "UNSUPPORTED_VECTOR_RENDERER",
        severity: "error",
        layerId: layer.id,
        message: nested
          ? `Nested renderer "${renderer.type}" is not supported inside a wrapper renderer for geometry "${layer.geometry ?? "unknown"}"`
          : `Renderer "${renderer.type}" is not supported for vector geometry "${layer.geometry ?? "unknown"}"`,
        actual: renderer.type,
        expected: supported,
      });
    }
  }
  const expectedSymbol = getSupportedSymbolType(layer.geometry);
  switch (renderer.type) {
    case "singleSymbol":
      if (expectedSymbol)
        checkSymbolType(
          diagnostics,
          layer.id,
          renderer.symbol,
          expectedSymbol,
          "Single-symbol renderer",
        );
      break;
    case "categorizedSymbol":
      if (expectedSymbol) {
        checkSymbolType(
          diagnostics,
          layer.id,
          renderer.sourceSymbol,
          expectedSymbol,
          "Categorized renderer source symbol",
        );
        for (const cat of renderer.categories)
          checkSymbolType(
            diagnostics,
            layer.id,
            cat.symbol,
            expectedSymbol,
            `Category "${cat.label}" symbol`,
          );
      }
      break;
    case "graduatedSymbol":
      if (expectedSymbol) {
        checkSymbolType(
          diagnostics,
          layer.id,
          renderer.sourceSymbol,
          expectedSymbol,
          "Graduated renderer source symbol",
        );
        for (const range of renderer.ranges)
          checkSymbolType(
            diagnostics,
            layer.id,
            range.symbol,
            expectedSymbol,
            `Range "${range.label}" symbol`,
          );
      }
      break;
    case "RuleRenderer":
      if (expectedSymbol)
        validateRuleSymbols(
          diagnostics,
          layer.id,
          renderer.rootRule,
          expectedSymbol,
        );
      break;
    case "pointDisplacement":
      checkSymbolType(
        diagnostics,
        layer.id,
        renderer.centerSymbol,
        "marker",
        "Point displacement center symbol",
      );
      if (renderer.renderer)
        validateVectorRenderer(
          diagnostics,
          layer,
          renderer.renderer,
          true,
          depth + 1,
        );
      break;
    case "pointCluster":
      checkSymbolType(
        diagnostics,
        layer.id,
        renderer.clusterSymbol,
        "marker",
        "Point cluster symbol",
      );
      if (renderer.renderer)
        validateVectorRenderer(
          diagnostics,
          layer,
          renderer.renderer,
          true,
          depth + 1,
        );
      break;
    case "invertedPolygonRenderer":
    case "mergedFeatureRenderer":
      if (renderer.renderer)
        validateVectorRenderer(
          diagnostics,
          layer,
          renderer.renderer,
          true,
          depth + 1,
        );
      break;
    case "25dRenderer":
      if (expectedSymbol)
        checkSymbolType(
          diagnostics,
          layer.id,
          renderer.symbol,
          expectedSymbol,
          "2.5D renderer symbol",
        );
      break;
    case "heatmapRenderer":
    case "nullSymbol":
    case "unknown":
      break;
  }
}

function validateRasterLayer(
  diagnostics: QgsDiagnostic[],
  layer: QgsRasterLayer,
): void {
  if (isWmsProvider(layer.provider)) {
    const interpretation = parseWmsSource(layer.source).interpretation ?? "";
    if (
      interpretation !== "" &&
      !KNOWN_WMS_INTERPRETATIONS.includes(interpretation)
    ) {
      diagnostics.push({
        code: "UNKNOWN_WMS_INTERPRETATION",
        severity: "warning",
        layerId: layer.id,
        message: `Unrecognized WMS elevation interpretation "${interpretation}"`,
        actual: interpretation,
        expected: KNOWN_WMS_INTERPRETATIONS,
      });
    }
  }
  const renderer = layer.renderer;
  if (!renderer) return;
  if (renderer.type !== "unknown") {
    const supported = getSupportedRasterRenderers(layer);
    if (!supported.includes(renderer.type)) {
      diagnostics.push({
        code: "UNSUPPORTED_RASTER_RENDERER",
        severity: "error",
        layerId: layer.id,
        message: `Raster renderer "${renderer.type}" is not supported for provider "${layer.provider}"`,
        actual: renderer.type,
        expected: supported,
      });
    }
  }
  if (renderer.type === "contour") {
    checkSymbolType(
      diagnostics,
      layer.id,
      renderer.symbol,
      "line",
      "Contour symbol",
    );
    checkSymbolType(
      diagnostics,
      layer.id,
      renderer.indexSymbol,
      "line",
      "Index contour symbol",
    );
  }
}

/**
 * Validate semantic QGIS constraints on a single layer, such as provider and
 * geometry compatibility with its renderer and symbols.
 */
export function validateLayer(layer: QgsMapLayer): QgsDiagnostic[] {
  const diagnostics: QgsDiagnostic[] = [];
  if (layer.type === "raster") {
    validateRasterLayer(diagnostics, layer);
  } else if (layer.type === "vector" && layer.renderer) {
    validateVectorRenderer(diagnostics, layer, layer.renderer, false);
  }
  return diagnostics;
}

/** Validate semantic QGIS constraints across all layers in a project. */
export function validateProject(project: QgsProject): QgsDiagnostic[] {
  const diagnostics: QgsDiagnostic[] = [];
  for (const layer of project.layers) {
    diagnostics.push(...validateLayer(layer));
  }
  return diagnostics;
}
