import type { TextStyleResolved, TenantStyleOverrides } from "./types";

/** Built-in theme tokens + named styles. Tenant overrides merge on top. */
export const defaultTheme = {
  colors: {
    bg: "#f8fafc",
    border: "#e2e8f0",
    text: "#111827",
    muted: "#64748b",
    accent: "#2563eb",
  },
  namedStyles: {
    "text.body": {
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
      fontSize: 16,
      lineHeight: 1.45,
      color: "#111827",
    },
    "text.h1": {
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
      fontSize: 36,
      lineHeight: 1.2,
      color: "#0f172a",
    },
    "text.h2": {
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
      fontSize: 24,
      lineHeight: 1.25,
      color: "#0f172a",
    },
    "text.caption": {
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.4,
      color: "#64748b",
    },
  } satisfies Record<string, TextStyleResolved>,
};

export function resolveTextStyle(
  styleRef: string,
  tenant: TenantStyleOverrides,
): TextStyleResolved {
  const base =
    defaultTheme.namedStyles[styleRef as keyof typeof defaultTheme.namedStyles] ??
    defaultTheme.namedStyles["text.body"];
  const override = tenant.namedStyles?.[styleRef];
  return { ...base, ...override };
}
