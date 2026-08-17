import { describe, it, expect } from 'vitest';
import { sanitizePageContent } from '../index';

describe('web-extractor DOM Sanitizer Pipeline', () => {
  it('strips non-content tags (script, style, iframe, svg)', () => {
    const rawHtml = `
      <html>
        <head>
          <style>.ad { display: block; }</style>
          <script>console.log("track");</script>
        </head>
        <body>
          <script>alert("tracker");</script>
          <div class="job-description">
            <h1>Senior Backend Engineer</h1>
            <svg><path d="..." /></svg>
            <p>We are seeking a senior engineer with Node.js experience.</p>
          </div>
          <iframe src="https://ads.com"></iframe>
        </body>
      </html>
    `;

    const result = sanitizePageContent({
      html: rawHtml,
      url: 'https://example.com/jobs/1',
      title: 'Senior Backend Engineer - Job Posting',
    });

    expect(result.text).toContain('Senior Backend Engineer');
    expect(result.text).toContain('Node.js');
    expect(result.text).not.toContain('tracker');
    expect(result.text).not.toContain('ads.com');
    expect(result.metadata.characterCount).toBeLessThan(result.metadata.originalCharacterCount);
    expect(result.metadata.compressionRatio).toBeLessThan(1.0);
  });

  it('removes boilerplate cookies, tracking classes, and data attributes', () => {
    const rawHtml = `
      <body>
        <div id="cookie-banner" class="cookie-notice">
          Please accept our tracking cookies.
        </div>
        <main data-tracker="123" style="background: red;" class="job-container">
          <p>Proficient in PostgreSQL and Redis.</p>
        </main>
      </body>
    `;

    const result = sanitizePageContent({
      html: rawHtml,
      url: 'https://example.com/job',
      title: 'Backend Role',
    });

    expect(result.text).toContain('PostgreSQL and Redis');
    expect(result.text).not.toContain('cookie');
  });
});
