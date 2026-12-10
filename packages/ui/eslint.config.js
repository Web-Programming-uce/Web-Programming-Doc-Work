import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js}"],
    rules: {
      "no-constant-condition": "error",
      "no-debugger": "error",
      "no-unreachable": "error",
      "prefer-const": "error",
    },
  },
];
