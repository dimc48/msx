#!/usr/bin/env python3
"""
FootDroid / MSX Automated Stream Verifier & Self-Healing Updater
Performs deep HLS validation (recursive child playlists, loop detection,
actual .ts/.aac/.m4s segment download, strict SSL & CORS checks) and
automatically harvests fresh backup mirrors from public IPTV playlists.
Generates channels.json, sport.m3u8, start.json, default.json, menu.json, msx.json, start_local.json.
"""

import os
import io
import re
import time
import json
import ssl
import gzip
import datetime
import xml.etree.ElementTree as ET
import urllib.request
import concurrent.futures
from urllib.parse import urljoin

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DIR = os.path.dirname(SCRIPT_DIR)

# Contexts: strict for real browser HTTPS verification, relaxed for HTTP/Android checks
strict_ctx = ssl.create_default_context()
noverify_ctx = ssl.create_default_context()
noverify_ctx.check_hostname = False
noverify_ctx.verify_mode = ssl.CERT_NONE

CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
EXO_UA = 'ExoPlayerLib/2.18.1'

BROWSER_HEADERS = {
    'User-Agent': CHROME_UA,
    'Origin': 'https://dimc48.github.io',
    'Accept': '*/*'
}

# Verified candidate streams for all 22 sports channels
# HTTPS + CORS sources are prioritized first so both Android APK and Web/MSX/iPad work.
CHANNEL_CANDIDATES = {
    'ch-matchtv': {
        'name': 'Матч ТВ HD',
        'desc': 'Главный федеральный спортивный телеканал России',
        'logo': 'img/channels/match-tv.png',
        'match_terms': ['матч тв', 'матч!', 'match tv', 'match!'],
        'exclude_terms': ['премьер', 'premier', 'футбол', 'football', 'боец', 'boets', 'арена', 'arena', 'игра', 'igra', 'страна', 'strana', 'планета', 'planeta', 'ultra', 'ультра', 'match4'],
        'urls': [
            ('⚡ Сервер 1 (Официальный HTTPS)', 'https://bl.video.matchtv.ru/media/playlist/free_d46d0cf1712c0542ec7fd4f0808f600a_hd/17_89756005/1080/e6bef86de8a133cd7b27deb040758a00/4796141934.m3u8'),
            ('⚡ Сервер 2 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-d3098523a4409835/video.m3u8'),
            ('⚡ Сервер 3 (Direct HD)', 'http://178.134.1.158:8081/matchtv/index.m3u8'),
            ('⚡ Сервер 4 (Резерв HD)', 'http://31.131.141.195:8000/play/1030/index.m3u8'),
            ('⚡ Сервер 5 (Tuva HD)', 'http://tv.tuva.ru/machtv/index.m3u8'),
        ]
    },
    'ch-premier': {
        'name': 'Матч Премьер HD',
        'desc': 'Все матчи Российской Премьер-Лиги (РПЛ) и Кубка России',
        'logo': 'img/channels/match-premier.png',
        'match_terms': ['матч премьер', 'матч! премьер', 'match premier', 'match! premier', 'matchpremier'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-ee3651e1e7ce5cbf/video.m3u8'),
            ('⚡ Сервер 2 (Direct HD)', 'http://185.23.80.23:8080/MATCH_PREMIER/index.m3u8'),
            ('⚡ Сервер 3 (APK Native HD)', 'https://t5.ultrastream.vip/matchprem/index.m3u8'),
        ]
    },
    'ch-okko': {
        'name': 'Okko Спорт HD',
        'desc': 'Лига Чемпионов УЕФА, Лига Европы и еврокубки',
        'logo': 'img/channels/okko-sport.png',
        'match_terms': ['okko спорт', 'окко спорт', 'okko sport', 'okko прайм', 'okko prajm'],
        'exclude_terms': ['setanta'],
        'urls': [
            ('⚡ Сервер 1 (APK Native HD)', 'https://t6.ultrastream.vip/okkosport/index.m3u8'),
            ('⚡ Сервер 2 (Direct HD)', 'http://185.221.213.254:8080/Okko/tracks-v1a1/index.m3u8'),
        ]
    },
    'ch-futbol1': {
        'name': 'Матч! Футбол 1 HD',
        'desc': 'Флагманский европейский футбол и топ-чемпионаты',
        'logo': 'img/channels/match-futbol1.png',
        'match_terms': ['матч! футбол 1', 'матч футбол 1', 'match! football 1', 'match football 1', 'match! futbol 1'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Direct HD)', 'http://185.121.1.163:8083/FootballHD/index.m3u8'),
            ('⚡ Сервер 2 (APK Native HD)', 'https://t5.ultrastream.vip/m1_laliga/index.m3u8'),
        ]
    },
    'ch-futbol2': {
        'name': 'Матч! Футбол 2 HD',
        'desc': 'Испанская Ла Лига и матчи Кубка Короля',
        'logo': 'img/channels/match-futbol2.png',
        'match_terms': ['матч! футбол 2', 'матч футбол 2', 'match! football 2', 'match football 2', 'match! futbol 2'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (APK Native HD)', 'https://t5.ultrastream.vip/m2_laliga/index.m3u8'),
            ('⚡ Сервер 2 (Full HD 50 FPS)', 'http://31.148.5.241/Match_Football_2_HD/index.m3u8'),
        ]
    },
    'ch-futbol3': {
        'name': 'Матч! Футбол 3 HD',
        'desc': 'Немецкая Бундеслига и итальянская Серия А',
        'logo': 'img/channels/match-futbol3.png',
        'match_terms': ['матч! футбол 3', 'матч футбол 3', 'match! football 3', 'match football 3', 'match! futbol 3'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Full HD 50 FPS)', 'http://31.148.5.241/Match_Football_3_HD/index.m3u8'),
            ('⚡ Сервер 2 (Резерв HD)', 'http://185.57.68.33/110/index.m3u8'),
            ('⚡ Сервер 3 (Direct HD)', 'http://176.100.46.245:90/matchfootball3/index.m3u8'),
            ('⚡ Сервер 4 (TVDosug HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/48756/hlsx/pl.m3u8'),
        ]
    },
    'ch-setanta1': {
        'name': 'Setanta Sports 1 HD',
        'desc': 'АПЛ, Серия А, Формула 1 и мировые лиги',
        'logo': 'img/channels/setanta1.png',
        'match_terms': ['setanta sports 1', 'setanta 1', 'сетанта спорт 1', 'сетанта 1'],
        'exclude_terms': ['setanta 2', 'setanta 3', 'ukraine'],
        'urls': [
            ('⚡ Сервер 1 (Direct HD)', 'http://178.134.1.158:8081/setanta1/index.m3u8'),
            ('⚡ Сервер 2 (Cinerama HTTPS)', 'https://stream8.cinerama.uz/1263/index.m3u8'),
            ('⚡ Сервер 3 (Splay HD)', 'http://vod.splay.uz/live_splay/original/Setanta1HD/tracks-v1a1/mono.m3u8'),
        ]
    },
    'ch-setanta2': {
        'name': 'Setanta Sports 2 HD',
        'desc': 'Бундеслига, теннис ATP/WTA и евробаскетбол',
        'logo': 'img/channels/setanta2.png',
        'match_terms': ['setanta sports 2', 'setanta 2', 'setanta sports+', 'сетанта спорт 2', 'сетанта 2'],
        'exclude_terms': ['ukraine'],
        'urls': [
            ('⚡ Сервер 1 (Direct HD)', 'http://85.117.61.84/setanta2/index.m3u8'),
            ('⚡ Сервер 2 (Setanta 3 HD)', 'http://85.117.61.84/setanta3/index.m3u8'),
            ('⚡ Сервер 3 (Cinerama HTTPS)', 'https://stream8.cinerama.uz/1264/index.m3u8'),
        ]
    },
    'ch-bt5': {
        'name': 'Беларусь 5 HD',
        'desc': 'Главный спортивный телеканал Республики Беларусь',
        'logo': 'img/channels/belarus5.png',
        'match_terms': ['беларусь 5', 'belarus 5'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Белтелеком HTTPS)', 'https://edge55.dc.beltelecom.by/ngtrk/smil:belarus5.smil/playlist.m3u8'),
            ('⚡ Сервер 2 (Белтелеком Резерв HTTPS)', 'https://edge50.dc.beltelecom.by/ngtrk/_definst_/smil:belarus5.smil/index.m3u8'),
            ('⚡ Сервер 3 (TVDosug HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/82294/hlsx/pl.m3u8'),
        ]
    },
    'ch-wwe': {
        'name': 'WWE TV HD',
        'desc': 'WWE Network 24/7 - Raw, SmackDown, WrestleMania & NXT',
        'logo': 'img/channels/wwe.svg',
        'match_terms': ['wwe'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Full HD 1080p HTTPS)', 'https://aka-live1050.delivery.roku.com/34b065a4-682e-4e46-97f1-5c9a26aab12a/t2-origin/out/v1/live.m3u8'),
            ('⚡ Сервер 2 (HD 720p HTTPS)', 'https://aka-live1050.delivery.roku.com/34b065a4-682e-4e46-97f1-5c9a26aab12a/t2-origin/out/v1/live_720.m3u8'),
        ]
    },
    'ch-euro1': {
        'name': 'Eurosport 1 HD',
        'desc': 'Теннис, снукер, биатлон, автоспорт и мировые турниры',
        'logo': 'img/channels/eurosport1.png',
        'match_terms': ['eurosport 1', 'евроспорт 1'],
        'exclude_terms': ['polska', 'hungary', 'czech', 'romania', 'bulgaria', 'serbia', 'spain', 'portugal', 'germany', 'turkiye'],
        'urls': [
            ('⚡ Сервер 1 (HTTPS Full HD)', 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1/live.livx/playlist.m3u8'),
            ('⚡ Сервер 2 (Direct HD)', 'http://31.148.5.241/Eurosport_1_HD/index.m3u8'),
            ('⚡ Сервер 3 (Direct 141 HD)', 'http://141.94.193.53:80/Eurosport_1_HD/index.m3u8'),
            ('⚡ Сервер 4 (Direct 178 HD)', 'http://178.134.1.158:8081/eurosport/index.m3u8'),
        ]
    },
    'ch-euro2': {
        'name': 'Eurosport 2 HD',
        'desc': 'Зимние виды спорта, автогонки и мировые кубки',
        'logo': 'img/channels/eurosport2.png',
        'match_terms': ['eurosport 2', 'евроспорт 2'],
        'exclude_terms': ['polska', 'hungary', 'czech', 'romania', 'bulgaria', 'serbia', 'spain', 'portugal', 'germany', 'turkiye'],
        'urls': [
            ('⚡ Сервер 1 (HTTPS Full HD)', 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2/live.livx/playlist.m3u8'),
            ('⚡ Сервер 2 (Direct 141 HD)', 'http://141.94.193.53:80/Eurosport_2_HD/index.m3u8'),
            ('⚡ Сервер 3 (HTTPS Резерв)', 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2_en/live.livx/playlist.m3u8'),
        ]
    },
    'ch-khl': {
        'name': 'KHL Prime HD',
        'desc': 'Матчи Континентальной Хоккейной Лиги и Кубок Гагарина',
        'logo': 'img/channels/khl-prime.png',
        'match_terms': ['khl prime', 'кхл prime', 'кхл прайм', 'кхл khl', 'кхл тв', 'khl'],
        'exclude_terms': ['nhl', 'нхл'],
        'urls': [
            ('⚡ Сервер 1 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-e3d23fc7511b5fcd/video.m3u8'),
            ('⚡ Сервер 2 (OTCNet Hockey HTTPS)', 'https://live-3.otcnet.ru/hockey/index.m3u8'),
            ('⚡ Сервер 3 (Direct HD)', 'http://85.117.61.84/khl/index.m3u8'),
        ]
    },
    'ch-viju': {
        'name': 'viju+ Sport HD',
        'desc': 'Мировой баскетбол, хоккей и автогонки',
        'logo': 'img/channels/viju-sport.png',
        'match_terms': ['viju+ sport', 'viju sport', 'viasat sport'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Direct HD)', 'http://178.134.1.158:8081/viasatsport/index.m3u8'),
        ]
    },
    'ch-udar': {
        'name': 'Телеканал UDAR HD',
        'desc': 'Top Dog, Hardcore FC, кулачные бои и турниры MMA',
        'logo': 'img/channels/udar.svg',
        'match_terms': ['удар', 'udar'],
        'exclude_terms': ['муз', 'кино', 'фильм'],
        'urls': [
            ('⚡ Сервер 1 (Резерв HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/84449/hlsx/pl.m3u8'),
        ]
    },
    'ch-boxtv': {
        'name': 'Бокс ТВ HD',
        'desc': 'Мировой бокс, титульные бои и прямые включения',
        'logo': 'img/channels/boxtv.svg',
        'match_terms': ['бокс тв', 'бокс!', 'box tv'],
        'exclude_terms': ['juke', 'radio', 'music', 'film', 'movie', 'asian', 'fast', 'fightbox', 'cast'],
        'urls': [
            ('⚡ Сервер 1 (Резерв HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/11092/hlsx/pl.m3u8'),
        ]
    },
    'ch-mmatv': {
        'name': 'MMA-TV.com HD',
        'desc': 'Мировые турниры MMA и боевые единоборства',
        'logo': 'img/channels/mmatv.svg',
        'match_terms': ['mma-tv', 'mma tv', 'mma'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Sofast HTTPS)', 'https://streams2.sofast.tv/vglive-sk-462904/playlist.m3u8'),
            ('⚡ Сервер 2 (Cinerama HTTPS)', 'https://stream8.cinerama.uz/1226/index.m3u8'),
        ]
    },
    'ch-sportivny': {
        'name': 'Спортивный HD',
        'desc': 'Российские чемпионаты, автоспорт и единоборства',
        'logo': 'img/channels/sportivny.svg',
        'match_terms': ['спортивный', 'sportivny'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (OTCNet HTTPS 1080p)', 'https://live-3.otcnet.ru/sportivny/index.m3u8'),
        ]
    },
    'ch-boets': {
        'name': 'Матч! Боец HD',
        'desc': 'Единоборства, UFC, Bellator и бои в прямом эфире',
        'logo': 'img/channels/match-boets.png',
        'match_terms': ['матч! боец', 'матч боец', 'match! boets', 'match boets'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (APK Native HD)', 'https://t7.ultrastream.vip/mboyets/index.m3u8'),
        ]
    },
    'ch-strana': {
        'name': 'Матч! Страна HD',
        'desc': 'Российский спорт и региональные турниры',
        'logo': 'img/channels/match-strana.png',
        'match_terms': ['матч! страна', 'матч страна', 'match! strana', 'match strana'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-6db4f59c21aec361/video.m3u8'),
            ('⚡ Сервер 2 (TVDosug HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/26338/hlsx/pl.m3u8'),
        ]
    },
    'ch-igra': {
        'name': 'Матч! Игра HD',
        'desc': 'Игровые виды спорта, гандбол, волейбол и баскетбол',
        'logo': 'img/channels/match-igra.png',
        'match_terms': ['матч! игра', 'матч игра', 'match! igra', 'match igra'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-1bfac9df3d938c1f/video.m3u8'),
            ('⚡ Сервер 2 (TVDosug HD)', 'http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/47/hlsx/pl.m3u8'),
        ]
    },
    'ch-arena': {
        'name': 'Матч! Арена HD',
        'desc': 'Престижные мировые турниры по неигровым видам спорта',
        'logo': 'img/channels/match-arena.png',
        'match_terms': ['матч! арена', 'матч арена', 'match! arena', 'match arena'],
        'exclude_terms': [],
        'urls': [
            ('⚡ Сервер 1 (1080p 50 FPS)', 'http://31.148.5.241/kanal_3/index.m3u8'),
            ('⚡ Сервер 2 (Flussonic HTTPS)', 'https://flussonic.mkpnet.ru/tv-9dda1dd9d740a9a4/video.m3u8'),
        ]
    }
}

