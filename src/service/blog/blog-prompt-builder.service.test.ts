import { describe, expect, it } from 'vitest';
import { blogPromptBuilder } from './blog-prompt-builder.service';

describe('blogPromptBuilder', () => {
  it('includes topic and catalog in user prompt', () => {
    const prompt = blogPromptBuilder.buildUserPrompt(
      {
        topic: 'áo polo nam mùa hè',
        tone: 'minimal luxury',
        audience: 'nam 18-25',
        contentType: 'styling_guide',
      },
      [{ id: '1', slug: 'polo-x', name: 'Polo', category: 'Áo', brand: 'ICON', styles: [], seasons: ['summer'] }],
    );
    expect(prompt).toContain('áo polo nam mùa hè');
    expect(prompt).toContain('polo-x');
    expect(prompt).toContain('contentMarkdown');
  });
});
