import * as cheerio from "cheerio";

export class ElementRemover {
    remove($: cheerio.CheerioAPI): void {
        $(
            [
                "script",
                "style",
                "noscript",
                "template",
                "iframe",
                "frame",
                "object",
                "embed",
                "img",
                "picture",
                "source",
                "svg",
                "canvas",
                "video",
                "audio",
                "track",
                "map",
                "area",
                "form",
                "input",
                "button",
                "select",
                "option",
                "textarea",
                "nav",
                "aside",
                "header",
                "footer",
                "hr",
                "br",
            ].join(","),
        ).remove();
    }
}