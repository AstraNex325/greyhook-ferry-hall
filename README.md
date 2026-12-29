# Greyhook Ferry Hall: skip the night-shift dockers as the tide fog softens the ice

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![make.fun rank](https://make.fun/badge/best-curling-game-20261228-2125/AstraNex325/greyhook-ferry-hall/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![make.fun reward](https://make.fun/badge/best-curling-game-20261228-2125/AstraNex325/greyhook-ferry-hall/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

The old ferry terminal at Greyhook floods and freezes every winter, and the
night-shift dockers chalk a curling sheet down its hall. You skip their rink
against Harbourmaster Vale's four. The catch is the tide: as it comes in,
harbour fog pushes through the ferry doors, the pebble softens, frost lays
down, and the sheet runs slower while stones curl harder. Guard the house
and draw patiently while the ice is keen — or throw takeout weight before
the sheet goes slow and your last stone dies in the fog.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and
visit http://localhost:8080). No build step, no network requests.

- **Mouse** - aim the delivery; the arc preview shows the curl
- **1 / 2 / 3 / 4** - call the shot: Draw, Guard, Takeout, Freeze
- **Q / E** - in-turn or out-turn handle
- **Hold and release Space (or mouse)** - set the weight and deliver
- **Hold mouse / S while the stone runs** - sweep: the brush trail carries
  the stone farther and straighter, and tires Mags and Tobin
- **Between ends, 1 / 2 / 3** - ice care: Scrape, Re-pebble, or Rest sheet
- **H** help, **P** pause, **M** mute, **R** restart

Six ends, four stones a side each end. Closest stone to the button scores,
one point for every stone of yours nearer than their best. The team that
does not score takes the hammer; a blank end keeps it where it is. A stone
that stops short of the far hog line without touching another is taken off,
as is any stone that leaves the sheet or crosses the back line.

## Interlocking systems

- **Tide fog** - rises with the tide clock every delivery; humidity softens
  the pebble and lays frost, so sheet speed falls and curl grows end by end.
- **Ice condition** - pebble, frost and tide fog are tracked separately and
  feed stone friction and curl drift directly; the HUD ice panel shows all
  three, and the tide gauge on the hall wall shows what is coming.
- **The forced choice** - on keen ice a guard and a patient draw win ends;
  on a slow, fogged sheet only takeout weight still reaches, and a draw
  left short is a gift. The shot call you pick shows its weight band
  against the current sheet speed.
- **Sweep crew** - Mags and Tobin sweep your stone farther and straighter,
  leaving a visible brush trail, but their stamina is finite and shared
  with the between-ends ice care.
- **Ice care** - Scrape restores the pebble at a stamina cost, Re-pebble
  gives the best sheet but the waiting crowd cools, Rest sheet brings the
  sweepers back while frost thickens.
- **Harbourmaster Vale** - the opposing skip reads the house: guards when
  ahead, draws to the button, and plays the takeout when down late, with
  human error in the delivery.
- **Shot recorder** - every delivery is logged with its call, weight and
  result, so an end can be read back stone by stone.
- **Hammer and scoreboard** - end-by-end scoreboard, hammer tracked through
  blank ends, final result and a delivery grade for your rink.

## Layout

- `game/` - the static browser game (`index.html` plus ES modules in
  `game/src/`: ice condition, stone physics, match state, opponent skip,
  sweep crew, shot recorder, sheet and hall rendering, HUD panels, input,
  sound, staged shots)
- `screenshots/` - four staged shots (`?shot=1..4` in the game)
- `main.ts` / `serve.ts` / `vendor/` - the make.fun kit entry and local server
