# Postcards

A picture of a catch or a tank, to save or send. It costs nothing and nothing in the game asks for one.

- **Postcard** on a catch's card paints the boat as it is dressed, on that water and in that weather, with the fish on the line. Under it are the name, length, water, weather and date, and whether it was a trophy or a clean catch. The catch waits, and **‹ Catch** or Escape goes back to it.
- The postcard button in a fullscreen tank paints what is on the screen and some of the tank to either side, so panning frames it.
- The picture is shown before it goes anywhere. On a phone the button opens the share sheet. Elsewhere, or if the share sheet will not open, it goes to the downloads.
- The stamp has the moon hook on it, and the game's address is in the corner. A fish's given name is not on the card.

## Code

- `js/postcard.js`: the card, its writing and stamp, and the page that shows it
- `js/postcard-art.js`: the picture for a catch. It needs the renderer, so it is apart from the rest, which the museum uses too
- `js/share.js`: handing over a file, for postcards and save copies

The address is `HOME` in `js/postcard.js`. Nothing about postcards is saved.
