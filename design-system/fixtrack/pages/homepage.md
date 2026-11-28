# FIXTRACK Public Homepage

This page overrides the dashboard-oriented Master style where noted. Keep dashboard and authentication pages on the warm glass system in `../MASTER.md`.

## Direction

- Use immersive road-repair scrollytelling: damaged road → report ticket → tracked follow-up → repaired road.
- Keep the story legible and usable when WebGL is unavailable; CSS fallback and all essential copy remain in the DOM.
- The road, HUD values, cones, and ticket labels are illustrative only, never real incident data.

## Page palette

| Role | Value |
|---|---|
| Background haze | `#B8B1AA` |
| Asphalt / card | `#1D1A18` |
| Text | `#F5EFE7` |
| Muted text | `#BCB4AA` |
| Homepage accent | `#FF9A57` |

These are homepage-local overrides; the global dashboard accent remains `#F26D38`.

## Layout and interaction

- Use a fixed dark header with in-page links, resident registration, and sign-in; do not imply that administrators can register themselves.
- Alternate story cards across the scroll sections on wide screens; stack naturally on narrow screens. Keep the HUD and navigation clear of section content.
- Use restrained card transparency and blur over the scene, with opaque dark fallback surfaces.
- Use a WebGL2 specular rim light that follows pointer proximity, with a static CSS edge fallback where WebGL2 is unavailable. Keep the CTA labels and focus treatment visible without the effect.
- Distinguish the two CTA treatments: `#F97316` fill with a white specular edge for primary actions; white fill with a `#FF9A57` specular edge for secondary actions.
- Report instructions must match the shipped form: manually entered title, category, condition, and location. Do not promise photo upload, GPS, maps, or automatic repair estimates.
- Show the actual report lifecycle: Dilaporkan, Ditinjau, Ditangani, Perlu tindak lanjut, Selesai.
- Describe government prioritization as a manual decision made by staff; do not imply an automated score.

## Motion and accessibility

- Scene position follows scroll, without a perpetual render loop; stop rendering while the document is hidden.
- Under `prefers-reduced-motion`, keep the 3D scene static and remove decorative entrance/bob animations.
- Mark the 3D scene and HUD as decorative; retain the narrative and status information as semantic HTML.
- Preserve visible keyboard focus and a CSS fallback for unsupported WebGL.
