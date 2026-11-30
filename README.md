# YouTube Clone (Web App)

YouTube (dark UI) jaisa dikhne wala web app. Android app [New-pipe-youtube-clone-app-](https://github.com/mdamirhamza01234/New-pipe-youtube-clone-app-) ka same look aur feel, ab browser mein. Koi Google account / API key / build nahi chahiye, sirf static files hain.

## Features

- Home feed + category chips (NEET, Physics, Chemistry...), refresh, infinite scroll
- Search (suggestions, recent searches, YouTube link paste karo to seedha video khulta hai)
- Ad-free player: video seedha stream se chalta hai (quality picker, speed, fullscreen, autoplay next). Stream na mile to YouTube ka embedded player (usme ads aa sakte hain). Settings → Player se badal sakte ho
- Mini player (video minimize karo, browsing jaari rakho) aur swipe/back se minimize
- Description (clickable links + timestamps), comments, related videos, channel pages
- Subscriptions (local, bina login), History, Watch later, Liked videos
- Download links (jab API instance streams de)
- Shorts tab: YouTube jaisa full-screen vertical swipe feed, autoplay + loop, like/save/share
- Dark + light theme (phone ki setting ke hisaab se, Settings mein badal sakte ho)
- Phone mein "Add to Home screen" se app jaisa install hota hai (PWA)
- `?v=VIDEO_ID` wale links seedha video kholte hain

## Chalana

Static site hai, koi build nahi:

```bash
python3 -m http.server 8080   # phir http://localhost:8080 kholo
```

### GitHub Pages par deploy

Repo ke **Settings → Pages → Source: GitHub Actions** chuno. Uske baad har push par `.github/workflows/pages.yml` site deploy kar dega.

## Data kahan se aata hai

Browser se seedha YouTube ka data nahi milta (CORS), isliye videos ki list, comments aur channel info public **Piped** / **Invidious** API instances se aate hain. Kai instances ek saath try hote hain, jo pehle jawab de wahi use hota hai.

Agar koi instance band ho jaye ya list khaali aaye: **You → Settings** mein apna Piped/Invidious instance daalo. Default instances `js/api.js` ke upar `DEFAULT_PIPED` / `DEFAULT_INV` mein hain.

## Android app se farak

| Android app | Web app |
|---|---|
| NewPipeExtractor se direct data | Piped / Invidious public API |
| ExoPlayer, quality picker (144p to 1080p+) | YouTube embedded player (quality YouTube khud chunta hai) |
| Background play + notification | Browser par background play ki guarantee nahi |
| Download manager | Stream links (download dialog se) |

## Dhyan rakho

- Yeh YouTube ka official app/website nahi hai aur YouTube ke Terms of Service ke khilaaf ho sakta hai (NewPipe ki tarah).
- Public API instances kabhi bhi band ya slow ho sakte hain.

## Files

```
index.html            page shell
css/style.css         theme + layout (Android app ke colors)
js/store.js           localStorage: subs, history, watch later, liked, settings
js/api.js             Piped / Invidious data layer
js/ui.js              helpers + HTML templates
js/app.js             router, screens, player
sw.js                 offline app shell
manifest.webmanifest  PWA install
```
