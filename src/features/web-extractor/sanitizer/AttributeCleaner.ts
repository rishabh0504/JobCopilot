import * as cheerio from "cheerio";

export class AttributeCleaner {
    clean($: cheerio.CheerioAPI): void {
        $("*").each((_, element) => {
            if (!("attribs" in element)) return;
            const attributes = element.attribs ?? {};

            for (const name of Object.keys(attributes)) {
                const normalizedName = name.toLowerCase();

                if (this.shouldRemove(normalizedName)) {
                    $(element).removeAttr(name);
                }
            }
        });
    }

    private shouldRemove(name: string): boolean {
        if (name.startsWith("on")) return true;
        if (name.startsWith("data-")) return true;
        if (name.startsWith("ng-")) return true;
        if (name.startsWith("v-")) return true;

        return [
            "id",
            "class",
            "style",
            "src",
            "srcset",
            "width",
            "height",
            "loading",
            "decoding",
            "nonce",
            "integrity",
        ].includes(name);
    }
}