import { cn } from '@/lib/utils';

describe('cn utility', () => {
  it('should merge tailwind classes correctly', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
  });

  it('should handle conditional classes', () => {
    const hasBg = true;
    const noText = false;
    expect(cn('p-4', hasBg && 'bg-red-500', noText && 'text-white')).toBe('p-4 bg-red-500');
  });

  it('should remove null and undefined values', () => {
    expect(cn('p-4', null, 'm-2', undefined)).toBe('p-4 m-2');
  });

  it('should correctly merge conflicting classes from multiple sources', () => {
    const result = cn('px-2 py-1', { 'px-4': true, 'py-2': false });
    expect(result).toBe('py-1 px-4');
  });
});