COMMUNITY_M3US = [
    'https://iptv.org.ua/iptv/sport.m3u',
    'https://raw.githubusercontent.com/ngrch/iptv/main/ru.m3u',
    'https://raw.githubusercontent.com/mellefresh13-tech/russian-iptv/main/playlist.m3u',
    'https://raw.githubusercontent.com/DenisMF/iptv/main/iptvrch.m3u',
    'https://raw.githubusercontent.com/andrey4100/iptv/main/playlist-working.m3u',
    'https://raw.githubusercontent.com/LsMacox/iptv/main/playlist-working.m3u',
    'https://raw.githubusercontent.com/substanc1/iptv-russia/main/streams/ru.m3u',
    'https://raw.githubusercontent.com/substanc1/iptv-russia/main/streams/ru_tvteleport.m3u',
    'https://iptv-org.github.io/iptv/countries/ru.m3u',
    'https://iptv-org.github.io/iptv/categories/sports.m3u',
    'https://iptv-org.github.io/iptv/languages/rus.m3u',
    'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
]

# APK-compatible ultrastream mirrors kept as native fallbacks
APK_ONLY_CANDIDATES = {
    'ch-okko': ('⚡ Сервер 4 (APK Native HD)', 'https://t6.ultrastream.vip/okkosport/index.m3u8'),
    'ch-futbol1': ('⚡ Сервер 3 (APK Native HD)', 'https://t5.ultrastream.vip/m1_laliga/index.m3u8'),
    'ch-futbol2': ('⚡ Сервер 2 (APK Native HD)', 'https://t5.ultrastream.vip/m2_laliga/index.m3u8'),
    'ch-futbol3': ('⚡ Сервер 4 (APK Native HD)', 'https://t5.ultrastream.vip/m3_laliga/index.m3u8'),
    'ch-setanta1': ('⚡ Сервер 4 (APK Native HD)', 'https://t5.ultrastream.vip/Setanta1_La_Liga/index.m3u8'),
    'ch-arena': ('⚡ Сервер 3 (APK Native HD)', 'https://t7.ultrastream.vip/marena/index.m3u8'),
    'ch-boets': ('⚡ Сервер 1 (APK Native HD)', 'https://t7.ultrastream.vip/mboyets/index.m3u8'),
}

