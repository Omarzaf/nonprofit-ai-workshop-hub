# Lesson video renderer

Draws the lesson videos frame by frame and keeps the original narration and captions.
Each lesson's scenes are in `scenes.py`, and every element is tied to the phrase in the caption file where it appears,
so if you edit a caption file, the visuals follow it.

Needs Python 3 with `cairocffi`, plus `ffmpeg`. Install the fonts as `FW Sans`, `FW Sans Medium`, `FW Sans Semi` and `FW Serif`
(Hanken Grotesk at weights 400, 500 and 600, and Vollkorn 600, from the `fonts` folder).

Render one lesson: `python3 render_one.py 05c ../../videos`
Render the intro: `python3 render_one.py intro ../../videos`

The render reads the narration from the existing `section-ID.mp4`, so keep a copy of the original before overwriting it.
