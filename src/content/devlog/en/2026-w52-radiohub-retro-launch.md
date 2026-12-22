---
title: "RadioHub: a new identity that reaches into the code"
description: "How RadioHub evolved with eight languages, a pocket-radio identity, three palettes, a verifiable store listing and Android 15 compatibility."
pubDate: 2026-12-22
lastmod: 2026-12-22
author: "ArceApps"
keywords: ["RadioHub", "Android", "Jetpack Compose", "design", "Google Play"]
canonical: "https://arceapps.com/devlog/2026-w52-radiohub-retro-launch/"
heroImage: "/images/2026-w52-radiohub-retro-launch.webp"
tags: ["RadioHub", "Android", "Kotlin", "design", "devlog"]
draft: false
reference_id: "7d75edeb-101e-4d18-80c3-4552abb267b5"
---

A radio app is unlike most entertainment apps: for much of the time you use it, you aren't looking at its screen. Perhaps you're cooking, working or watching a match on TV. Yet those brief moments when you find a station, adjust the delay or set an alarm need to work particularly well. The interface shouldn't demand your attention when what matters is the sound.

RadioHub has changed quite a bit since its early versions. In November I added custom stations, playback metadata and a home-screen widget. In December, after addressing cancellation of catalogue requests and preserving data across updates, it was time for a different kind of work: bringing those features together in an app with a recognisable identity, one that's easy to understand and ready to reach more people. Versions 1.10.0, 1.11.0 and 1.11.1 represent three layers of that work: language support, design and compatibility.

## A pocket radio, not just another streaming icon

The name RadioHub hadn't changed, but the symbol needed to communicate the purpose of the app more clearly. The concept that gave the rest of the design its direction was a little portable radio. A rounded case, an antenna, a waveform and a dial make it recognisable even at the size of an Android launcher icon.

The dial needed the most refinement. A scale with too much detail became a horizontal line with five understated tick marks. The case became taller and the empty margin around it shrank. The final choice was a cream radio against a plum background. I wanted the warmth of a familiar piece of equipment without turning the whole interface into a literal imitation of a vintage radio. There was no reason to draw every screw, a photorealistic antenna or numbers that nobody could read at 48 pixels.

