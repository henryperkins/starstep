// Recorded keyboard-only route from an empty save, including ordinary gate and pause-menu return.
// Authored against the candidate simulation in an adapted headless harness.
// Native npm test and physical playthrough are separate verification requirements.
import type { Replay } from "@/game/diagnostics";

const runs = [
  {
    "ticks": 1,
    "keys": [
      "Space"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 102,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 154,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "KeyG"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 103,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 12,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 17,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 21,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 12,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 17,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 21,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 9,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 17,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 21,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 12,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 14,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 21,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 12,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "Space"
    ]
  },
  {
    "ticks": 69,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "Escape"
    ]
  },
  {
    "ticks": 1,
    "keys": [],
    "menu": "hub"
  },
  {
    "ticks": 102,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 154,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW",
      "KeyG"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 18,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 2,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 2,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 2,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 2,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 5,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 3,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 2,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 1,
    "keys": [
      "KeyD",
      "KeyS"
    ]
  },
  {
    "ticks": 1,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "KeyA",
      "KeyW"
    ]
  },
  {
    "ticks": 69,
    "keys": []
  },
  {
    "ticks": 1,
    "keys": [
      "Escape"
    ]
  },
  {
    "ticks": 1,
    "keys": [],
    "menu": "hub"
  }
] as const;

export const alphaRoute: Replay = {
  manifestVersion: 1,
  startSave: null,
  tickInputs: runs.flatMap((run) => Array.from({ length: run.ticks }, (_, index) => ({
    keys: [...run.keys],
    ...("menu" in run && index === 0 ? { menu: run.menu } : {}),
  }))),
  expected: { found: ["meadow-secret","meadow-summit"], mode: "play", course: "keep", saveWarning: null },
};
