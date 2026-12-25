# The Dallon House

A fan-made 3D model of the Dallon family home from [Worm](https://parahumans.wordpress.com/) by Wildbow. You can walk through it in first person, go down to the basement, or look down at either floor with the walls cut low.

The rooms, doors, windows and furniture are measured from [Wildbow's floorplan](https://imgur.com/a/dallon-family-home-7Y7b2nM).

## Running it

Open `index.html` in a browser. It works offline. Keep `basement.js` in the same folder: the page loads it in the background once the house is on screen. Without it the house still works, but the stairs stop at the top step.

## Controls

| Action | Input |
| --- | --- |
| Look around | Click the view, then move the mouse |
| Walk | WASD (hold Shift to go faster) |
| Crouch, or stand up again | C |
| Use a door, light, TV, the curtains or the fridge | Point the centre dot at it, then click or press E |
| Free the mouse | Esc |
| Go to the overview | Esc again, or the Overview button |

In the overview, drag to turn the house, scroll to zoom, and click a room name to go inside. On a touch screen, drag to look, tap the ground to walk, and use the Crouch button above the map for a lower view.

## Details not on the floorplan

The floorplan has no scale, so the model assumes interior doors about 32 inches wide. The rooms are then built 10% larger, at Wildbow's suggestion, while the furniture stays its real size, so there is more space to walk around it. That makes the house about 41 by 49 feet. Colours, materials, ceiling height, the exterior and the family's belongings are not on the plan. The garage at the back of the driveway, the small yard and the close neighbour on the left come from Wildbow's comments on the plan. The kitchen counter by the back door is one cabinet door shorter than drawn, which he suggested to make the way in less tight. The living room has one picture window over each couch in place of the five smaller windows drawn, and the main bedroom has a window that the plan does not show, which Wildbow agreed it should have. 

The plan does not show the basement either. Its rooms follow a sketch that Wildbow drew for this project: the rec room across the front, open storage beside the stairs, a workshop for tools and costume repair, the laundry at the back with its own door to the yard, and the spare room and bathroom off the same hall. The ping pong table, the old CRT TV, the old couches, the bins of toys and the dim light come from his comments too. The furniture under dust sheets, the moving boxes and most of the small things are guesses.

Three things differ from the sketch. The bathroom is smaller, with a corner shower in place of a tub. The indoor stairs run a little way into the rec room, because a full flight does not fit the length drawn. They are also steeper than normal, and their headroom runs up behind the closed bottom shelf of the living room bookcase.

The Bay, the city skyline and the hills are placed from [a map of Brockton Bay by u/androgyny_domine](https://www.reddit.com/r/Parahumans/comments/1qqm0l7/version_2_canoncompliant_brockton_bay_map/), as seen from near Arcadia. The house faces west in the model, which is a guess.

## Building

Needs Node 18 or later.

```
npm install
npm run build
```

This bundles `src/` into `index.html` and `basement.js`.

| File | Contents |
| --- | --- |
| `src/plan.js` | Walls, doors, windows and rooms, in pixel coordinates from the floorplan, plus the house scale and where each furniture group sits |
| `src/main.js` | The house, furniture, lighting, walking and controls |
| `src/basement.js` | The basement rooms and what is in them |
| `src/daylight.js` | How much daylight reaches each room from the windows, used for the indoor light by day |
| `src/belongings.js` | The personal items in the bedrooms |
| `src/wallart.js` | The paintings, awards and family photos, and where they hang |
| `src/env.js` | The yard, street, trees, Bay and sky |
| `src/page.html` | Page layout and styles |

## Credits

- Worm, its characters and the original floorplan are by Wildbow (John C. McCrae). This is an unofficial fan project.
- The [Brockton Bay map](https://www.reddit.com/r/Parahumans/comments/1qqm0l7/version_2_canoncompliant_brockton_bay_map/) used to place the background is by u/androgyny_domine.
- 3D model by RonInDune.
- Built with [three.js](https://threejs.org/) (MIT license). Text is set in [Overpass](https://github.com/RedHatOfficial/Overpass) (SIL Open Font License, see `src/fonts/OFL.txt`).

## License

The code is under the [MIT license](LICENSE). That does not cover Worm, its characters, the floorplan or the Brockton Bay map, which belong to their creators.
