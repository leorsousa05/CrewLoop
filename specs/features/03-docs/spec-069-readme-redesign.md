---
name: spec-069-readme-redesign
domain: 03-docs
status: active
created: 2027-01-01
completed: null
supersedes: []
---

# README redesign with new images

## Objective

Give the README a hero banner and a workflow diagram and restructure it around getting started. Also replace the logo with a five-segment loop (SVG source, PNG used by the README hero, site header and favicon). No code, skill or site page changes.

## Edge Cases

- A reader without images (screen reader, blocked images) gets the same information from the alt text and the skill table.

## Acceptance Criteria

- AC-01: Given the branch, when the README is rendered on GitHub, then both images load and every relative link resolves.
- AC-02: Given `scripts/readme-images.html`, when the command in it runs, then both PNGs are produced.

## Done When

- [x] AC-01 — relative link and image paths checked to exist
- [x] AC-02 — rendered with headless Chrome
