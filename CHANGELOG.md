# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- Ultraloq (U-tec) smart locks through the U-tec cloud (OAuth2): lock/unlock control, battery level and periodic state reads.
- Scene triggers `lock_state_changed` and `lock_offline`, scene actions to lock, unlock and refresh, and a `locks_status` dashboard widget.
- Manifest texts, documentation and messages in English, French, German and Spanish.

### Fixed

- Manifest: the `client_id` config field uses the `string` type (`text` is not accepted by the store).

### Removed

- The demonstration devices and the weather example of the template.

[Unreleased]: https://github.com/gboulvin/gladys-ultraloq-u-tec/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ultraloq-u-tec/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ultraloq-u-tec/releases/tag/v1.1.0
