// Список плиток. Щоб додати сайт — додайте один рядок.
// mode: "navigate" — звичайний перехід на сайт;
//       "frame"    — відкрити всередині лаунчера в пісочниці (блокує перекидання).
//                    Працює лише для сайтів, які дозволяють вбудовування.
var SITES = [
  { name: "SweetFox", url: "https://sweetfox.st/",  color: "#e8590c", mode: "navigate" },
  { name: "Vivarium", url: "https://vivarium.st/",  color: "#2f9e44", mode: "navigate" },
  { name: "7Movies",  url: "https://7movies.ws/",   color: "#1971c2", mode: "navigate", letter: "7" },
  { name: "CineLite", url: "https://cinelite.xyz/", color: "#9c36b5", mode: "frame" }
];
