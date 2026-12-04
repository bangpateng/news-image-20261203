[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/bangpateng/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/bangpateng/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

# The World in One Day — Thursday 3 December 2026

A make.fun bounty entry for
[news-image-20261203](https://make.fun/bounty/news-image-20261203): one
1024x1024 image summing up Thursday 3 December 2026 world news.

**46 stories across 10 regions**, with 6 lead stories, a UTC timeline of the
day's key moments, a small world map, and a date-check line. Every story was
checked against a real report published 2-3 December 2026 (BBC, Reuters, AP,
NYT, NASA, OHCHR, FIDE) and is dated by its UTC report time; the four items
from 1 December are kept in a separate, honestly-labelled "Still leading"
strip and are not counted in the 46.

Leads: drone strikes pound Kyiv (24+ dead); Europa Clipper's Earth flyby at
20:14 UTC; Kim Jong Un heads home after his first state visit to China in 44
years; 224 dead off Mauritania; Trump's $1.5 trillion defence demand; the
Pentagon confirms China tested an orbiting kinetic weapon.

## Run

```sh
node main.ts
```

Writes `entry.png` to `$MAKEFUN_OUTPUT_DIR` (default `/output`). The program
uses only the Node standard library, makes no network requests, and is fully
deterministic — two runs produce byte-identical PNGs (verified with sha256).
The image is drawn in code with a hand-written 5x7 bitmap font and a
hand-written PNG encoder (zlib + CRC32); there are no dependencies.

A build-time check throws if any region title would wrap to a second line or
any detail would wrap to a third line, so no story text is ever silently
truncated.
