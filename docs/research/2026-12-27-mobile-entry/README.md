# Mobile first-file entry

![Mobile converter entry at 390px](mobile-entry.jpg)

This entry screen keeps the primary file action above the fold, names Photos and Files as likely mobile sources, and places the sample action below the personal-video path. File formats and limits remain visible; codec advice is in a disclosure.

The sample button loads the site's _Tears of Steel_ excerpt into the existing local editor. `tears-of-steel-sample.webm` is a VP8 transcode of the existing MP4 excerpt, with no audio. Both versions are derived from _Tears of Steel_ © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The app uses WebM when the browser reports VP8 support, then MP4 otherwise.

Sample selection, load, and failure have separate events. Export and download events include the allowlisted `input_source` category so sample conversions can be analyzed separately from personal-video conversions.
