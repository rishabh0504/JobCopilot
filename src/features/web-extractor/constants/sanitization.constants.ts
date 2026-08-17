export const REMOVE_ELEMENTS = [
    // Execution
    "script",
    "style",
    "noscript",
    "template",

    // Embedded content
    "iframe",
    "frame",
    "frameset",
    "object",
    "embed",
    "portal",

    // Images / graphics
    "img",
    "picture",
    "source",
    "svg",
    "canvas",
    "map",
    "area",

    // Audio / video
    "audio",
    "video",
    "track",

    // Forms / controls
    "form",
    "input",
    "button",
    "select",
    "option",
    "optgroup",
    "textarea",
    "datalist",
    "output",

    // Page metadata
    "meta",
    "link",
    "base",

    // Layout / navigation
    "header",
    "footer",
    "nav",
    "aside",

    // Explicitly useless
    "hr",
    "br",

    // UI overlays
    "dialog",
] as const;

export const REMOVE_ATTRIBUTES = [
    "id",
    "class",
    "style",

    // Resource URLs
    "src",
    "srcset",
    "poster",

    // Layout
    "width",
    "height",

    // Browser behaviour
    "tabindex",
    "loading",
    "decoding",

    // Security/runtime implementation
    "nonce",
    "integrity",
    "crossorigin",
] as const;

export const PRESERVE_ATTRIBUTES = [
    "href",
    "title",
    "alt",
    "role",
    "datetime",
    "name",
    "value",
    "type",
] as const;