#!/usr/bin/env node
// Hooks written by CrewLoop <= 0.23 call this until `crewloop install` removes them.
// shortcut: no-op for one release; delete it and its bin entry in the release after next.
process.stdin.resume(); // drain, so the caller's write never hits a closed pipe
