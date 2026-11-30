# Word Prodigy

A friendly, offline word-tile game coach (Scrabble-style) for phones. Learn the words that score big, then beat 9 computer opponents.

**Play / install:** https://akmalnimaladasa.github.io/word-prodigy/
- **Android (Chrome):** open the link → tap **Add** on the home card (or ⋮ → *Install app*)
- **iPhone (Safari):** open the link → **Share** → **Add to Home Screen**

## What's inside
- **Play:** full 15×15 game with the standard board, tile values and 100-tile bag. Drag tiles or tap-then-tap, live score bubble on the board before you play, Shuffle / Recall / Swap / 3 Hints per game, zoom, "tiles left to play" tracker.
- **9 opponents** from Rosie (beginner) to Grandmaster Quill (plays the best move with rack-leave strategy). Beat one to unlock the next; win by 50+ / 100+ for extra stars.
- **Coach after every move:** how your move compares with the best move on the board (%), with "Show me" to see the top play.
- **Learn:** 6 units, 23 bite-size lessons: how scoring works, all 107 two-letter words with meanings, power tiles (J Q X Z), Q-without-U, front/back hooks, S hooks, bingo stems (SATIRE, RETINA, TISANE...), rack balance and endgame. Quizzes: real-or-not, which-is-real, unscramble. Wrong answers come back until right.
- **Best-move puzzles** + a seeded **Daily puzzle**.
- **Word finder:** every word your letters make, with scores, and a word checker.
- Streaks with freezes, daily XP goal, levels and titles, 10 badges, bingo celebration, warm wooden-tile sounds and marimba chimes (synthesised, no audio files), haptics.
- Works offline; progress stays on the phone, with a backup/restore code.

## Word list
ENABLE (public domain) plus the 2-letter words added to the North American list since (QI, ZA, OK, EW, etc.). Official tournament dictionaries are copyrighted, so a few words may differ from them.

## Develop
No build step. `python3 tools/build_data.py` rebuilds `data/dict.bin` (DAWG) and `js/drills.js`; `node tools/test_engine.js` checks the dictionary and cross-validates 12k generated moves against the scorer. Bump `?v=` in index.html and sw.js on each release.

"Scrabble" is a trademark of Hasbro/Mattel; this app is an independent learning game and is not affiliated with them.