# Verified HTTPS web-player fallbacks (used automatically when direct browser CORS .m3u8 is unavailable or stalls)
WEB_EMBED_FALLBACKS = {
    'ch-matchtv': [('⚡ Веб-поток (Резерв)', 'https://liveone.top/stream3/mtv.php')],
    'ch-premier': [('⚡ Веб-поток (Резерв)', 'https://liveone.top/stream3/mp.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/mp.php')],
    'ch-okko': [('⚡ Веб-поток (Основной)', 'https://liveone.top/stream3/okkosport.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/okkosport.php')],
    'ch-futbol1': [('⚡ Веб-поток (Основной)', 'https://liveone.top/stream3/m1.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/m1.php')],
    'ch-futbol2': [('⚡ Веб-поток (Основной)', 'https://liveone.top/stream3/m2.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/m2.php')],
    'ch-futbol3': [('⚡ Веб-поток (Основной)', 'https://liveone.top/stream3/m3.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/m3.php')],
    'ch-setanta1': [('⚡ Веб-поток (Резерв)', 'https://liveone.top/stream3/setanta1.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/setanta1.php')],
    'ch-setanta2': [('⚡ Веб-поток (Резерв)', 'https://liveone.top/stream3/setanta2.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/setanta2.php')],
    'ch-bt5': [('⚡ Веб-поток (P2P Резерв)', 'https://liveone.top/stream2/b5.php')],
    'ch-khl': [('⚡ Веб-поток (Резерв)', 'https://liveone.top/stream3/khl.php')],
    'ch-sportivny': [('⚡ Веб-поток (P2P Резерв)', 'https://liveone.top/stream2/starttv.php')],
    'ch-boets': [('⚡ Веб-поток (Основной)', 'https://liveone.top/stream3/mboyets.php'), ('⚡ Веб-поток 2 (P2P)', 'https://liveone.top/stream2/mboyets.php')],
}


