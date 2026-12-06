---
"@ui-organized/react": patch
---

An app no longer carries Ark's toast store unless it shows a toast. The shared toaster was created by a call at the top of its module, which a bundler can't drop, so every app that imported anything from the package bundled the store: about 2.5 KB gzip, with the package's contexts, in an app that renders only a `Kbd`. That call and every other one at the top of a module are now annotated `/* @__PURE__ */`, so an app carries the components it imports and what they use.
