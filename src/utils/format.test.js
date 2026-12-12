import { describe, it, expect } from 'vitest';
import { displayOrNA } from './format.js';

describe('displayOrNA', () => {
  it('returns "Not available" for null', () => {
    expect(displayOrNA(null)).toBe('Not available');
  });

  it('returns "Not available" for undefined', () => {
    expect(displayOrNA(undefined)).toBe('Not available');
  });

  it('returns "Not available" for an empty string', () => {
    expect(displayOrNA('')).toBe('Not available');
  });

  it('returns "Not available" for a whitespace-only string', () => {
    expect(displayOrNA('   ')).toBe('Not available');
  });

  it('returns the value unchanged when it is a real string', () => {
    expect(displayOrNA('Elsevier')).toBe('Elsevier');
  });

  it('does not treat the number 0 as missing', () => {
    expect(displayOrNA(0)).toBe(0);
  });
});