On Android, refreshing this identity involves more than swapping a single PNG. There are adaptive, round and monochrome icons, and the system may apply different masks. A notification icon needs to work as a silhouette. Then there is the launch experience, the Settings screen and the home-screen widget. If you only update the Google Play listing, people install an app that still looks like a different product. The identity work in [PR #74](https://github.com/ArceApps/RadioHub/pull/74) covers these surfaces and produces a 512 × 512 store icon without baked-in outer rounding or a shadow.

## Colour as architecture, not a coat of paint

It would have been tempting to replace the primary colour and call the job done. But in an app with audio controls, playback states and light and dark screens, colour has several jobs. One hue might identify the brand while another communicates that an equalizer band is active or a recording is in progress. Changing both indiscriminately can make a previously familiar interface harder to understand.

That's why the Warm Retro identity does not remove the functional aesthetic of the audio studio. The main app uses cream and plum; the player and equalizer keep their cyan signal and coral actions in their own theme. You can see the distinction when moving from Explore to the sound controls. Instead of making every component look identical, each group keeps a recognisable visual purpose.

Then came another question: why should my preferred colour combination have to be everyone else's? [PR #75](https://github.com/ArceApps/RadioHub/pull/75) introduced two alternatives, Sage Green and Petrol Blue, while retaining the light, dark and system modes. That gives six effective combinations. They aren't six copies of every screen. The code selects a Material 3 scheme using two independent dimensions: palette and appearance mode.

```kotlin
internal fun paletteColorScheme(
    palette: RadioPalette,
    darkTheme: Boolean
): ColorScheme = when (palette) {
    RadioPalette.CREAM_PLUM -> if (darkTheme) DarkColorScheme else LightColorScheme
    RadioPalette.SAGE_GREEN -> if (darkTheme) SageDark else SageLight
    RadioPalette.PETROL_BLUE -> if (darkTheme) PetrolDark else PetrolLight
}
```

This excerpt from [Theme.kt](https://github.com/ArceApps/RadioHub/blob/main/app/src/main/java/com/arceapps/radiohub/ui/theme/Theme.kt) shows the important part: a screen doesn't have to decide for itself whether the green is dark enough at a given moment. It receives semantic colour roles from the Material scheme. The palette preference is saved in DataStore independently of the appearance mode. People who prefer the app to follow the system can still do so with their favourite palette. When they close RadioHub and reopen it, both choices must persist.

The work isn't done as soon as the screen looks nice in a screenshot. There are contrast and selection states to check, and playback controls must retain their meaning. I exercised the six combinations in the emulator and checked that Petrol Blue with dark mode survived closing and reopening the app. Automated preference-resolution tests cover the system mode as well. The local candidate validation passed 649 tests, with 14 skipped and no failures. A skipped test isn't a passing test.

## Eight languages, one catalogue

The redesign coincided with the language expansion in version 1.10.0: Simplified Chinese, Hindi, Russian, Brazilian Portuguese, German and French alongside Spanish and English. Android localisation has a less visible challenge than translating the words: some strings are contracts with Kotlin code or with services the app queries.

A format string that expects a number and a name, for example, cannot lose either placeholder during translation. Plurals need valid structures, and abbreviated weekday lists must retain seven entries. The initial review in [PR #70](https://github.com/ArceApps/RadioHub/pull/70) checked 335 keys per new language included at that stage. Another important distinction: the label for a music genre can be translated, but the identifier sent to the Radio Browser directory must retain its meaning. Localising a UI doesn't mean arbitrarily translating the provider's data.

The Spanish word for favourites occupies a different amount of space from its equivalent in German or Russian. Chinese may be significantly shorter, while Hindi typography can affect a row's height. Resource parity is therefore necessary but not sufficient. The complementary approach involves compilation, navigation and screenshots from the actual application. The eight languages supported inside the app and the two languages of the current Google Play screenshot gallery are separate inventories. A store listing isn't localised merely because an APK contains translated resources.

I also distinguish catalogue requests from playback. The community-run [Radio Browser](https://www.radio-browser.info/) directory makes thousands of stations discoverable, and RadioHub can try alternative addresses when they exist. That doesn't mean the app controls the schedule, connectivity or content of each station. The headline of more than 30,000 stations is a conservative catalogue threshold, not a promise that every entry broadcasts continuously.

## Real screenshots, designed without distorting the app

The previous listing showed an interface that no longer represented the product. To refresh it, I started with eight features: the catalogue, audio delay, equalizer, recordings, sleep timer and alarm, country browsing, favourites and custom stations, and the widget. Each headline needed to describe what was visible on screen, rather than replace it.

There's a difference between arranging a promotional composition and drawing an imaginary interface. The source screenshots came from a real emulator at 1080 × 2400. The output needed to fit a 1080 × 1920 gallery. Resize the source by eye on both axes and circles become ovals, making the phone look like something it isn't. Crop it indiscriminately and you lose the button you're supposed to be demonstrating. The gallery renderer requires identical horizontal and vertical scale factors. Paired compositions use two smaller screens with their aspect ratios intact. The widget piece uses a bounded crop of the home screen and an accompanying Settings screenshot.

The Spanish piece about falling asleep and waking up to the radio needed an additional readability pass. Its headline grew from 95 to 128 pixels while the remaining gallery images stayed exactly the same. That ability to adjust one piece instead of rebuilding the whole series is precisely what I wanted for future updates.

Another detail from that capture session: the stations and recordings in the screenshots were demonstration data. In the player, I checked a 3.0-second audio delay against a test source. On the installed widget I checked pausing playback, and in the alarm UI I configured and cancelled an alarm. These are concrete, reproducible results, but they don't establish that every real station works or that the alarm shown in the screenshot was triggered. Marketing shouldn't attribute outcomes to an image that didn't happen.

The new trailer's soundtrack was prepared without using a station's broadcast or samples from a commercial song. It's an original instrumental accompanying a thirty-second HyperFrames composition. The feature graphics are 1024 × 500 pixels, while the videos are 1920 × 1080 in Spanish and English. Their contrast and composition differ from the portrait listing images: a story can remain consistent without blindly recycling the same canvas.

Both videos are now available on the ArceApps channel: the [Spanish trailer](https://www.youtube.com/watch?v=9V2Zzz68cjE) and the [English trailer](https://www.youtube.com/watch?v=bJ5G59LYyHM). On 22 December I verified that both played without signing in. The two links and updated feature graphics were saved in the corresponding Play Console listing drafts, preserving all eight screenshots in each language. At that point the listing changes were still drafts: I preferred not to submit a new listing review while the 1.11.1 compatibility update was under review.

## A store listing that can be reviewed in Git

Galleries and release notes shouldn't live exclusively in someone's Downloads folder. If the player changes in a few months, the task shouldn't involve rebuilding every image in the store. I want to replace its screenshot, keep the background and still-accurate text, and know precisely which pieces changed.

[PR #76](https://github.com/ArceApps/RadioHub/pull/76) and the [#77 integration](https://github.com/ArceApps/RadioHub/pull/77) added a listing-preview workflow that is separate from releasing the Android app. The manifests preserve language, screenshot provenance, dimensions and each PNG's SHA-256 digest. A script prepares a package containing the ordered images, icon, listing copy and localised release notes. It checks field limits and generates a plan without using Play credentials or committing an edit.

This also makes it possible to reason about a limitation of Google's images API. Gallery order matters, but there's no direct operation that replaces the fifth position while leaving all the other positions as they were. In this release's simulation, the untouched prefix was preserved and only the managed suffix was planned for reattachment. The other images' bytes remained unchanged. There's an important distinction here: an offline simulation doesn't verify the account's real permissions and doesn't edit the store. Publishing an app bundle and applying the listing remain separate operations.

## A tag is not a casual suggestion to publish

RadioHub's release workflow was tightened to require a new semantic-version tag at the current tip of main. A normal commit must be mergeable and verifiable without sending anything to production. An old, moved or deleted tag, or one pointing at outdated source, must not do so either.

The workflow checks the source again before signing and again before uploading. It prepares the localised release notes, checks the metadata, and runs unit tests, compilation and Roborazzi before generating the app bundle. This repetition is deliberate: a test that passed on a different commit doesn't establish the properties of the signed artifact. Thirteen tests for the source contract and fourteen tests for the listing-preview flow cover different things.

Version 1.11.0 reached Google Play on December 21. But a valid signature, an accepted AAB and a green CI result are milestones distinct from an update being available to the public. That distinction became especially relevant with the fix that followed.

## Android 15: when the system bar stops being a margin

Google Play flagged edge-to-edge rendering and foreground services at boot in 1.11.0. Android 15 enforces edge-to-edge rendering for apps targeting SDK 35 and above. The available drawing area does not necessarily coincide with a safe place to put a button, particularly with three-button navigation or a physical display cutout.

Before changing the UI, the work involved matching the obfuscated symbols reported by Play against the mapping from a minified build of the exact 1.11.0 commit. The references to system bar colours and the legacy cutout mode came from AndroidX Activity's compatibility helper. Searching the code written for RadioHub was not enough: a dependency can introduce calls into the final artifact too.

[PR #80](https://github.com/ArceApps/RadioHub/pull/80) removes that legacy helper from the activity. For pre-Android 15 devices it retains compatible window setup. The light or dark appearance of system icons is handled through the insets controller, based on the theme the user selected. In Compose, controls account for bars and cutouts and the Scaffold content consumes its padding once. That avoids two opposite problems: navigation obscuring buttons or the content losing space because the same margin is applied twice.

The service-start warning was different. The mapping identified Play's symbol as a synthetic call used when publishing the playback notification. The boot receiver schedules future alarms through AlarmManager; it isn't a command to start radio playback at boot. I haven't assumed the warning is a false positive simply because I read the mapping. On an API 37 emulator, I tested a reboot with no alarm and one with a future alarm, checking that the audio service didn't start at boot. The later alarm trigger and snooze were tested as well. Other devices and Play's subsequent analysis remain separate checks.

On December 22, version 1.11.1 (111001) was submitted to production. On 22 December Play Console explicitly showed 1.11.1 under production review; the storefront still offered 1.11.0 at the latest public check. A build does not verify public availability, and Play's diagnostics cannot be declared resolved until the new version is assessed.

## What comes next

These three layers of work illustrate why the product isn't finished just because the design looks good. An identity has to reach the code, languages must reach real resources, marketing assets need versioned sources and releases need a workflow that delivers only the intended code.

There are improvements still to make: a complete version history within Settings, and additional translated store descriptions. I'm also investigating how to offer station schedules where reliable sources exist. The current directory doesn't provide that information by itself, so this is not an announced feature.

The goal is the same as it was at the beginning: for RadioHub to be the app you open when you want to listen to the radio, find what you're looking for, and then stop looking at the screen.

## References

- [RadioHub on ArceApps](/apps/radiohub/)
- [RadioHub on Google Play](https://play.google.com/store/apps/details?id=com.arceapps.radiohub)
- [Cancelling catalogue requests](/devlog/2026-12-03-radiohub-catalog-request-cancellation/)
- [Material Design 3 in Compose](https://developer.android.com/develop/ui/compose/designsystems/material3)
- [Window insets in Compose](https://developer.android.com/develop/ui/compose/system/insets)
- [Android 15 behaviour changes](https://developer.android.com/about/versions/15/behavior-changes-15)
- [Google Play preview asset guidelines](https://support.google.com/googleplay/android-developer/answer/9866151)
- [RadioHub 1.11.1 submission](https://github.com/ArceApps/RadioHub/actions/runs/50921844675)