def _read_body(url, timeout=5, use_strict_ssl=True, headers=None):
    ctx = strict_ctx if (use_strict_ssl and url.startswith('https://')) else noverify_ctx
    hdrs = headers or BROWSER_HEADERS
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        data = resp.read(65536)
        if data.startswith(b'\x1f\x8b'):
            try:
                data = gzip.decompress(data)
            except Exception:
                pass
        return resp.status, {k.lower(): v for k, v in resp.headers.items()}, data


def check_stream_deep(url, timeout=5):
    """
    Deep HLS validation:
    1. Verifies HTTP 200 and #EXTM3U.
    2. Follows master -> child playlists and rejects infinite loops (like dead Cinerama).
    3. Downloads first actual media segment (.ts/.aac/.m4s) to guarantee real live video.
    4. Tests browser CORS compatibility (Origin: https://dimc48.github.io) vs native-only HLS.
    """
    is_https = url.startswith('https://')
    if 'stream.mcquack.net' in url or 'stream8.cinerama.uz' in url:
        return False, False

    def _run_probe(hdrs_to_use):
        cur = url
        cors = ''
        for _ in range(4):
            status, hdrs, raw = _read_body(cur, timeout=timeout, use_strict_ssl=True, headers=hdrs_to_use)
            if status != 200:
                return False, False
            cors = cors or hdrs.get('access-control-allow-origin', '')
            text = raw.decode('utf-8', errors='replace')
            if '#EXTM3U' not in text:
                return False, False

            lines = [l.strip() for l in text.splitlines() if l.strip() and not l.startswith('#')]
            if not lines:
                return False, False

            nxt = urljoin(cur, lines[0])
            if '#EXT-X-STREAM-INF' in text:
                if nxt == cur or nxt.count('tracks-v1a1') > 1:
                    return False, False
                cur = nxt
                continue

            seg_ctx = strict_ctx if cur.startswith('https://') else noverify_ctx
            req_seg = urllib.request.Request(nxt, headers=hdrs_to_use)
            with urllib.request.urlopen(req_seg, timeout=timeout, context=seg_ctx) as rs:
                chunk = rs.read(2048)
                if rs.status in (200, 206) and len(chunk) >= 100:
                    browser_ready = is_https and bool(cors) and ('ultrastream.vip' not in url) and ('Origin' in hdrs_to_use)
                    return True, browser_ready
            return False, False
        return False, False

    if 'ultrastream.vip' in url:
        try:
            ok, _ = _run_probe({'User-Agent': EXO_UA, 'Referer': 'https://matchtvlive.com/', 'Origin': 'https://matchtvlive.com', 'Accept': '*/*'})
            return ok, False
        except Exception:
            return False, False

    try:
        ok, browser_ready = _run_probe(BROWSER_HEADERS)
        if ok:
            return True, browser_ready
    except Exception:
        pass

    # Fallback check without Origin header (for native Safari/iPad/SmartTV/Android HLS that don't send Origin)
    try:
        ok, _ = _run_probe({'User-Agent': CHROME_UA, 'Accept': '*/*'})
        if ok:
            return True, False
    except Exception:
        pass

    return False, False


