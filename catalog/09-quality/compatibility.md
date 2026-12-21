# Compatibility

Where to check a feature's support before using it, and how to test on the engines you do not build in.

- **Can I use** (web): support tables for each CSS, HTML and script feature, by browser version. Fits when: deciding whether a feature works in the oldest browser you support. https://caniuse.com
- **Baseline** (web): a label for web features that work in every major browser engine, shown on feature docs and support tables. Fits when: you want one rule for what is safe to use. https://web.dev/baseline
- **Browserslist** (web): one list of supported browsers that build tools, prefixers and linters read. Fits when: making the build config match the support matrix. https://browsersl.ist
- **eslint-plugin-compat** (web): flags script APIs your supported browsers lack. Fits when: the project already uses ESLint. https://github.com/amilajack/eslint-plugin-compat
- **stylelint-no-unsupported-browser-features** (web): flags CSS your supported browsers lack. Fits when: the project already uses Stylelint. https://github.com/RJWadley/stylelint-no-unsupported-browser-features
- **Xcode Simulator** (web, mobile): iPhone and iPad simulators running their own Safari, on a Mac. Fits when: no real Apple device is at hand; check smoothness on a real one before release. https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices
- **Safari Web Inspector** (web, mobile): inspect and profile a page running on a real iPhone or iPad from a Mac. Fits when: something is broken or slow only on Apple devices. https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios
- **Android Emulator** (web, mobile): Android devices of any size and OS version, with their browsers. Fits when: checking older Android versions and tablet sizes. https://developer.android.com/studio/run/emulator
- **BrowserStack** (web, mobile): real phones, tablets and browsers in the cloud, by hand or from automated tests. Fits when: you lack the devices or the oldest versions you support. https://www.browserstack.com
