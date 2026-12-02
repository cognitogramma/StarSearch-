# Ruling out fake signals

Each fake comes from something on Earth or nearby, not the star, and leaves a recognisable
fingerprint. The check is mostly whether the period is suspiciously close to one of these.

| Source | Why it fakes a signal | What we removed |
|---|---|---|
| **Daily cycle** | Ground telescopes observe only at night, roughly every 24 h | Periods within 5% of 1, ½ or ⅓ day, or near the sidereal day (23 h 56 min) |
| **Moon** | Moonlight brightens the sky every 29.5 d, and the Moon's position repeats every 27.3 d | Periods at 29.5 d, 27.3 d, ½ and ⅓ of 29.5 d, and day-plus-Moon combinations; stars fainter than r = 20.5 |
| **Seasons** | Each field is visible only part of the year, and conditions change through the year | Periods longer than about 4 months |
| **Nearby stars** | In crowded fields, a variable neighbour's light can blend into our star | See below |

**Nearby stars.**
- We used Gaia to find every star within 4″, about the size of the blur in ZTF images.
- A neighbour is ruled out if, even vanishing completely, it couldn't produce the dips we see.
  We required neighbour light to be under half the dip depth.
- Our star also had to match a Gaia star within 1″.

**Extra checks.**
- **Repeatability:** the same period has to show up independently in the first half and the
  second half of the data.
- **By eye:** every folded light curve was inspected for a clean eclipse or pulsation shape.

**Known gap:** a family of fake signals near 1.994 days in one field was removed by hand. It isn't
an automatic filter yet.
