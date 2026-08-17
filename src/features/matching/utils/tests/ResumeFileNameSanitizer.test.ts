import { describe, it, expect } from 'vitest';
import { ResumeFileNameSanitizer } from '../ResumeFileNameSanitizer';

describe('ResumeFileNameSanitizer', () => {
  it('formats clean concise filenames without punctuation or location noise', () => {
    const filename = ResumeFileNameSanitizer.sanitizeFileName(
      'Rishabh Tiwari',
      'Senior Staff Forward Deployed AI Backend Systems Engineer - Cloud Platform (Hybrid / Dubai)',
      'Acme Corp'
    );

    expect(filename).toBe('Rishabh_Tiwari_Senior_Staff_Forward_Deployed_Resume.pdf');
    expect(filename).not.toContain('(');
    expect(filename).not.toContain('Hybrid');
    expect(filename.endsWith('.pdf')).toBe(true);
  });

  it('handles missing job title and company gracefully', () => {
    const filename = ResumeFileNameSanitizer.sanitizeFileName('Jane Doe');
    expect(filename).toBe('Jane_Doe_Tailored_Role_Resume.pdf');
  });
});
