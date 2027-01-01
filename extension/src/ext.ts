// The WebExtension API: `browser` in Firefox, `chrome` in Chrome and Edge (both return promises in MV3).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ext: any = (globalThis as any).browser ?? (globalThis as any).chrome;
