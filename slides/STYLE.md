# How our slides look

This scheme comes from the class-talk edits on branch `slides/explain-frequency-sampling` (PR #1).
Every deck in `slides/` follows it.

## Theme
- **Night Sky theme:** Cambria headings and Calibri body.
  Colours: navy `0E1A2B`, amber `F2A33A`, blue `2A78D6`, orange `EB6834`, green `1BAF7A`, grey `5C5B57`.
- **Layouts:** a dark title slide and dark section dividers. Content slides have an amber eyebrow dot
  with a short context label, for example "ONE SIMULATED STAR".

## Content slides
- **Questions as titles.** Write "What am I sampling?", not "Sampling" or "The hiker in fog".
- **Lead sentence.** One bold sentence under the title (21–22 pt) gives the answer to the question.
- **Big type.** Body text is 17–19 pt and term labels are 17–19 pt bold blue. Nothing in the body is
  smaller than 15 pt; figure captions are 15 pt grey. If a slide doesn't fit, split it rather than shrink the text.
- **Term and definition rows.** A blue bold term on the left with a plain sentence on the right,
  as in "Before observing / Using the data / After observing".
- **One worked example.** Use the 40-night simulated star (`data/regime_II.csv`) wherever possible,
  with concrete numbers such as "41% … 45%".
- **Careful wording.**
  - Say the share of steps *estimates* a probability, not that it *is* the probability.
  - Use plain words before symbols.
  - Use no metaphors in place of the mechanism.

## Speaker notes
- Write in the first person and in plain language, so the notes can be read aloud.
- End with `Source:` naming the file, function or `results.json` key each number comes from.
