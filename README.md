# Night Fishing

A calm one-thumb fishing game for the browser, made for phones. Lower a line from a lantern-lit boat, sell sketches of your catches to the Night Museum, and release the fish or keep them in your aquarium. There are 64 fish and other sea creatures across eight night waters, and a hidden one in each water that only comes to the right lure. Two more come only to a bare hook. Four myths belong to no water at all.

**[Play it here](https://maaz1n.github.io/night-fishing/)**. It can be installed to your home screen and works offline.

Each new water opens with a short comic about the trip there. Skip it or replay it anytime from **Your story** in Settings.

The sketchbook gives clues instead of depths for the rarer fish. Each water has its own way of fishing, and its rarest fish only come to that.

When you return, the title screen shows how close you are to the next water.

Any catch or tank can be made into a postcard to save or send.

Now and then something passes the boat that is not a fish. It pays nothing, but it goes in your Night Journal.

Progress is saved in the browser. Settings can save a copy to a file and restore it, on the same device or another.

## Controls

Hold to lower the line and let go to stop. Tap when a fish bites, then hold to reel while it rests and let go when it runs.

If a companion is aboard, tap it to give it a pat.

While the line is up, hold an arrow to row between the shallows and deep water. Small fish live near the shore, and bigger ones further out.

On a keyboard, use Space or Enter to hold and tap, Up to raise the line, Left and Right to row, and Escape to bring it in.

## Development

Plain HTML, CSS and JavaScript, with no dependencies or build step. Serve the folder with any static server:

```sh
python3 -m http.server
```

Run the tests with a recent version of Node:

```sh
node --test tests/*.mjs
```

When you add a file the game loads, list it in `sw.js` so it works offline. New scripts also need a `modulepreload` link in `index.html`.

The design notes are in [docs](docs), and they contain spoilers.