def fetch_community_candidates():
    """Harvest additional live candidate URLs from open community IPTV playlists."""
    discovered = {k: [] for k in CHANNEL_CANDIDATES}

    def load_m3u(m3u_url):
        try:
            _, _, raw = _read_body(m3u_url, timeout=8, use_strict_ssl=False)
            return m3u_url, raw.decode('utf-8', errors='replace')
        except Exception:
            return m3u_url, ''

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        for m3u_url, content in ex.map(load_m3u, COMMUNITY_M3US):
            if not content:
                continue
            lines = content.splitlines()
            for i, line in enumerate(lines):
                if not line.startswith('#EXTINF'):
                    continue
                low = line.lower()
                stream_url = None
                for j in range(i + 1, min(i + 5, len(lines))):
                    cand = lines[j].strip()
                    if cand.startswith('#EXTINF'):
                        break
                    if cand.startswith('http'):
                        if 'stream.mcquack.net' not in cand:
                            stream_url = cand
                        break
                if not stream_url:
                    continue

                for ch_id, info in CHANNEL_CANDIDATES.items():
                    terms = info.get('match_terms', [])
                    excludes = info.get('exclude_terms', [])
                    if any(t in low for t in terms) and not any(ex_t in low for ex_t in excludes):
                        label = '⚡ Авто-зеркало HTTPS' if stream_url.startswith('https://') else '⚡ Авто-зеркало HD'
                        if not any(u == stream_url for _, u in discovered[ch_id]):
                            discovered[ch_id].append((label, stream_url))

    return discovered


def harvest_live_streams():
    """Verify candidate pools + community mirrors with deep segment checks."""
    print("=== [Stream Engine] Discovering and deep-verifying all channel streams ===")
    community = fetch_community_candidates()

    # Merge curated candidates + discovered community candidates (curated order preserved first)
    all_candidates = {}
    tasks = []
    for ch_id, ch_info in CHANNEL_CANDIDATES.items():
        merged = []
        seen_urls = set()
        extra = [APK_ONLY_CANDIDATES[ch_id]] if ch_id in APK_ONLY_CANDIDATES else []
        for name, url in ch_info['urls'] + community.get(ch_id, []) + extra:
            if url not in seen_urls:
                seen_urls.add(url)
                merged.append((name, url))
                tasks.append((ch_id, name, url))
        all_candidates[ch_id] = merged

    results = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as executor:
        future_to_task = {executor.submit(check_stream_deep, url, 6): (ch_id, name, url) for ch_id, name, url in tasks}
        for future in concurrent.futures.as_completed(future_to_task):
            ch_id, name, url = future_to_task[future]
            try:
                results[(ch_id, url)] = future.result()
            except Exception:
                results[(ch_id, url)] = (False, False)

    verified_channels = []
    for ch_id, ch_info in CHANNEL_CANDIDATES.items():
        https_browser = []
        http_streams = []
        https_native = []
        apk_streams = []
        for name, url in all_candidates[ch_id]:
            alive, browser_ready = results.get((ch_id, url), (False, False))
            if alive:
                entry = {'name': name, 'url': url}
                if 'ultrastream.vip' in url:
                    apk_streams.append(entry)
                elif browser_ready:
                    https_browser.append(entry)
                elif url.startswith('https://'):
                    https_native.append(entry)
                else:
                    http_streams.append(entry)
                print(f"  [LIVE] {ch_id} -> {name} ({'HTTPS+CORS' if browser_ready else ('HTTPS/Native' if url.startswith('https://') else 'HTTP/Native')}): {url}")
            else:
                print(f"  [DEAD] {ch_id} -> {name}: {url}")

        web_embeds = []
        for wname, wurl in WEB_EMBED_FALLBACKS.get(ch_id, []):
            try:
                req = urllib.request.Request(wurl, headers={'User-Agent': CHROME_UA, 'Referer': 'https://varline.store/'})
                with urllib.request.urlopen(req, timeout=5, context=noverify_ctx) as r:
                    xfo = (r.headers.get('X-Frame-Options') or '').upper()
                    if r.status == 200 and xfo != 'DENY':
                        web_embeds.append({'name': wname, 'url': wurl, 'isIframe': True})
            except Exception:
                pass

        # Rank: Browser HTTPS+CORS -> Direct HTTP -> HTTPS Native-only (Safari/iPad/APK) -> APK Native -> Web embeds
        streams = https_browser + http_streams + https_native + apk_streams + web_embeds

        if not streams:
            print(f"  [WARN] No CI-reachable stream for {ch_id}, keeping primary fallback.")
            streams = [{'name': ch_info['urls'][0][0], 'url': ch_info['urls'][0][1]}]

        verified_channels.append({
            'id': ch_id,
            'isChannel': True,
            'name': ch_info['name'],
            'logo': ch_info['logo'],
            'desc': ch_info['desc'],
            'quality': 'Full HD 1080p / 50 FPS',
            'streams': streams
        })

    return verified_channels


def update_channels_json(verified_channels):
    out_path = os.path.join(REPO_DIR, 'channels.json')
    data = {
        'version': '1.2.0',
        'updated_at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'channels': verified_channels
    }
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"Saved: {out_path}")


def update_m3u_playlist(verified_channels):
    out_path = os.path.join(REPO_DIR, 'sport.m3u8')
    lines = ['#EXTM3U', '#EXT-X-VERSION:3', '']
    for ch in verified_channels:
        primary = next((s for s in ch.get('streams', []) if not s.get('isIframe')), None)
        if primary:
            logo_url = f"https://dimc48.github.io/msx/{ch['logo']}"
            lines.append(f'#EXTINF:-1 tvg-id="{ch["id"]}" tvg-name="{ch["name"]}" tvg-logo="{logo_url}" group-title="Спорт HD",{ch["name"]}')
            lines.append(primary['url'])
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print(f"Saved: {out_path}")


TV_M3US = [
    'https://iptv.org.ua/iptv/iptv.m3u',
    'https://iptv.org.ua/iptv/kids.m3u',
    'https://raw.githubusercontent.com/andrey4100/iptv/main/playlist-working.m3u',
    'https://raw.githubusercontent.com/LsMacox/iptv/main/playlist-working.m3u',
    'https://raw.githubusercontent.com/DenisMF/iptv/main/iptvrch.m3u',
    'https://raw.githubusercontent.com/ngrch/iptv/main/ru.m3u',
    'https://iptv-org.github.io/iptv/countries/ru.m3u',
    'https://iptv-org.github.io/iptv/categories/sports.m3u',
    'https://iptv-org.github.io/iptv/languages/rus.m3u',
    'https://raw.githubusercontent.com/substanc1/iptv-russia/main/streams/ru.m3u',
    'https://raw.githubusercontent.com/substanc1/iptv-russia/main/streams/ru_tvteleport.m3u',
]

