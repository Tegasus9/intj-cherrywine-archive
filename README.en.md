<div align="center">

# Cherrywine Archive

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

**INTJ Anime Heroines** · 12 characters · 135 viewing guide entries · 98 selected episodes · 16 endings

**[Visit the gallery](https://tegasus9.github.io/intj-cherrywine-archive/?lang=en)** · [Offline edition](dist/INTJ.html) · [Mobile](dist/mobile-en.png) · [Timeline](dist/timeline-en.png)

</div>

[![Cherrywine Archive featuring Homura Akemi and the character gallery](dist/preview-en.png)](https://tegasus9.github.io/intj-cherrywine-archive/?lang=en)

“Cherrywine” (樱桃酒) is our nickname for INTJ. Pick a portrait and revisit the choices made by Homura Akemi, Kurisu Makise and other anime heroines. Each profile links to the fan discussions behind its personality reading.

## Language and streaming

Use the header to change language and the **Streaming** menu inside a profile to change markets. On first visit we follow Chinese, English or Japanese browser settings, falling back to Chinese. Chinese defaults to mainland China, English and Japanese to international platforms. Your explicit market choice stays independent of language. No location permission is needed.

- [International](https://tegasus9.github.io/intj-cherrywine-archive/?lang=en&region=global) offers Crunchyroll and Netflix, plus Apple TV or Prime Video on selected entries.
- [Mainland China](https://tegasus9.github.io/intj-cherrywine-archive/?lang=en&region=cn) prioritizes Bilibili and offers Tencent Video search.
- **Watch** opens the episode directly. **Series** opens a title page for episode selection. Search and information links are labeled separately. Catalogs, cuts, page languages and subscriptions vary by territory. A search may have no matches.

**First watch?** Set your progress before filtering events. Endings and plot details start hidden. External sites, source files and issues may contain spoilers.

**Offline** · Use the footer download or select **Download raw file** on [INTJ.html](dist/INTJ.html). Open it in a browser. Text in all three languages, illustrations, banners and the title font are embedded. External links still require internet access.

<details>
<summary>All characters, titles and selected episodes</summary>

| Character | Title | Episodes |
| --- | --- | ---: |
| Homura Akemi | Puella Magi Madoka Magica | 7 |
| Kurisu Makise | STEINS;GATE | 13 |
| Yukino Yukinoshita | My Teen Romantic Comedy SNAFU | 9 |
| Kaguya Shinomiya | Kaguya-sama: Love Is War | 8 |
| Kyoko Kirigiri | Danganronpa: The Animation | 10 |
| Ai Haibara | Case Closed (Detective Conan) | 6 |
| Victorique de Blois | GOSICK | 5 |
| Elaina | Wandering Witch: The Journey of Elaina | 7 |
| Reina Kousaka | Sound! Euphonium | 8 |
| Motoko Kusanagi | Ghost in the Shell | 7 |
| Suzune Horikita | Classroom of the Elite | 8 |
| Shinobu Kocho | Demon Slayer: Kimetsu no Yaiba | 10 |

</details>

## Latest update

<!-- updates:start -->

### 2026-12-27 16:02:05 · Character matches and souvenir tickets

- Make 12 choices on opening night, meet your three closest matches and compare six traits. Just for fun.
- Get a ticket from the quiz or a profile. Scan the code to open the character’s online profile. Save a high-resolution PNG with an optional nickname and, for quiz tickets, an optional match percentage.

<!-- updates:end -->

[Full journal in Chinese](CHANGELOG.md)

## Following a story

Open **Watch order** for TV seasons, films, OVAs and specials. Dates are Japanese premieres or releases. Durations are approximate per episode or for the whole film. Some premieres and finales run longer. Recaps and recuts do not add TV seasons. Bonus shorts, crossovers and promos are selective.

1. In **Episodes**, select a number to reveal only that entry, including tags and sources. Streaming buttons leave the plot closed.
2. **Reveal up to…** includes earlier seasons in list order. Only selected episodes appear, so choose the last one you finished.
3. Event filters expose matching numbers, even with descriptions closed. Set progress first. No match only means the selection has no entry. Death refers to the featured character on that route. Unresolved fates have a separate tag. Sweet moments are fan interpretations.
4. **Reveal up to…** saves the selected episode. You can also tap a bookmark beside an episode to save your place without opening it. Each character has one bookmark. Tap it again to remove it. **Hide all** resets the current view and filters but keeps your bookmark. Changing tabs or characters or closing the profile hides spoilers. Endings open individually.
5. Conan uses Japanese numbering. Kaguya S3 uses the 13-episode cut. Motoko’s timeline follows S.A.C. S1, separate from the 1995 film.

## Browsing

Open **Character match** below the spotlight. Make 12 spoiler-free choices while planning an evening exhibition. Select any of your top three matches to compare six traits and see how scoring works. The quiz reflects our interpretation and is just for fun. You can resume on the same page until you reload.

Get a souvenir ticket from the results and choose whether to print your match percentage. You can also skip the quiz and get a ticket from any profile. Leave the nickname blank to stay anonymous. Save a 1080 × 1620 PNG even offline. Answers and nicknames stay on the page. The QR code links only to the public profile, which requires internet access.

Choose a spotlight portrait or swipe the banner on mobile. In Coming soon, portraits open profiles and trailer links open videos. The link icon by a title copies the current section, such as [Homura’s episodes](https://tegasus9.github.io/intj-cherrywine-archive/?lang=en#profile/homura/episodes). Links include language and streaming region. Bookmarks and open spoilers stay private. Back takes you to the list you came from.

Bookmarks stay in this browser. **Go to bookmark** or the shortcut in Favorites takes you to the episode number with the story still hidden.

Browse by anime premiere year, which can precede a character’s debut. Press `/` to search names, aliases, titles or voice actors across languages. Enter opens the first match, arrows browse, Esc closes. Favorites are saved in this browser and may be lost when clearing site data, moving files or changing devices.

## Contributing

[Suggest a character](https://github.com/Tegasus9/intj-cherrywine-archive/issues/new?template=character.md) or [correct an entry](https://github.com/Tegasus9/intj-cherrywine-archive/issues/new?template=correction.md). Keep titles spoiler-free, put story details in the collapsible section and provide a source.

### Local preview and new profiles

Open [index.html](index.html) directly. Building requires Node.js with no extra packages.

To refresh screenshots in all three languages, run [`node scripts/previews.mjs`](scripts/previews.mjs) with Playwright and Chromium installed. Add `--edge` to use a local Edge installation. The script captures the desktop and mobile home pages and a spoiler-free timeline with the browser offline.

1. Add a unique ID to [characters.js](characters.js), a profile, personality source, genres from [gallery.js](gallery.js), watch links and endings as version, text and source URL.
2. Under the same ID in [episodes.js](episodes.js), fill guides and chronological story groups. Each episode has a number, space-separated tags, heading, summary and optional source overriding the season source. Use Bilibili season or episode numbers, Crunchyroll video IDs or full URLs. For split episodes link the first part and set platformNumbers.
3. Add a 4:5 portrait at `assets/id.webp`. Features need two lines and a 3:1 `hero-id.webp` with the subject on the right. Add regional destinations in [locale.js](locale.js) and Chinese keys with English and Japanese values in [translations.js](translations.js).
4. Prepend updates in [updates.json](updates.json) with Beijing date and time to the second. Use `"audience": "developer"` for maintenance. Only the latest visitor entry appears here.
5. Run `node build.mjs` after changes. Commit generated files including [version.json](version.json). Resource hashes refresh changed files. The online page reloads once for a new version, preserving query and section, and remains usable if checks fail. Local copies skip checks. Verify portraits and spoiler controls offline.

## Sources

Version references · [STEINS;GATE](https://steinsgate0-anime.com/product/bd_dvd/) · [My Teen Romantic Comedy SNAFU](https://oregairu.mages.co.jp/) · [Kaguya-sama: Love Is War](https://kaguya.love/news/?id=56301) · [Sound! Euphonium](https://tv.anime-eupho.com/story/ex/) · [Case Closed (Detective Conan)](https://www.detectiveconanworld.com/wiki/Movies) · [Ghost in the Shell](https://theghostintheshell.jp/streaming) · [Demon Slayer: Kimetsu no Yaiba](https://kimetsu.com/anime/kimetsutheater/)

Cast and profiles · [Puella Magi Madoka Magica](https://www.madoka-magica.com/tv/youtube-streaming/character/) · [STEINS;GATE](https://steinsgate.jp/sgflash.html) · [My Teen Romantic Comedy SNAFU](https://www.tbs.co.jp/anime/oregairu/character/chara02.html) · [Kaguya-sama: Love Is War](https://kaguya.love/1st/character/) · [Danganronpa: The Animation](https://www.nbcuni.co.jp/rondorobe/anime/danganronpa/contents/hp0011/index00220004.html) · [Case Closed (Detective Conan)](https://www.ytv.co.jp/conan/character/haibara/) · [GOSICK](https://mhasac.static.jp/voice/prg/0699.htm) · [Wandering Witch: The Journey of Elaina](https://www.youtube.com/watch?v=3zStBd6qVbw) · [Sound! Euphonium](https://movie3.anime-eupho.com/character/) · [Ghost in the Shell](https://www.bnfw.co.jp/eye/works/809/) · [Classroom of the Elite](https://you-zitsu.com/1st/character/) · [Demon Slayer: Kimetsu no Yaiba](https://kimetsu.com/anime/mugenjyohen_movie/character/)

The footer groups personality discussions by source. Each reading, episode and ending links to its references. Related directories · [Personality Database](https://www.personality-database.com/type/15/intj-anime-characters) · [AniBase](https://anibase.net/zh-hans/character/mw0Yn/%E7%89%A7%E6%BF%91%E7%BA%A2%E8%8E%89%E6%A0%96)

## License

Copyright © 2026 Tegasus9 · [GPL-3.0-only](LICENSE)

The offline file includes source and license. Character designs reference official anime and game artwork. Five portraits were redrawn using AI. All three spotlight scenes were generated or redrawn using AI. Rights to characters and originals remain with their owners. [Artwork sources and files](artwork.md) · [Noto Serif SC](https://fonts.google.com/specimen/Noto+Serif+SC) · [OFL](assets/OFL.txt)
