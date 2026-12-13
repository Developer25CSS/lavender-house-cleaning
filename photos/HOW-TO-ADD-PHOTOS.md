# Adding Before & After Photos

You never touch the website code. You add a picture and one line of text.

Everything on the homepage — the sliders, the close-ups, the gallery — is built
from **`photos.json`** in this folder.

---

## The 3-step routine

1. **Upload the photo** into this `photos/` folder on GitHub
   (open the folder → **Add file → Upload files** → drag it in → **Commit changes**)
2. **Open `photos.json`** → click the pencil ✏️ to edit
3. **Add your entry**, commit, done. The site updates in about a minute.

---

## Adding a Before & After pair

Upload two photos, e.g. `smith-kitchen-before.jpg` and `smith-kitchen-after.jpg`.

Then in `photos.json`, inside the `"beforeAfter"` list, add:

```json
{
  "before": "smith-kitchen-before.jpg",
  "after": "smith-kitchen-after.jpg",
  "title": "Kitchen Deep Clean",
  "caption": "Counters degreased, appliances shined, floors mopped"
}
```

**Commas matter.** Every entry needs a comma after it *except the last one*:

```json
"beforeAfter": [
  { "before": "a-before.jpg", "after": "a-after.jpg", "title": "Kitchen",  "caption": "..." },
  { "before": "b-before.jpg", "after": "b-after.jpg", "title": "Bathroom", "caption": "..." }
]
```

## Adding a single "after" photo to the gallery

```json
{
  "file": "jones-living-room.jpg",
  "title": "Living Rooms",
  "caption": "Floors mopped, surfaces dusted"
}
```

Put it in the `"gallery"` list.

## Adding a grime close-up

Same shape, but in the `"details"` list. These are the shots that sell the job —
greasy oven vents, scaled faucets, mildewed window tracks.

## Changing the big photo at the top

Replace `hero.jpg` with your own (keep the same filename), or change the
`"file"` value under `"hero"`.

---

## Photo tips

- **Shoot from the same spot** for before and after. Same angle, same height.
  It makes the slider dramatic instead of confusing.
- **Landscape (sideways)** works best for the sliders.
- **Lights on, blinds open.** Bright photos look clean; dark ones look grim.
- **Resize before uploading.** About 1200px wide is plenty. Straight-from-phone
  photos are 4000px and will slow your site down.
- **Never upload a photo of a client's home without their permission.** Say so
  in writing when you book them, or crop out anything identifying — mail,
  photos on the wall, house numbers.

---

## If the photos disappear

You almost certainly broke the JSON — a missing comma or quote. Check
`photos.json` at [jsonlint.com](https://jsonlint.com): paste it in, hit Validate,
and it will point at the line. Fix, commit, and the photos come back.

Nothing is ever lost. GitHub keeps every version — click **History** on the file
to restore an earlier one.

---

## "Coming soon: our first transformations" sliders (homepage)

These two sliders (High-End Home Deep Clean and Office Deep Clean) are written
directly in `index.html`, under the comment `COMING SOON: TRANSFORMATIONS`.
They are separate from the `photos.json` sliders above.

To put in real photos:

1. Upload the before and after photos into this `photos/` folder.
2. In `index.html`, find the slider and replace its two placeholder panels
   (`<div class="tf-ph tf-before" ...>` and `<div class="tf-ph tf-after after-layer" ...>`)
   with:

   ```html
   <img src="photos/NAME-before.jpg" alt="High-end home kitchen before deep cleaning">
   <img class="after-layer" src="photos/NAME-after.jpg" alt="High-end home kitchen after deep cleaning">
   ```

3. Update the caption and the "Coming soon" hint under that slider.

Only use real Lavender House Cleaning job photos, shared with the client's permission.
