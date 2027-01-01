import {
  brightnessContrastAttributes,
  colorRampItemAttributes,
  colorRampShaderAttributes,
  contrastEnhancementAttributes,
  hueSaturationAttributes,
  minMaxOriginAttributes,
  noDataRangeAttributes,
  paletteEntryAttributes,
  pixelListEntryAttributes,
  providerResamplingAttributes,
  rampLegendSettingsAttributes,
  rasterAttributeTableAttributes,
  rasterResamplerAttributes,
} from "./attributes.generated.ts";
import { type Entry, type Spec, union } from "./spec.ts";

const attribute = (
  field: string,
  name: string,
  type: "string" | "number" | "boolean" = "number",
): Entry => ({ kind: "attribute", field, attribute: name, type });

/** Source color ramp stored inline, referenced by QGIS through the name `[source]`. */
export const colorRampSpec: Spec = {
  tag: "colorramp",
  entries: [
    attribute("type", "type", "string"),
    { kind: "constant", attribute: "name", value: "[source]" },
    { kind: "properties", field: "properties" },
  ],
};

/** `<colorrampshader>`, shared by raster, mesh, and point cloud renderers. */
export const colorRampShaderSpec: Spec = {
  tag: "colorrampshader",
  entries: [
    {
      kind: "attributes",
      field: "attributes",
      table: colorRampShaderAttributes,
    },
    {
      kind: "object",
      field: "colorRamp",
      at: ["colorramp"],
      spec: colorRampSpec,
    },
    {
      kind: "records",
      field: "items",
      table: colorRampItemAttributes,
      at: [],
      item: "item",
    },
    {
      kind: "attributes",
      field: "legend",
      table: rampLegendSettingsAttributes,
      at: ["rampLegendSettings"],
    },
  ],
};

export const contrast = (field: string): Entry => ({
  kind: "texts",
  field,
  at: [field],
  table: contrastEnhancementAttributes,
});

const rendererType = attribute("type", "type", "string");

const baseRendererEntries: Entry[] = [
  attribute("opacity", "opacity"),
  attribute("alphaBand", "alphaBand"),
  attribute("nodataColor", "nodataColor", "string"),
  {
    kind: "object",
    field: "transparency",
    at: ["rasterTransparency"],
    spec: {
      tag: "rasterTransparency",
      entries: [
        {
          kind: "records",
          field: "singleValuePixelList",
          table: pixelListEntryAttributes,
          at: ["singleValuePixelList"],
          item: "pixelListEntry",
        },
        {
          kind: "records",
          field: "threeValuePixelList",
          table: pixelListEntryAttributes,
          at: ["threeValuePixelList"],
          item: "pixelListEntry",
        },
      ],
    },
  },
  {
    kind: "texts",
    field: "minMaxOrigin",
    at: ["minMaxOrigin"],
    table: minMaxOriginAttributes,
  },
];

const rendererVariant = (...entries: Entry[]): Spec => ({
  tag: "rasterrenderer",
  entries: [rendererType, ...baseRendererEntries, ...entries],
});

const rasterRenderer = union(
  "rasterrenderer",
  {
    singlebandcolordata: rendererVariant(attribute("band", "band")),
    singlebandgray: rendererVariant(
      attribute("grayBand", "grayBand"),
      attribute("gradient", "gradient", "string"),
      contrast("contrastEnhancement"),
      {
        kind: "attributes",
        field: "legend",
        table: rampLegendSettingsAttributes,
        at: ["rampLegendSettings"],
      },
    ),
    singlebandpseudocolor: rendererVariant(
      attribute("band", "band"),
      {
        kind: "attribute",
        field: "classificationMin",
        attribute: "classificationMin",
        type: "number",
        lenient: true,
      },
      {
        kind: "attribute",
        field: "classificationMax",
        attribute: "classificationMax",
        type: "number",
        lenient: true,
      },
      {
        kind: "object",
        field: "shader",
        at: ["rastershader", "colorrampshader"],
        spec: colorRampShaderSpec,
      },
    ),
    multibandcolor: rendererVariant(
      attribute("redBand", "redBand"),
      attribute("greenBand", "greenBand"),
      attribute("blueBand", "blueBand"),
      contrast("redContrastEnhancement"),
      contrast("greenContrastEnhancement"),
      contrast("blueContrastEnhancement"),
    ),
    paletted: rendererVariant(
      attribute("band", "band"),
      {
        kind: "records",
        field: "palette",
        table: paletteEntryAttributes,
        at: ["colorPalette"],
        item: "paletteEntry",
      },
      {
        kind: "object",
        field: "colorRamp",
        at: ["colorramp"],
        spec: colorRampSpec,
      },
    ),
    hillshade: rendererVariant(
      attribute("band", "band"),
      attribute("azimuth", "azimuth"),
      attribute("angle", "angle"),
      attribute("zfactor", "zfactor"),
      attribute("multidirection", "multidirection", "boolean"),
    ),
    contour: rendererVariant(
      attribute("band", "band"),
      attribute("interval", "contour-interval"),
      attribute("indexInterval", "contour-index-interval"),
      attribute("downscale", "downscale"),
      { kind: "symbol", field: "symbol", name: "contour", at: ["symbols"] },
      {
        kind: "symbol",
        field: "indexSymbol",
        name: "index-contour",
        at: ["symbols"],
      },
    ),
  },
  ["pipe"],
  baseRendererEntries,
);

/** Raster layer settings described declaratively. */
export const rasterLayerSpec: Spec = {
  tag: "maplayer",
  entries: [
    {
      kind: "dataDefined",
      field: "pipeDataDefinedProperties",
      tag: "pipe-data-defined-properties",
    },
    {
      kind: "attributes",
      field: "providerResampling",
      table: providerResamplingAttributes,
      at: ["pipe", "provider", "resampling"],
    },
    {
      kind: "custom",
      field: "renderer",
      custom: rasterRenderer,
    },
    {
      kind: "attributes",
      field: "brightnessContrast",
      table: brightnessContrastAttributes,
      at: ["pipe", "brightnesscontrast"],
    },
    {
      kind: "attributes",
      field: "hueSaturation",
      table: hueSaturationAttributes,
      at: ["pipe", "huesaturation"],
    },
    {
      kind: "attributes",
      field: "resampler",
      table: rasterResamplerAttributes,
      at: ["pipe", "rasterresampler"],
    },
    {
      kind: "text",
      field: "resamplingStage",
      at: ["pipe", "resamplingStage"],
      type: "string",
    },
    {
      kind: "attribute",
      field: "labelsEnabled",
      attribute: "labelsEnabled",
      type: "boolean",
    },
    {
      kind: "records",
      field: "attributeTables",
      at: ["FileBasedAttributeTables"],
      item: "AttributeTable",
      table: rasterAttributeTableAttributes,
    },
    {
      kind: "owners",
      field: "noData",
      at: ["noData"],
      spec: {
        tag: "noDataList",
        entries: [
          attribute("band", "bandNo"),
          attribute("useSourceNoData", "useSrcNoData", "boolean"),
          {
            kind: "records",
            field: "ranges",
            table: noDataRangeAttributes,
            at: [],
            item: "noDataRange",
          },
        ],
      },
    },
  ],
};
