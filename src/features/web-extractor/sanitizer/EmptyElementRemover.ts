import * as cheerio from "cheerio";

export class EmptyElementRemover {
    remove($: cheerio.CheerioAPI): void {
        let changed = true;

        while (changed) {
            changed = false;

            $("body *").each((_, element) => {
                const hasText =
                    $(element).text().trim().length > 0;

                const hasChildren =
                    $(element).children().length > 0;

                if (!hasText && !hasChildren) {
                    $(element).remove();
                    changed = true;
                }
            });
        }
    }
}