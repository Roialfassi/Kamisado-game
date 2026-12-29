# Kamisado: an unofficial fan tribute

> **This is an unofficial, free fan project. It is not made by, endorsed by or linked to Burley Games or Peter Burley.**
>
> Kamisado was designed by **Peter Burley**. If you like it, please **[buy the real game from Burley Games](https://www.burleygames.com/shop)**.

**[Play it in your browser](https://roialfassi.github.io/Kamisado-game/)**: free, with no account and nothing to install.

## Credit where it's due

**Game design: Peter Burley.** The rules, the board's colour layout and the name Kamisado are his work, first published in 2008. This project only adds a way to play in the browser, as a thank-you for a great game.

### Buy the real game

All of these go to Burley Games' own site. Check there for current price and stock.

| Edition | |
| :--- | :--- |
| Everything in the shop | [burleygames.com/shop](https://www.burleygames.com/shop) |
| Kamisado Original | [View](https://www.burleygames.com/product-page/take-it-easy) |
| Kamisado Pocket (travel edition) | [View](https://www.burleygames.com/product-page/kamisado-pocket) |
| Kamisado Max (double-sided, with a 10×10 board) | [View](https://www.burleygames.com/product-page/copy-of-kamisado-original) |
| Korean Kamisado (with Monday to Sunday Games) | [View](https://www.burleygames.com/product-page/korean-kamisado) |

The addresses for Original and Max look mismatched, but that is how the shop names those pages.

### Artwork

The towers, colour emblems and icon were drawn for this project. No artwork from the published game is included. Each colour has its own emblem, so the board can be read without relying on colour:

| Brown | Green | Red | Yellow | Pink | Purple | Blue | Orange |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Mountain | Leaf | Flame | Sun | Blossom | Moon | Waves | Fox |

### Rights

Kamisado and Burley Games belong to their respective owners. This project is free, sells nothing and claims no rights to the game. If you are a rights holder and want something changed or removed, please [open an issue](https://github.com/Roialfassi/Kamisado-game/issues).

## The game in brief

Two players, eight towers each, an 8×8 board in eight colours, and no luck.

1. Towers move any distance straight or diagonally **forward**. They cannot jump, capture or move back.
2. Black opens with any tower. After that, **the colour of the square you land on decides which tower your opponent must move**.
3. The first to reach the opponent's home row wins the round.
4. If your tower is blocked, you pass. If neither player can move, whoever made the last move loses the round.
5. In a series, a winning tower becomes a **Sumo** tower, which moves less far but can push opposing towers back.

One difference: after each round of a series, this site puts every tower back on its own colour, instead of using the published fill-from-left-or-right rule.

## What's here

- Play the computer at five levels, with hints and undo
- Two players on one screen
- Sumo series, a ten-opponent campaign, daily puzzles and five short lessons
- Game review after each round
- Works offline once loaded, by keyboard, and with a screen reader
- Online rooms, which need the room server running; GitHub Pages does not host it

## Development

Needs Node 20 or later.

```bash
npm install
npm run dev:web           # web app on http://localhost:5173
npm run dev:room-server   # optional, for online rooms, on port 8787
npm test                  # engine, computer player and web tests
npm run build:web         # production build
```

| Folder | Contents |
| :--- | :--- |
| [`kamisado-online-webapp-game/`](./kamisado-online-webapp-game/) | The web app (React, Vite, Tailwind) |
| [`packages/engine/`](./packages/engine/) | Rules engine |
| [`packages/ai/`](./packages/ai/) | Computer player and game review |
| [`packages/protocol/`](./packages/protocol/), [`packages/room-server/`](./packages/room-server/) | Online rooms |
| [`docs/`](./docs/) | Rules, data model and test specifications |

Every push to `master` tests, builds and deploys the site through [GitHub Actions](./.github/workflows/deploy-pages.yml). To use online rooms on a hosted copy, run the room server somewhere and build with `VITE_ROOM_SERVER_URL` set to its address. [STATUS.md](./STATUS.md) records what has been built and tested.