DYNAMIC_SERIAL_WATCHERS = [
    'солдат', 'глухар', 'симпсон', 'гриффин', 'футурам', 'сват', 'воронин',
    'интерны', 'универ', 'бригада', 'букины', 'мента', 'ментовск', 'папины доч',
    'кухня', 'след', 'физрук', 'мажор', 'невский', 'сашатаня', 'рик и морти',
    'южный парк', 'south park', 'ситком'
]

TV_CAT_META = [
    ('federal', 'Федеральные', 'Главные российские телеканалы', '#0284c7', 'live-tv'),
    ('series', 'Сериалы 24/7', 'Симпсоны, Гриффины, Сваты, Воронины, Невский и др.', '#ea580c', 'movie'),
    ('movies', 'Кино и кинозалы', 'Тематические кинозалы и фильмовые каналы Full HD', '#e11d48', 'theaters'),
    ('kids', 'Мультфильмы', 'Детские каналы и мультсериалы 24/7', '#f59e0b', 'child-care'),
    ('news', 'Новости', 'Информационные и деловые телеканалы', '#475569', 'public'),
    ('music', 'Музыка', 'Музыкальные клипы и концертные каналы', '#9333ea', 'music-note'),
    ('docs', 'Познавательные', 'Наука, природа, история, техника и путешествия', '#059669', 'explore'),
    ('entertainment', 'Развлекательные', 'Шоу, юмор, кулинария и досуг', '#db2777', 'star'),
    ('regional', 'Региональные', 'Региональные и городские телеканалы', '#0f766e', 'place'),
]


def norm_tv_title(s):
    s = (s or '').lower().replace('ё', 'е')
    s = re.sub(r'\(\s*[-+]\d+\s*\)', ' ', s)
    s = re.sub(r'\b(hd|uhd|4k|fhd|sd|\+0|\+2|\+4|\+7|orig|1080p|720p|576p|480p)\b', ' ', s)
    return re.sub(r'[^a-zа-я0-9]+', '', s)


def _parse_xmltv_ms(raw):
    dt = datetime.datetime.strptime(raw[:14], '%Y%m%d%H%M%S')
    tz_part = raw[15:].strip() if len(raw) > 15 else '+0300'
    sign = -1 if tz_part.startswith('-') else 1
    oh = int(tz_part[1:3]) if len(tz_part) >= 3 else 3
    om = int(tz_part[3:5]) if len(tz_part) >= 5 else 0
    offset = datetime.timedelta(minutes=sign * (oh * 60 + om))
    utc_dt = dt - offset
    return int(utc_dt.replace(tzinfo=datetime.timezone.utc).timestamp() * 1000)


def update_tv_epg(tv_cfg):
    """Fetch Teleguide + IPTVX XMLTV feeds and generate compact epg.json for Web/MSX."""
    epg_path = os.path.join(REPO_DIR, 'epg.json')
    if not tv_cfg or not tv_cfg.get('channels'):
        return {}

    now_ms = int(time.time() * 1000)
    win_start = now_ms - 2 * 3600 * 1000
    win_end = now_ms + 14 * 3600 * 1000

    def load_xmltv_source(url, id_field):
        by_id = {}
        by_alias = {}
        for ch in tv_cfg['channels']:
            eid = ch.get(id_field, '')
            if eid:
                by_id.setdefault(eid, set()).add(ch['id'])
            for al in ch.get('epgAliases', [ch['name']]):
                nk = norm_tv_title(al)
                if nk:
                    by_alias.setdefault(nk, set()).add(ch['id'])

        req = urllib.request.Request(url, headers={'User-Agent': CHROME_UA, 'Accept': '*/*'})
        with urllib.request.urlopen(req, timeout=30, context=noverify_ctx) as resp:
            raw = resp.read()
        xml_data = gzip.decompress(raw)
        xml_to_app = {}
        progs = {}
        for _, elem in ET.iterparse(io.BytesIO(xml_data), events=('end',)):
            if elem.tag == 'channel':
                xid = elem.get('id', '')
                dn = elem.findtext('display-name') or ''
                if xid in by_id:
                    xml_to_app.setdefault(xid, set()).update(by_id[xid])
                nk = norm_tv_title(dn)
                if nk in by_alias:
                    xml_to_app.setdefault(xid, set()).update(by_alias[nk])
                elem.clear()
            elif elem.tag == 'programme':
                ch = elem.get('channel', '')
                targets = xml_to_app.get(ch)
                if targets:
                    try:
                        s_ms = _parse_xmltv_ms(elem.get('start', ''))
                        e_ms = _parse_xmltv_ms(elem.get('stop', ''))
                    except Exception:
                        s_ms, e_ms = 0, 0
                    if e_ms > win_start and s_ms < win_end and e_ms > s_ms:
                        t = (elem.findtext('title') or '').strip()
                        d = (elem.findtext('desc') or '').strip()[:110]
                        if t:
                            obj = {'s': s_ms, 'e': e_ms, 't': t}
                            if d and d != t:
                                obj['d'] = d
                            for aid in targets:
                                lst = progs.setdefault(aid, [])
                                if len(lst) < 12:
                                    lst.append(obj)
                elem.clear()
        for aid in progs:
            progs[aid].sort(key=lambda x: x['s'])
        return progs

    merged = {}
    for label, url, field in [
        ('Teleguide', 'http://www.teleguide.info/download/new3/xmltv.xml.gz', 'tgId'),
        ('IPTVX', 'https://iptvx.one/epg/epg_lite.xml.gz', 'iptvxId'),
    ]:
        try:
            res = load_xmltv_source(url, field)
            added = 0
            for k, v in res.items():
                if k not in merged and v:
                    merged[k] = v
                    added += 1
            print(f"[EPG] {label}: parsed={len(res)}, added={added}, total={len(merged)}")
        except Exception as exc:
            print(f"[EPG] {label} skipped: {exc}")

    if merged:
        payload = {'updatedAt': now_ms, 'source': 'Teleguide + IPTVX', 'channels': merged}
        with open(epg_path, 'w', encoding='utf-8') as f:
            json.dump(payload, f, ensure_ascii=False)
        print(f"Saved EPG: {epg_path} ({len(merged)} channels)")
    elif os.path.exists(epg_path):
        try:
            merged = json.load(open(epg_path, 'r', encoding='utf-8')).get('channels', {})
        except Exception:
            pass
    return merged


