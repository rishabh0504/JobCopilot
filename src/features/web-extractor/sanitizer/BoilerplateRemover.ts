import * as cheerio from "cheerio";

export class BoilerplateRemover {
    remove($: cheerio.CheerioAPI): void {
        const selectors = [
            '[id*="cookie" i]',
            '[class*="cookie" i]',
            '[id*="consent" i]',
            '[class*="consent" i]',
            '[id*="advert" i]',
            '[class*="advert" i]',
            '[class*="newsletter" i]',
            '[class*="subscribe" i]',
            '[class*="social-share" i]',
            '[class*="popup" i]',
            '[class*="modal" i]',
            '[class*="chat-widget" i]',
        ];

        $(selectors.join(",")).remove();
    }
}