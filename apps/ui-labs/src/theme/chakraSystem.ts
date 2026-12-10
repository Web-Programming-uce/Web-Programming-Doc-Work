import { createSystem, defaultConfig, defineConfig, defineRecipe } from "@chakra-ui/react";

const config = defineConfig({
  preflight: false,
  cssVarsRoot: ":where(.lab-chakra)",
  cssVarsPrefix: "lab-ch",
  theme: {
    tokens: {
      fonts: {
        body: { value: "var(--sc-font-sans)" },
        heading: { value: "var(--sc-font-sans)" },
      },
      radii: { lab: { value: "var(--sc-radius-md)" }, labPanel: { value: "var(--sc-radius-lg)" } },
      spacing: { labGap: { value: "var(--sc-space-md)" }, labPad: { value: "var(--sc-space-lg)" } },
      sizes: { labTarget: { value: "max(44px, var(--sc-min-target-size))" } },
      colors: {
        brand: {
          primary: { value: "var(--sc-brand-primary)" },
          secondary: { value: "var(--sc-brand-secondary)" },
          lavender: { value: "var(--sc-brand-lavender)" },
          background: { value: "var(--sc-brand-background)" },
          text: { value: "var(--sc-brand-text)" },
          success: { value: "var(--sc-brand-success)" },
          accent: { value: "var(--sc-brand-accent)" },
        },
      },
    },
    semanticTokens: {
      colors: {
        skill: {
          solid: { value: "var(--sc-color-primary)" },
          contrast: { value: "var(--sc-color-on-primary)" },
          hover: { value: "var(--sc-color-primary-hover)" },
          active: { value: "var(--sc-color-primary-active)" },
          focusRing: { value: "var(--sc-color-focus)" },
          fg: { value: "var(--sc-color-text)" },
          subtle: { value: "var(--sc-color-background)" },
          muted: { value: "var(--sc-color-surface-raised)" },
          emphasized: { value: "var(--sc-color-control-border)" },
        },
        labSurface: { value: "var(--sc-color-surface)" },
        labMuted: { value: "var(--sc-color-text-muted)" },
        labBorder: { value: "var(--sc-color-control-border)" },
        labDivider: { value: "var(--sc-color-divider)" },
        labError: { value: "var(--sc-color-danger-text)" },
        labSuccess: { value: "var(--sc-color-success-text)" },
      },
    },
    recipes: {
      button: defineRecipe({
        base: { minH: "labTarget", borderRadius: "lab", focusVisibleRing: "outside" },
        variants: {
          variant: {
            solid: { _hover: { bg: "skill.hover" }, _active: { bg: "skill.active" } },
          },
        },
      }),
      input: defineRecipe({
        base: {
          minH: "labTarget", borderRadius: "lab",
          _invalid: { "--error-color": "var(--sc-color-danger-text)" },
        },
      }),
    },
  },
});

export const chakraSystem = createSystem({ ...defaultConfig, globalCss: {}, preflight: false }, config);
