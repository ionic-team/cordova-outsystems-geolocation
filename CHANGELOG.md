# [2.0.0](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.5...2.0.0) (2026-12-18)


### Build System

* **android:** require MABS 13 for the location button ([a5ca838](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/a5ca8384fa19d5f51fad4957634dc8c00a1ead51)), closes [#34](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/34)


### Features

* **android:** add native location button for API 37 ([#34](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/34)) ([4e7c970](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/4e7c970c6a3285e7560d8e2a71f3ada2f5c98d7c)), closes [#31](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/31)


### BREAKING CHANGES

* **android:** requires MABS 13 (Android SDK 37); MABS 12 builds fail

## [1.3.5](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.4...1.3.5) (2026-12-10)


### Bug Fixes

* **android:** bump iongeolocation-android to 3.0.0 ([#33](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/33)) ([a615d98](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/a615d9822985a911faa0f2dfb2b6337586af9fd1))

## [1.3.4](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.3...1.3.4) (2026-10-23)


### Bug Fixes

* **android:** keep location result fields from R8 ([20f5665](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/20f56658914f8f3ba565f98f6707cfeb65e80104))

## [1.3.3](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.2...1.3.3) (2026-09-18)


### Bug Fixes

* Cordova iOS 8 / MABS 13 compatibility and SPM support ([#29](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/29)) ([355d4c8](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/355d4c8d24a3386ce3c0aa13d75134bb30b7c6e9)), closes [#endif](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/endif)

## [1.3.2](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.1...1.3.2) (2026-08-05)


### Bug Fixes

* stop losing location results when calls overlap ([#26](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/26)) ([5fc1a60](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/5fc1a60090f9ade5a2c1acfaa94c450494ae3ce2))

## [1.3.1](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.3.0...1.3.1) (2026-08-05)


### Bug Fixes

* **ios:** Correct error when location services are off ([#27](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/27)) ([f603879](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/f603879c98334e6cd587fff85bc6ee6b8fc73af1))

## [1.3.0](https://github.com/ionic-team/cordova-outsystems-geolocation/compare/1.2.0...1.3.0) (2026-07-14)


### Bug Fixes

* **android:** Return error when user rejects request to turn on location with `enableLocationManagerFallback=true` ([#24](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/24)) ([9544119](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/95441198ec507b6783bc4077d894bc13a28c0ae2))
* **android:** Remove kapt and custom maven repo ([#25](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/25)) ([87c6d64](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/61da66f5c127c53614c0a2949df7dc17e11b77b6))


### Features

* **android:** Allow removal of location permissions from manifest ([#23](https://github.com/ionic-team/cordova-outsystems-geolocation/issues/23)) ([435758c](https://github.com/ionic-team/cordova-outsystems-geolocation/commit/435758cee6edc8064a6a997b4e718bf14583ecf2))

## [1.2.0]

## 2026-03-10

- feature: Added support for accurate heading information across iOS and Android (available for `watchPosition` only).
- feature: The `heading` property now prioritizes actual compass bearing (true/magnetic heading) when available during active watches, falling back to direction of travel (course).
- feature: Added `magneticHeading`, `trueHeading`, `headingAccuracy`, and `course` to the coordinates object.
- chore(ios): Update native library IONGeolocationLib to version 2.1.1.
- chore(android): Update native library ion-android-geolocation to version 2.2.0.

## [1.1.2]

## 2026-01-13

- chore(android): remove unused dependencies to `oscore` and `oscordova` libs.

## [1.1.1]

## 2025-11-21

- fix(android): Native timeout in `watchPosition`

## 2025-10-20

- Chore(iOS): update native library IONGeolocationLib to version 2.0.0
- Fix(iOS): This version introduces native timeout handling for location requests, replacing the previous `outsystems-wrapper` timeout.

## [1.1.0]

## 2025-10-03

- Feature(android): Location fallback in case of Play Services failure or airplane mode.

## [1.0.3]

### 2025-08-11
- Fix(ios): fixes an issue where the plugin stops receiving location updates after calling the clearWatch method.
- Chore(iOS): update native library IONGeolocationLib to version 1.0.1

## [1.0.2]

### 2025-07-08
- Fix(ios): Location watch callbacks recovery after backgrounding.

### 2025-07-01

- Fix: getting watch id for Capacitor in OutSystems Wrapper.

### 2025-04-17

- Fix: Properly check if synapse is defined.

## [1.0.1]

### 2025-02-14

- Fix: plugin declaration in `plugin.xml`.
- Chore: Update Synapse dependency.

## [1.0.0]

### 2025-01-10
- Feat: Add implementation for `getCurrentPosition`, `watchPosition`, and `clearWatch` on both Android and iOS.
