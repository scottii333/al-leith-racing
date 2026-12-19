import { fieldBoxClass, fieldBoxStyle, fieldLabelLook } from '@/components/ui/field-box';
import { palette } from '@/constants/theme';

const theme = palette.light;

describe('fieldBoxClass', () => {
  it('is a soft filled box with a thin edge and rounded corners at rest', () => {
    const classes = fieldBoxClass({}).split(' ');
    expect(classes).toEqual(
      expect.arrayContaining(['min-h-control', 'rounded-lg', 'border', 'bg-field']),
    );
    expect(classes).toContain('border-field-edge');
    expect(classes).not.toContain('rounded-full');
  });

  it('turns the edge to the main colour while typing', () => {
    expect(fieldBoxClass({ focused: true })).toContain('border-primary');
  });

  it('keeps the edge red when wrong, even while typing', () => {
    const classes = fieldBoxClass({ error: true, focused: true });
    expect(classes).toContain('border-error');
    expect(classes).not.toContain('border-primary');
  });

  it('takes a rounder corner for the update text and the comment line', () => {
    expect(fieldBoxClass({ radius: 'card' })).toContain('rounded-card');
    expect(fieldBoxClass({ radius: 'card' })).not.toContain('rounded-lg');
    expect(fieldBoxClass({ radius: 'full' })).toContain('rounded-full');
  });

  it('is 46 high with 14 inside for the search bar, and 48 with 16 for the rest', () => {
    const slim = fieldBoxClass({ slim: true }).split(' ');
    expect(slim).toEqual(expect.arrayContaining(['min-h-search', 'px-inset']));
    expect(slim).not.toContain('min-h-control');
    expect(fieldBoxClass({}).split(' ')).toEqual(
      expect.arrayContaining(['min-h-control', 'px-md']),
    );
  });

  it('fades a box that cannot be changed', () => {
    expect(fieldBoxClass({ disabled: true })).toContain('opacity-40');
    expect(fieldBoxClass({})).toContain('opacity-100');
  });
});

describe('fieldBoxStyle', () => {
  it('has no outer line and no shadow at rest', () => {
    expect(fieldBoxStyle({}, theme).boxShadow).toBeUndefined();
  });

  it('adds a 1-point line in the main colour while typing', () => {
    expect(fieldBoxStyle({ focused: true }, theme).boxShadow).toBe(`0 0 0 1px ${theme.primary}`);
  });

  it('adds a 1-point red line when wrong, typing or not', () => {
    expect(fieldBoxStyle({ error: true }, theme).boxShadow).toBe(`0 0 0 1px ${theme.error}`);
    expect(fieldBoxStyle({ error: true, focused: true }, theme).boxShadow).toBe(
      `0 0 0 1px ${theme.error}`,
    );
  });

  it('keeps the smooth Apple-style corner curve', () => {
    expect(fieldBoxStyle({}, theme).borderCurve).toBe('continuous');
  });
});

describe('fieldLabelLook', () => {
  it('form: a dark label close above the box, like the text boxes', () => {
    expect(fieldLabelLook('form')).toEqual({ gap: 'gap-xs', text: 'text-foreground' });
  });

  it('plain: the muted label with the wider gap of the New update screen', () => {
    expect(fieldLabelLook('plain')).toEqual({ gap: 'gap-sm', text: 'text-muted' });
  });
});
