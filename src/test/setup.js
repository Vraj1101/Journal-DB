import '@testing-library/jest-dom/vitest';

// jsdom doesn't implement ResizeObserver, which recharts' ResponsiveContainer
// requires — without this, any page rendering a chart throws.
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