def harvest_general_tv_live(tv_cfg):
    """Harvest fresh tokenised live.uspeh.my & GitHub M3U URLs for all 858+ TV channels."""
    live_path = os.path.join(REPO_DIR, 'tv_streams_live.json')
    if not tv_cfg or not tv_cfg.get('channels'):
        return {}, []

    lookup = {}
    for ch in tv_cfg['channels']:
        keys = {norm_tv_title(ch['name'])}
        for t in (ch.get('matchTerms') or []):
            keys.add(norm_tv_title(t))
        for t in (ch.get('epgAliases') or []):
            keys.add(norm_tv_title(t))
        for k in keys:
            if k and len(k) >= 2:
                lookup.setdefault(k, []).append(ch)

    def fetch_m3u(m3u_url):
        try:
            req = urllib.request.Request(m3u_url, headers={'User-Agent': CHROME_UA, 'Accept': '*/*'})
            with urllib.request.urlopen(req, timeout=12, context=noverify_ctx) as r:
                return m3u_url, r.read().decode('utf-8', errors='replace')
        except Exception:
            return m3u_url, ''

    fresh_map = {}
    extra_map = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        for _, text in ex.map(fetch_m3u, TV_M3US):
            if not text:
                continue
            lines = text.splitlines()
            for i, line in enumerate(lines):
                if not line.startswith('#EXTINF'):
                    continue
                low = line.lower()
                if any(x in low for x in ('18+', 'adult', 'xxx', 'радио', 'radio', 'веб-камера', 'webcam')):
                    continue
                if re.search(r'\(\+[1-9]\)|\(\s*-[1-9]\s*\)', low):
                    continue
                url = None
                for j in range(i + 1, min(i + 5, len(lines))):
                    cand = lines[j].strip()
                    if cand.startswith('#EXTINF'):
                        break
                    if cand.startswith('http'):
                        if 'stream.mcquack.net' not in cand and 'stream8.cinerama.uz' not in cand:
                            url = cand
                        break
                if not url:
                    continue

                comma_idx = line.rfind(',')
                raw_title = line[comma_idx + 1:].strip() if comma_idx >= 0 else ''
                raw_low = raw_title.lower()
                nk = norm_tv_title(raw_title)
                if not nk:
                    continue
                lm = re.search(r'tvg-logo="([^"]+)"', line, re.I)
                logo = lm.group(1).strip() if lm else ''

                if nk in lookup:
                    for ch in lookup[nk]:
                        arr = fresh_map.setdefault(ch['id'], [])
                        if not any(s['url'] == url for s in arr) and len(arr) < 5:
                            arr.append({'name': '⚡ Автопоток HTTPS' if url.startswith('https://') else '⚡ Автопоток HD', 'url': url})
                elif raw_title and 'iptv.org.ua' not in raw_low and 'веб-камера' not in raw_low and 'проспект' not in raw_low and any(w in raw_low for w in DYNAMIC_SERIAL_WATCHERS):
                    dyn_id = 'tv-dyn-' + nk[:24]
                    if dyn_id not in extra_map:
                        extra_map[dyn_id] = {
                            'id': dyn_id,
                            'name': raw_title,
                            'category': 'series',
                            'logo': logo,
                            'tgId': '',
                            'iptvxId': '',
                            'epgAliases': [raw_title],
                            'matchTerms': [raw_low],
                            'streams': [],
                        }
                    s_arr = extra_map[dyn_id]['streams']
                    if not any(s['url'] == url for s in s_arr) and len(s_arr) < 4:
                        s_arr.append({'name': '⚡ Автопоток HTTPS' if url.startswith('https://') else '⚡ Автопоток HD', 'url': url})

    # Prioritize HTTPS URLs first for Web/MSX compatibility
    for ch_id, arr in fresh_map.items():
        arr.sort(key=lambda s: 0 if s['url'].startswith('https://') else 1)

    extra_list = list(extra_map.values())
    payload = {
        'updatedAt': int(time.time() * 1000),
        'streams': fresh_map,
        'extraChannels': extra_list
    }
    with open(live_path, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False)
    print(f"Saved live TV stream overlay: {live_path} ({len(fresh_map)} matched, {len(extra_list)} extra serials)")
    return fresh_map, extra_list


def _format_msx_epg_lines(ch_id, default_sub, epg_progs):
    now_ms = int(time.time() * 1000)
    plist = epg_progs.get(ch_id) or []
    now_p = next((p for p in plist if p['s'] <= now_ms < p['e']), None)
    next_p = next((p for p in plist if p['s'] >= now_ms and p is not now_p), None)
    if not now_p and not next_p:
        return default_sub, 'Прямой эфир • Автообновление'
    headline = f"Сейчас: {now_p['t'][:44]}" if now_p else default_sub
    text = f"Далее: {next_p['t'][:48]}" if next_p else 'Прямой эфир • Телегид'
    return headline, text


