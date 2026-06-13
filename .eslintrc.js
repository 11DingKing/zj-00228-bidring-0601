module.exports = {
  root: true,
  env: {
    es2022: true,
    node: true,
  },
  extends: ["eslint:recommended"],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
  },
  rules: {
    "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    "no-console": "off",
    "prefer-const": "error",
    "no-var": "error",
    eqeqeq: ["error", "smart"],
    "no-multi-spaces": "error",
    "no-trailing-spaces": "error",
    "no-irregular-whitespace": "error",
    "no-multiple-empty-lines": ["error", { max: 2, maxEOF: 1 }],
    "eol-last": "error",
    semi: ["error", "always"],
    quotes: ["error", "double", { avoidEscape: true }],
    "comma-dangle": ["error", "only-multiline"],
    "space-before-function-paren": ["error", "never"],
    "space-before-blocks": "error",
    "keyword-spacing": "error",
    "arrow-spacing": "error",
    "key-spacing": "error",
    "comma-spacing": "error",
    "object-curly-spacing": ["error", "always"],
    "array-bracket-spacing": ["error", "never"],
  },
  overrides: [
    {
      files: ["backend/**/*.js"],
      env: {
        node: true,
        commonjs: true,
      },
      parserOptions: {
        sourceType: "script",
        ecmaVersion: 2022,
      },
      rules: {
        "no-undef": "off",
      },
    },
    {
      files: ["frontend/**/*.{js,jsx}"],
      env: {
        browser: true,
        node: true,
        es2022: true,
      },
      extends: [
        "eslint:recommended",
        "plugin:react/recommended",
        "plugin:react-hooks/recommended",
      ],
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        sourceType: "module",
      },
      settings: {
        react: {
          version: "detect",
        },
      },
      rules: {
        "react/react-in-jsx-scope": "off",
        "react/prop-types": "off",
        "react/display-name": "off",
        "jsx-quotes": ["error", "prefer-double"],
      },
    },
  ],
  ignorePatterns: [
    "node_modules/",
    "dist/",
    "build/",
    "*.min.js",
    "data/store.json",
    "data/store.json.backup",
  ],
};
