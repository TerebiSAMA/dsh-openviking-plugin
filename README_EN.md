# OpenViking for DeepSeek Harness

One package adds OpenViking connection, health, memory overview and retryable task repair, plus per-session synchronization and archive commands to DSH.

[中文](./README.md) · [Settings details](./settings/README_EN.md) · [Archive command details](./command/docs/DETAIL.md)

## Installation

Add `@openviking/dsh-plugin` to the `desktop` DSH profile with its plugin manager. When migrating, disable both existing OpenViking settings and command packages first: do not load the old and unified plugins together. Neither the OpenViking server, its memory runtime, nor the archive manager is included. For this checkout, use its absolute directory path. Restart DSH and refresh the interface.

## Features

- Settings: connect, check health and read service configuration, inspect tasks and repair replayable failures.
- Sessions: status and operations in the sidebar, sync in the title bar; `/ov` archives and deletes the local session, `/ov keep` archives only. Remote archives and memories are not deleted. Local deletion needs the archive manager and may still happen after the archive task fails or times out as documented in the command guide.
- The host keeps credentials local. It reads OpenViking connection settings from environment variables or local OpenViking configuration; never put credentials in this repository.

## Development

The root client and host bundles are generated from `settings/src`, `settings`, and `command`. See the Chinese README for the grouped validation commands. Development dependencies are not runtime dependencies.

Licensed under the MIT License; see LICENSE. The original settings and command histories are under their original subdirectories.