def _build_msx_channel_pages(channels_list, default_sub, color, live_streams_map, epg_progs):
    pages = []
    per_page = 9  # 3 columns x 3 rows using 4,2 layout
    for start in range(0, len(channels_list), per_page):
        chunk = channels_list[start:start + per_page]
        items = []
        for idx, ch in enumerate(chunk):
            col = (idx % 3) * 4
            row = (idx // 3) * 2
            cands = live_streams_map.get(ch['id']) or ch.get('streams') or []
            # Prefer HTTPS first for iPad/Browser/MSX safety, fall back to first available
            https_stream = next((s for s in cands if s.get('url', '').startswith('https://')), None)
            best_stream = https_stream or (cands[0] if cands else None)
            if not best_stream:
                continue
            headline, text = _format_msx_epg_lines(ch['id'], default_sub, epg_progs)
            items.append({
                'type': 'default',
                'layout': f'{col},{row},4,2',
                'title': ch['name'],
                'headline': headline,
                'text': text,
                'image': ch.get('logo') or 'https://dimc48.github.io/msx/img/logo.png',
                'imageFiller': 'fit',
                'color': color,
                'action': f"[settings:validate_links:0|video:{best_stream['url']}]"
            })
        if items:
            pages.append({'items': items})
    return pages


def build_msx_tv_category_files(tv_cfg, live_streams_map, extra_channels, epg_progs):
    """Build native MSX category pages JSON files (msx_tv_<cat>.json) and return category tiles."""
    all_channels = list(extra_channels) + list(tv_cfg.get('channels') or [])
    cat_tiles = []
    series_pages = []
    for idx, (cid, title, desc, color, icon) in enumerate(TV_CAT_META):
        cat_channels = [c for c in all_channels if c.get('category') == cid]
        pages = _build_msx_channel_pages(cat_channels, title, color, live_streams_map, epg_progs)
        if cid == 'series':
            series_pages = pages
        out_name = f'msx_tv_{cid}.json'
        out_path = os.path.join(REPO_DIR, out_name)
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump({'type': 'pages', 'headline': f'{title} ({len(cat_channels)})', 'pages': pages}, f, ensure_ascii=False)

        col = (idx % 3) * 4
        row = (idx // 3) * 2
        cat_tiles.append({
            'type': 'default',
            'layout': f'{col},{row},4,2',
            'title': f'{title} ({len(cat_channels)})',
            'headline': 'Открыть категорию ТВ',
            'text': desc,
            'icon': icon,
            'color': color,
            'action': f'content:https://dimc48.github.io/msx/{out_name}'
        })
    print(f"Saved {len(cat_tiles)} native MSX TV category files (msx_tv_*.json)")
    return cat_tiles, series_pages


def update_msx_json_files(verified_channels, tv_cfg=None, live_streams_map=None, extra_channels=None, epg_progs=None):
    stream_map = {}
    for ch in verified_channels:
        primary = next((s for s in ch.get('streams', []) if not s.get('isIframe')), None)
        if primary:
            stream_map[ch['name']] = primary['url']

    start_json_path = os.path.join(REPO_DIR, 'start.json')
    if not os.path.exists(start_json_path):
        return

    with open(start_json_path, 'r', encoding='utf-8') as f:
        start_data = json.load(f)

    start_data['version'] = '1.6.0'
    live_streams_map = live_streams_map or {}
    extra_channels = extra_channels or []
    epg_progs = epg_progs or {}

    cat_tiles, series_pages = ([], [])
    if tv_cfg:
        cat_tiles, series_pages = build_msx_tv_category_files(tv_cfg, live_streams_map, extra_channels, epg_progs)

    apps_menu = None
    sport_menu = None
    service_menu = None
    for menu_item in start_data.get('menu', []):
        lbl = menu_item.get('label', '')
        if 'КИНО' in lbl:
            apps_menu = menu_item
            for page in menu_item.get('data', {}).get('pages', []):
                for item in page.get('items', []):
                    if item.get('title') == 'FootDroid Web':
                        item['text'] = '858+ ТВ каналов, Сериалы 24/7, Телегид и Спорт Full HD'
        elif 'СПОРТ' in lbl:
            sport_menu = menu_item
            for page in menu_item.get('data', {}).get('pages', []):
                for item in page.get('items', []):
                    title = item.get('title', '')
                    if title in stream_map:
                        item['action'] = f"[settings:validate_links:0|video:{stream_map[title]}]"
        elif 'СЕРВИС' in lbl:
            service_menu = menu_item

    new_menu = []
    if apps_menu:
        new_menu.append(apps_menu)
    if sport_menu:
        new_menu.append(sport_menu)
    if cat_tiles:
        new_menu.append({
            'label': 'ТВ КАНАЛЫ',
            'icon': 'tv',
            'data': {'pages': [{'items': cat_tiles}]}
        })
    if series_pages:
        new_menu.append({
            'label': 'СЕРИАЛЫ 24/7',
            'icon': 'movie',
            'data': {'pages': series_pages}
        })
    if service_menu:
        new_menu.append(service_menu)
    if new_menu:
        start_data['menu'] = new_menu

    for fname in ['start.json', 'default.json', 'menu.json', 'msx.json', 'start_local.json']:
        p = os.path.join(REPO_DIR, fname)
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(start_data, f, ensure_ascii=False, indent=2)
        print(f"Saved MSX file: {p}")


def main():
    verified_channels = harvest_live_streams()
    update_channels_json(verified_channels)
    update_m3u_playlist(verified_channels)

    tv_cfg = None
    tv_json_path = os.path.join(REPO_DIR, 'tv_channels.json')
    if os.path.exists(tv_json_path):
        try:
            with open(tv_json_path, 'r', encoding='utf-8') as f:
                tv_cfg = json.load(f)
        except Exception as exc:
            print(f"[TV] Failed loading tv_channels.json: {exc}")

    epg_progs = update_tv_epg(tv_cfg)
    live_streams_map, extra_channels = harvest_general_tv_live(tv_cfg)
    update_msx_json_files(verified_channels, tv_cfg, live_streams_map, extra_channels, epg_progs)
    print("=== [Stream Engine] Deep verification and update complete! ===")


if __name__ == '__main__':
    main()
