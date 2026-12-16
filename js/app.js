// FootDroid TV - Production Leanback Application Logic
(function () {
    'use strict';

    // Compatibility Polyfills for Older Smart TVs (Samsung Tizen 3-5, LG webOS 3-4, Chromium 47+)
    if (!String.prototype.padStart) {
        String.prototype.padStart = function (targetLength, padString) {
            targetLength = targetLength >> 0;
            padString = String(typeof padString !== 'undefined' ? padString : ' ');
            if (this.length > targetLength) return String(this);
            targetLength = targetLength - this.length;
            if (targetLength > padString.length) {
                padString += padString.repeat(targetLength / padString.length);
            }
            return padString.slice(0, targetLength) + String(this);
        };
    }
    if (!String.prototype.padEnd) {
        String.prototype.padEnd = function (targetLength, padString) {
            targetLength = targetLength >> 0;
            padString = String(typeof padString !== 'undefined' ? padString : ' ');
            if (this.length > targetLength) return String(this);
            targetLength = targetLength - this.length;
            if (targetLength > padString.length) {
                padString += padString.repeat(targetLength / padString.length);
            }
            return String(this) + padString.slice(0, targetLength);
        };
    }
    if (!Object.values) {
        Object.values = function (obj) {
            return Object.keys(obj || {}).map(function (k) { return obj[k]; });
        };
    }
    if (!Object.entries) {
        Object.entries = function (obj) {
            return Object.keys(obj || {}).map(function (k) { return [k, obj[k]]; });
        };
    }

    // Safe timeout-enabled fetch function that never crashes on older JS engines
    function fetchWithTimeout(url, options, timeoutMs) {
        options = options || {};
        timeoutMs = timeoutMs || 5000;
        if (typeof AbortController !== 'undefined') {
            var controller = new AbortController();
            var timer = setTimeout(function () {
                try { controller.abort(); } catch (_) {}
            }, timeoutMs);
            var fetchOptions = Object.assign({}, options, { signal: controller.signal });
            return fetch(url, fetchOptions).then(function (res) {
                clearTimeout(timer);
                return res;
            }, function (err) {
                clearTimeout(timer);
                throw err;
            });
        }
        return fetch(url, options);
    }

    // 1. Static Sports TV Channels (24/7 Verified IPTV Streams - Auto-refreshed via channels.json)
    let tvChannels = [
        {
                "id": "ch-matchtv",
                "isChannel": true,
                "name": "Матч ТВ HD",
                "logo": "img/channels/match-tv.png",
                "desc": "Главный федеральный спортивный телеканал России",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Официальный HTTPS)",
                                "url": "https://bl.video.matchtv.ru/media/playlist/free_d46d0cf1712c0542ec7fd4f0808f600a_hd/17_89756005/1080/e6bef86de8a133cd7b27deb040758a00/4796141934.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-d3098523a4409835/video.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 3 (Direct HD)",
                                "url": "http://178.134.1.158:8081/matchtv/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-premier",
                "isChannel": true,
                "name": "Матч Премьер HD",
                "logo": "img/channels/match-premier.png",
                "desc": "Все матчи Российской Премьер-Лиги (РПЛ) и Кубка России",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-ee3651e1e7ce5cbf/video.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Direct HD)",
                                "url": "http://185.23.80.23:8080/MATCH_PREMIER/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-okko",
                "isChannel": true,
                "name": "Okko Спорт HD",
                "logo": "img/channels/okko-sport.png",
                "desc": "Лига Чемпионов УЕФА, Лига Европы и еврокубки",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (APK Native HD)",
                                "url": "https://t6.ultrastream.vip/okkosport/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Веб / VK)",
                                "url": "https://liveone.top/stream3/okkosport.php",
                                "isIframe": true
                        }
                ]
        },
        {
                "id": "ch-futbol1",
                "isChannel": true,
                "name": "Матч! Футбол 1 HD",
                "logo": "img/channels/match-futbol1.png",
                "desc": "Флагманский европейский футбол и топ-чемпионаты",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Direct HD)",
                                "url": "http://185.121.1.163:8083/FootballHD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (APK Native HD)",
                                "url": "https://t5.ultrastream.vip/m1_laliga/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-futbol2",
                "isChannel": true,
                "name": "Матч! Футбол 2 HD",
                "logo": "img/channels/match-futbol2.png",
                "desc": "Испанская Ла Лига и матчи Кубка Короля",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Full HD 50 FPS)",
                                "url": "http://31.148.5.241/Match_Football_2_HD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (TVDosug HD)",
                                "url": "http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/35647/hlsx/pl.m3u8"
                        }
                ]
        },
        {
                "id": "ch-futbol3",
                "isChannel": true,
                "name": "Матч! Футбол 3 HD",
                "logo": "img/channels/match-futbol3.png",
                "desc": "Немецкая Бундеслига и итальянская Серия А",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Full HD 50 FPS)",
                                "url": "http://31.148.5.241/Match_Football_3_HD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Резерв HD)",
                                "url": "http://185.57.68.33/110/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 3 (Direct HD)",
                                "url": "http://176.100.46.245:90/matchfootball3/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-setanta1",
                "isChannel": true,
                "name": "Setanta Sports 1 HD",
                "logo": "img/channels/setanta1.png",
                "desc": "АПЛ, Серия А, Формула 1 и мировые лиги",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Direct HD)",
                                "url": "http://178.134.1.158:8081/setanta1/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (APK Native HD)",
                                "url": "https://t5.ultrastream.vip/Setanta1_La_Liga/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-setanta2",
                "isChannel": true,
                "name": "Setanta Sports 2 HD",
                "logo": "img/channels/setanta2.png",
                "desc": "Бундеслига, теннис ATP/WTA и евробаскетбол",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Direct HD)",
                                "url": "http://85.117.61.84/setanta2/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Setanta 3 HD)",
                                "url": "http://85.117.61.84/setanta3/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-bt5",
                "isChannel": true,
                "name": "Беларусь 5 HD",
                "logo": "img/channels/belarus5.png",
                "desc": "Главный спортивный телеканал Республики Беларусь",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Белтелеком HTTPS)",
                                "url": "https://edge55.dc.beltelecom.by/ngtrk/smil:belarus5.smil/playlist.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Белтелеком Резерв HTTPS)",
                                "url": "https://edge50.dc.beltelecom.by/ngtrk/_definst_/smil:belarus5.smil/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-wwe",
                "isChannel": true,
                "name": "WWE TV HD",
                "logo": "img/channels/wwe.svg",
                "desc": "WWE Network 24/7 - Raw, SmackDown, WrestleMania & NXT",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Full HD 1080p HTTPS)",
                                "url": "https://aka-live1050.delivery.roku.com/34b065a4-682e-4e46-97f1-5c9a26aab12a/t2-origin/out/v1/live.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (HD 720p HTTPS)",
                                "url": "https://aka-live1050.delivery.roku.com/34b065a4-682e-4e46-97f1-5c9a26aab12a/t2-origin/out/v1/live_720.m3u8"
                        }
                ]
        },
        {
                "id": "ch-euro1",
                "isChannel": true,
                "name": "Eurosport 1 HD",
                "logo": "img/channels/eurosport1.png",
                "desc": "Теннис, снукер, биатлон, автоспорт и мировые турниры",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (HTTPS Full HD)",
                                "url": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1/live.livx/playlist.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Direct HD)",
                                "url": "http://31.148.5.241/Eurosport_1_HD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 3 (Direct 141 HD)",
                                "url": "http://141.94.193.53:80/Eurosport_1_HD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 4 (Direct 178 HD)",
                                "url": "http://178.134.1.158:8081/eurosport/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-euro2",
                "isChannel": true,
                "name": "Eurosport 2 HD",
                "logo": "img/channels/eurosport2.png",
                "desc": "Зимние виды спорта, автогонки и мировые кубки",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (HTTPS Full HD)",
                                "url": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2/live.livx/playlist.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Direct 141 HD)",
                                "url": "http://141.94.193.53:80/Eurosport_2_HD/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 3 (HTTPS Резерв)",
                                "url": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2_en/live.livx/playlist.m3u8"
                        }
                ]
        },
        {
                "id": "ch-khl",
                "isChannel": true,
                "name": "KHL Prime HD",
                "logo": "img/channels/khl-prime.png",
                "desc": "Матчи Континентальной Хоккейной Лиги и Кубок Гагарина",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-e3d23fc7511b5fcd/video.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (OTCNet Hockey HTTPS)",
                                "url": "https://live-3.otcnet.ru/hockey/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-viju",
                "isChannel": true,
                "name": "viju+ Sport HD",
                "logo": "img/channels/viju-sport.png",
                "desc": "Мировой баскетбол, хоккей и автогонки",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Резерв HD)",
                                "url": "http://178.134.1.158:8081/viasatsport/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-udar",
                "isChannel": true,
                "name": "Телеканал UDAR HD",
                "logo": "img/channels/udar.svg",
                "desc": "Top Dog, Hardcore FC, кулачные бои и турниры MMA",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (TVDosug 1080p)",
                                "url": "http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/84449/hlsx/pl.m3u8"
                        }
                ]
        },
        {
                "id": "ch-boxtv",
                "isChannel": true,
                "name": "Бокс ТВ HD",
                "logo": "img/channels/boxtv.svg",
                "desc": "Мировой бокс, титульные бои и прямые включения",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (TVDosug HD)",
                                "url": "http://rr2.tvdosug.net/~201af66d572197816b137775813348e2276/11092/hlsx/pl.m3u8"
                        }
                ]
        },
        {
                "id": "ch-mmatv",
                "isChannel": true,
                "name": "MMA-TV.com HD",
                "logo": "img/channels/mmatv.svg",
                "desc": "Мировые турниры MMA и боевые единоборства",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Sofast HTTPS)",
                                "url": "https://streams2.sofast.tv/vglive-sk-462904/playlist.m3u8"
                        }
                ]
        },
        {
                "id": "ch-sportivny",
                "isChannel": true,
                "name": "Спортивный HD",
                "logo": "img/channels/sportivny.svg",
                "desc": "Российские чемпионаты, автоспорт и единоборства",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (OTCNet HTTPS 1080p)",
                                "url": "https://live-3.otcnet.ru/sportivny/index.m3u8"
                        }
                ]
        },
        {
                "id": "ch-boets",
                "isChannel": true,
                "name": "Матч! Боец HD",
                "logo": "img/channels/match-boets.png",
                "desc": "Единоборства, UFC, Bellator и бои в прямом эфире",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (APK Native HD)",
                                "url": "https://t7.ultrastream.vip/mboyets/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (Веб / VK)",
                                "url": "https://liveone.top/stream3/mboyets.php",
                                "isIframe": true
                        }
                ]
        },
        {
                "id": "ch-strana",
                "isChannel": true,
                "name": "Матч! Страна HD",
                "logo": "img/channels/match-strana.png",
                "desc": "Российский спорт и региональные турниры",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-6db4f59c21aec361/video.m3u8"
                        }
                ]
        },
        {
                "id": "ch-igra",
                "isChannel": true,
                "name": "Матч! Игра HD",
                "logo": "img/channels/match-igra.png",
                "desc": "Игровые виды спорта, гандбол, волейбол и баскетбол",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-1bfac9df3d938c1f/video.m3u8"
                        }
                ]
        },
        {
                "id": "ch-arena",
                "isChannel": true,
                "name": "Матч! Арена HD",
                "logo": "img/channels/match-arena.png",
                "desc": "Престижные мировые турниры по неигровым видам спорта",
                "quality": "Full HD 1080p / 50 FPS",
                "streams": [
                        {
                                "name": "⚡ Сервер 1 (Flussonic HTTPS)",
                                "url": "https://flussonic.mkpnet.ru/tv-9dda1dd9d740a9a4/video.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 2 (1080p 50 FPS)",
                                "url": "http://31.148.5.241/kanal_3/index.m3u8"
                        },
                        {
                                "name": "⚡ Сервер 3 (APK Native HD)",
                                "url": "https://t7.ultrastream.vip/marena/index.m3u8"
                        }
                ]
        }
];

    // Club & league emblem mapping for professional presentation
    const logoMap = {
        'зенит': 'https://s5o.ru/storage/simple/ru/edt/70/46/64/79/ruebe75dffc32.png',
        'спартак': 'https://s5o.ru/storage/simple/ru/edt/91/97/34/00/rue9b84b553e1.png',
        'цска': 'https://s5o.ru/storage/simple/ru/edt/16/09/84/38/rue766a27e7f7.png',
        'локомотив': 'https://s5o.ru/storage/simple/ru/edt/08/96/63/12/rue526baee7a1.png',
        'динамо москва': 'https://s5o.ru/storage/simple/ru/edt/53/78/39/39/ruef7da78aa74.png',
        'краснодар': 'https://s5o.ru/storage/simple/ru/edt/24/76/85/55/rue09d5be380a.png',
        'ростов': 'https://s5o.ru/storage/simple/ru/edt/70/36/53/88/ruee18375e011.png',
        'рубин': 'https://s5o.ru/storage/simple/ru/edt/66/42/11/49/rue0668981442.png',
        'крылья советов': 'https://s5o.ru/storage/simple/ru/edt/36/43/89/34/rue9f96b99614.png',
        'пари нн': 'https://s5o.ru/storage/simple/ru/edt/45/64/34/95/ruef2bb609b1f.png',
        'ахмат': 'https://s5o.ru/storage/simple/ru/edt/95/43/86/55/rue9da59828aa.png',
        'оренбург': 'https://s5o.ru/storage/simple/ru/edt/89/88/06/71/rue284a96b797.png',
        'факел': 'https://s5o.ru/storage/simple/ru/edt/50/33/82/30/rue227ff8ff89.png',
        'сочи': 'https://s5o.ru/storage/simple/ru/edt/68/72/74/61/ruec65089cfa6.png',
        'балтика': 'https://s5o.ru/storage/simple/ru/edt/72/49/71/61/rue7f564757c9.png',
        'химки': 'https://s5o.ru/storage/simple/ru/edt/97/80/74/19/ruefe9fc40fca.png',
        'акрон': 'https://s5o.ru/storage/simple/ru/edt/73/19/33/85/rue7215c0e1ca.png',
        'динамо махачкала': 'https://s5o.ru/storage/simple/ru/edt/03/32/38/49/ruea217688358.png',

        'реал мадрид': 'https://s5o.ru/storage/simple/ru/edt/87/48/40/85/rue9541a54728.png',
        'барселона': 'https://s5o.ru/storage/simple/ru/edt/68/73/06/33/rue2a188fba75.png',
        'атлетико': 'https://s5o.ru/storage/simple/ru/edt/04/81/86/67/rue9e94326f59.png',
        'манчестер сити': 'https://s5o.ru/storage/simple/ru/edt/73/77/43/99/rueee5c5cf14e.png',
        'ливерпуль': 'https://s5o.ru/storage/simple/ru/edt/68/56/65/28/ruef068739958.png',
        'арсенал': 'https://s5o.ru/storage/simple/ru/edt/45/38/53/98/ruec23cb23c04.png',
        'манчестер юнайтед': 'https://s5o.ru/storage/simple/ru/edt/43/16/09/25/ruef43a57e3f8.png',
        'челси': 'https://s5o.ru/storage/simple/ru/edt/97/77/65/56/rue3f59fafe96.png',
        'тоттенхэм': 'https://s5o.ru/storage/simple/ru/edt/16/94/28/69/rue97a149179d.png',
        'бавария': 'https://s5o.ru/storage/simple/ru/edt/92/79/11/48/rue766a27e7f7.png',
        'боруссия д': 'https://s5o.ru/storage/simple/ru/edt/41/50/23/12/rue526baee7a1.png',
        'байер': 'https://s5o.ru/storage/simple/ru/edt/93/46/78/47/rue0842db13fb.png',
        'интер': 'https://s5o.ru/storage/simple/ru/edt/02/89/36/41/rue284a96b797.png',
        'ювентус': 'https://s5o.ru/storage/simple/ru/edt/56/61/89/95/ruea1e0589a59.png',
        'милан': 'https://s5o.ru/storage/simple/ru/edt/69/96/12/82/ruec23cb23c04.png',
        'наполи': 'https://s5o.ru/storage/simple/ru/edt/57/46/09/16/rue7f564757c9.png',
        'псж': 'https://s5o.ru/storage/simple/ru/edt/45/77/89/62/rue53bb990818.png'
    };

    function getTeamLogo(teamName) {
        if (!teamName) return '';
        const lower = teamName.toLowerCase();
        for (const [key, url] of Object.entries(logoMap)) {
            if (lower.includes(key)) return url;
        }
        return '';
    }

    // Tournament Classification by Country and Championship
    function classifyTournament(leagueTitle, homeName, awayName) {
        const l = (leagueTitle || '').toLowerCase();
        const text = ((leagueTitle || '') + ' ' + (homeName || '') + ' ' + (awayName || '')).toLowerCase();

        // 1. European competitions (Лига Чемпионов УЕФА, Лига Европы, Лига Конференций, Юношеская лига УЕФА)
        if (l.includes('лига чемпион') || l.includes('лига европ') || l.includes('лига конференц') || 
            l.includes('юношеская лига') || l.includes('uefa') || l.includes('уефа') || 
            text.includes('champions league') || text.includes('europa league')) {
            return {
                groupKey: 'uefa',
                groupTitle: '🇪🇺 ЕВРОКУБКИ (ЛИГА ЧЕМПИОНОВ, ЛЕ, ЛК)',
                badge: 'ЕВРОКУБКИ',
                order: 1
            };
        }

        // 2. Russia (РПЛ, Кубок России, Первая Лига)
        if (l.includes('росси') || l.includes('рпл') || text.includes('зенит') || text.includes('спартак') || 
            text.includes('цска') || text.includes('локомотив') || text.includes('краснодар') || 
            text.includes('динамо м') || text.includes('рубин') || text.includes('акрон') || 
            text.includes('ростов') || text.includes('пари нн') || text.includes('факел')) {
            return {
                groupKey: 'russia',
                groupTitle: '🇷🇺 РОССИЯ (РПЛ И КУБОК РОССИИ)',
                badge: 'РОССИЯ',
                order: 2
            };
        }

        // 3. England (АПЛ, Чемпионшип, Кубок Англии, Кубок Лиги)
        if (l.includes('англи') || l.includes('premier league') || l.includes('epl') || 
            text.includes('манчестер') || text.includes('ливерпуль') || text.includes('арсенал') || 
            text.includes('челси') || text.includes('тоттенхэм') || text.includes('ньюкасл') || 
            text.includes('астон вилла') || text.includes('эвертон')) {
            return {
                groupKey: 'england',
                groupTitle: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 АНГЛИЯ (ПРЕМЬЕР-ЛИГА И КУБКИ)',
                badge: 'АНГЛИЯ',
                order: 3
            };
        }

        // 4. Spain (Ла Лига, Сегунда, Кубок Испании)
        if (l.includes('испани') || l.includes('примера') || l.includes('сегунда') || l.includes('la liga') || 
            text.includes('реал мадрид') || text.includes('барселона') || text.includes('атлетико') || 
            text.includes('севилья') || text.includes('валенсия') || text.includes('вильярреал') || 
            text.includes('сосьедад') || text.includes('бетис')) {
            return {
                groupKey: 'spain',
                groupTitle: '🇪🇸 ИСПАНИЯ (ЛА ЛИГА И КУБОК КОРОЛЯ)',
                badge: 'ИСПАНИЯ',
                order: 4
            };
        }

        // 5. Italy (Серия А, Серия B, Кубок Италии)
        if (l.includes('итали') || l.includes('серия а') || l.includes('серия b') || l.includes('serie a') || 
            text.includes('ювентус') || text.includes('интер') || text.includes('милан') || 
            text.includes('наполи') || text.includes('рома') || text.includes('лацио') || 
            text.includes('аталанта') || text.includes('фиорентина')) {
            return {
                groupKey: 'italy',
                groupTitle: '🇮🇹 ИТАЛИЯ (СЕРИЯ А И КУБОК)',
                badge: 'ИТАЛИЯ',
                order: 5
            };
        }

        // 6. Germany (Бундеслига, Бундеслига 2, Кубок Германии)
        if (l.includes('германи') || l.includes('бундеслиг') || text.includes('бавария') || 
            text.includes('боруссия') || text.includes('байер') || text.includes('лейпциг') || 
            text.includes('штутгарт') || text.includes('айнтрахт') || text.includes('вольфсбург')) {
            return {
                groupKey: 'germany',
                groupTitle: '🇩🇪 ГЕРМАНИЯ (БУНДЕСЛИГА)',
                badge: 'ГЕРМАНИЯ',
                order: 6
            };
        }

        // 7. France (Лига 1, Лига 2, Кубок Франции)
        if (l.includes('франци') || l.includes('лига 1') || text.includes('псж') || 
            text.includes('марсель') || text.includes('монако') || text.includes('лион') || 
            text.includes('ренн') || text.includes('лилль')) {
            return {
                groupKey: 'france',
                groupTitle: '🇫🇷 ФРАНЦИЯ (ЛИГА 1)',
                badge: 'ФРАНЦИЯ',
                order: 7
            };
        }

        // 8. Other Countries & Championships
        return {
            groupKey: 'other',
            groupTitle: '🌍 ДРУГИЕ ЧЕМПИОНАТЫ И КУБКИ',
            badge: 'ДРУГИЕ',
            order: 8
        };
    }

    // Resolves CDN3 / .php stream wrappers to valid direct HLS manifest URLs
    const CDN3_STREAM_MAP = {
        'mtv.php': 'https://t5.ultrastream.vip/mtv_laliga/index.m3u8',
        'm1.php': 'https://t5.ultrastream.vip/m1_laliga/index.m3u8',
        'm2.php': 'https://t5.ultrastream.vip/m2_laliga/index.m3u8',
        'm3.php': 'https://t5.ultrastream.vip/m3_laliga/index.m3u8',
        'setanta1.php': 'https://t5.ultrastream.vip/Setanta1_La_Liga/index.m3u8',
        'setanta2.php': 'https://t5.ultrastream.vip/Setanta2_La_Liga/index.m3u8',
        'setantaprem.php': 'https://t5.ultrastream.vip/SETANTAPREM/index.m3u8',
        'sss5.php': 'https://t6.ultrastream.vip/sss5/index.m3u8',
        'football.php': 'https://t6.ultrastream.vip/FOOTBALLRU/index.m3u8',
        'dazne1.php': 'https://t7.ultrastream.vip/dazn1/index.m3u8',
        'mp.php': 'https://t5.ultrastream.vip/matchprem/index.m3u8',
        'marena.php': 'https://t7.ultrastream.vip/marena/index.m3u8',
        'mboyets.php': 'https://t7.ultrastream.vip/mboyets/index.m3u8',
        'start.php': 'https://t5.ultrastream.vip/Start/index.m3u8',
        'khl.php': 'https://t5.ultrastream.vip/KHL/index.m3u8',
        'kazsport.php': 'https://t6.ultrastream.vip/kazsport/index.m3u8',
        'footbolokko.php': 'https://t6.ultrastream.vip/footbolokko/index.m3u8',
        'okkosport.php': 'https://t6.ultrastream.vip/okkosport/index.m3u8',
        'footballokko.php': 'https://t6.ultrastream.vip/okkosport/index.m3u8',
        'okko-sport.php': 'https://t6.ultrastream.vip/okkosport/index.m3u8',
        'reserv1.php': 'https://t6.ultrastream.vip/reserv1/index.m3u8',
        'reserv2.php': 'https://t6.ultrastream.vip/reserv2/index.m3u8',
        'reserv4.php': 'https://t6.ultrastream.vip/reserv4/index.m3u8',
        'reserv5.php': 'https://t6.ultrastream.vip/reserv5/index.m3u8',
        'reserv6.php': 'https://t6.ultrastream.vip/test/index.m3u8',
        'r6.php': 'https://t6.ultrastream.vip/test/index.m3u8',
        'reserv7.php': 'https://t6.ultrastream.vip/reserv7/index.m3u8',
        'reserv8.php': 'https://t6.ultrastream.vip/reserv8/index.m3u8',
        'reserv9.php': 'https://t6.ultrastream.vip/reservs9/index.m3u8',
        'reserv10.php': 'https://t6.ultrastream.vip/reserv10/index.m3u8',
        'reserv11.php': 'https://t6.ultrastream.vip/reserv11/index.m3u8',
        'reserv12.php': 'https://t6.ultrastream.vip/reserv12/index.m3u8',
        'reserv13.php': 'https://t5.ultrastream.vip/reserv13/index.m3u8',
        'reserv14.php': 'https://t5.ultrastream.vip/reserv14/index.m3u8',
        'reserv15.php': 'https://t5.ultrastream.vip/reserv15/index.m3u8',
        'reserv16.php': 'https://t5.ultrastream.vip/reserv16/index.m3u8',
        'reserv17.php': 'https://t5.ultrastream.vip/reserv17/index.m3u8',
        'reserv18.php': 'https://t5.ultrastream.vip/reserv18/index.m3u8',
        'reserv19.php': 'https://t5.ultrastream.vip/reserv19/index.m3u8',
        'reserv20.php': 'https://t5.ultrastream.vip/reserv20/index.m3u8'
    };

    function resolveCdn3Fast(url) {
        if (!url || typeof url !== 'string') return url;
        if (url.includes('.m3u8') || url.includes('.mp4')) return url;
        // Peerflow P2P /stream2/ pages (e.g. b5.php) do not expose direct .m3u8 manifests
        if (url.includes('/stream2/')) return url;
        if (url.includes('/CDN3/') || url.includes('/stream3/') || url.includes('/PT/') || url.includes('.php')) {
            const filename = url.split('/').pop().split('?')[0].toLowerCase();
            if (CDN3_STREAM_MAP[filename]) {
                return CDN3_STREAM_MAP[filename];
            }
            if (filename.startsWith('reserv') && filename.endsWith('.php')) {
                const num = parseInt(filename.replace(/\D/g, ''), 10);
                const host = (num >= 13 && num <= 20) ? 't5.ultrastream.vip' : 't6.ultrastream.vip';
                const base = filename.replace('.php', '');
                return `https://${host}/${base}/index.m3u8`;
            }
        }
        return url;
    }

    // Extracts real manifest URL (.m3u8 / .mp4) directly from player HTML, never HTML embed URLs
    function extractStreamFromHtml(html) {
        if (!html || typeof html !== 'string') return null;
        const m3u8Match = html.match(/["'](https?:\/\/[^"']+\.m3u8[^"']*)["']/i);
        if (m3u8Match && m3u8Match[1]) return m3u8Match[1];
        const fileMatch = html.match(/file:\s*["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/i);
        if (fileMatch && fileMatch[1]) return fileMatch[1];
        return null;
    }

    // Extracts embeddable iframe URL (e.g. vk.ru/video_ext.php) for web browsers when direct HLS is geo/UA locked
    function extractIframeFromHtml(html) {
        if (!html || typeof html !== 'string') return null;
        const vkMatch = html.match(/["'](https?:\/\/vk\.(?:ru|com)\/video_ext\.php[^"']+)["']/i);
        if (vkMatch && vkMatch[1]) return vkMatch[1];
        return null;
    }

    function getChannelUrls(chId) {
        const ch = tvChannels.find(c => c.id === chId);
        if (ch && ch.streams && ch.streams.length > 0) {
            return ch.streams.map(s => ({ url: s.url, name: `${ch.name}` }));
        }
        return [];
    }

    const WRAPPER_TO_CHANNEL_MAP = {
        'mtv.php': 'ch-matchtv',
        'matchtv.php': 'ch-matchtv',
        'mp.php': 'ch-premier',
        'mpremier.php': 'ch-premier',
        'matchprem.php': 'ch-premier',
        'm1.php': 'ch-futbol1',
        'football.php': 'ch-futbol1',
        'm2.php': 'ch-futbol2',
        'm22.php': 'ch-futbol2',
        'm3.php': 'ch-futbol3',
        'marena.php': 'ch-arena',
        'migra.php': 'ch-igra',
        'mstrana.php': 'ch-strana',
        'mboyets.php': 'ch-boets',
        'b5.php': 'ch-bt5',
        'khl.php': 'ch-khl',
        'okko-sport.php': 'ch-okko',
        'okkosport.php': 'ch-okko',
        'footballokko.php': 'ch-okko',
        'footbolokko.php': 'ch-okko',
        'setanta1.php': 'ch-setanta1',
        'setantaprem.php': 'ch-setanta1',
        'setanta_prem.php': 'ch-setanta1',
        'setanta2.php': 'ch-setanta2',
        'eurosport1.php': 'ch-euro1',
        'eurosport2.php': 'ch-euro2',
        'starttv.php': 'ch-sportivny'
    };

    function mapStreamWrapperToChannelUrls(wrapperUrl) {
        if (!wrapperUrl || typeof wrapperUrl !== 'string') return [];
        const filename = wrapperUrl.split('/').pop().split('?')[0].toLowerCase();
        const chId = WRAPPER_TO_CHANNEL_MAP[filename];
        return chId ? getChannelUrls(chId) : [];
    }

    // High quality alternative broadcast fallbacks by competition (always includes HTTPS+CORS channels for MSX/Web)
    function getFallbackMirrorsForTournament(groupKey) {
        const httpsSportCore = [
            ...getChannelUrls('ch-matchtv'),
            ...getChannelUrls('ch-bt5'),
            ...getChannelUrls('ch-arena'),
            ...getChannelUrls('ch-sportivny'),
            ...getChannelUrls('ch-igra'),
            ...getChannelUrls('ch-strana')
        ];
        if (groupKey === 'uefa') {
            return [
                ...getChannelUrls('ch-okko'),
                ...getChannelUrls('ch-futbol1'),
                ...getChannelUrls('ch-bt5'),
                ...getChannelUrls('ch-setanta1'),
                ...httpsSportCore
            ];
        } else if (groupKey === 'russia') {
            return [
                ...getChannelUrls('ch-premier'),
                ...getChannelUrls('ch-matchtv'),
                ...getChannelUrls('ch-arena'),
                ...getChannelUrls('ch-strana')
            ];
        } else if (groupKey === 'england') {
            return [
                ...getChannelUrls('ch-setanta1'),
                ...getChannelUrls('ch-setanta2'),
                ...getChannelUrls('ch-futbol1'),
                ...httpsSportCore
            ];
        } else if (groupKey === 'spain' || groupKey === 'italy') {
            return [
                ...getChannelUrls('ch-futbol2'),
                ...getChannelUrls('ch-futbol3'),
                ...getChannelUrls('ch-setanta1'),
                ...httpsSportCore
            ];
        } else if (groupKey === 'germany') {
            return [
                ...getChannelUrls('ch-futbol3'),
                ...getChannelUrls('ch-setanta2'),
                ...httpsSportCore
            ];
        }
        return [
            ...getChannelUrls('ch-matchtv'),
            ...getChannelUrls('ch-premier'),
            ...getChannelUrls('ch-setanta1'),
            ...httpsSportCore
        ];
    }

    let allMatchesCache = null;
    let lastCacheTime = 0;
    const CACHE_TTL_MS = 25 * 1000;

    function pad2(num) {
        return (num < 10 ? '0' : '') + num;
    }

    function formatHHMM(d) {
        if (!d || isNaN(d.getTime())) return '';
        return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function formatShortDate(d) {
        if (!d || isNaN(d.getTime())) return '';
        const months = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
        const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
        return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
    }

    function formatDateHeader(d) {
        if (!d || isNaN(d.getTime())) return '';
        const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
        const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
        return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
    }

    // Parse Official Matchlist (Strictly Football Only, Real Streams & Working Fallbacks)
    function parseRawMatchlist(rawList) {
        if (!Array.isArray(rawList)) return [];

        const now = new Date();
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const oneDayMs = 24 * 60 * 60 * 1000;

        const parsed = [];

        rawList.forEach(m => {
            const homeName = (m.home || m.home_en || '').trim();
            const awayName = (m.away || m.away_en || '').trim();
            if (!homeName || !awayName) return;

            // Keep Football / Futsal Matches
            const sportStr = (m.sport || '').toLowerCase();
            const isFootball = sportStr.includes('футбол') || sportStr.includes('football') || sportStr.includes('soccer') || sportStr.includes('футзал');
            if (!isFootball) return;

            const leagueTitle = (m.league || m.league_en || 'Футбольный турнир').trim();
            const tournament = classifyTournament(leagueTitle, homeName, awayName);

            // Parse Start Date & Kickoff
            let startDate = null;
            let diffDays = 0;
            let dayCategory = 'today';
            if (m.start) {
                try {
                    startDate = new Date(m.start);
                    if (!isNaN(startDate.getTime())) {
                        const matchMidnight = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime();
                        diffDays = Math.round((matchMidnight - todayMidnight) / oneDayMs);
                        if (diffDays === 0) dayCategory = 'today';
                        else if (diffDays === 1) dayCategory = 'tomorrow';
                        else if (diffDays > 1) dayCategory = 'upcoming';
                        else dayCategory = 'past';
                    }
                } catch (_) {}
            }

            // Live vs Scheduled vs Finished (also promote matches already past kickoff to Live)
            const statusRaw = (m.status || '').toLowerCase().trim();
            const liveStatusRaw = (m.live_status || '').toLowerCase().trim();
            const isCanceled = statusRaw.includes('cancel') || statusRaw.includes('postpon')
                || liveStatusRaw.includes('отмен') || liveStatusRaw.includes('перенес');
            const isFinished = statusRaw === 'finished' || statusRaw === 'ft' || statusRaw === 'ended'
                || liveStatusRaw.includes('завершен') || liveStatusRaw.includes('окончен')
                || liveStatusRaw === 'fin' || liveStatusRaw === 'finished' || liveStatusRaw === 'ft';
            const isNotStartedText = liveStatusRaw.includes('не начался') || statusRaw === 'prematch' || statusRaw === 'ns' || statusRaw === 'scheduled';
            const isExplicitLive = !isNotStartedText && (
                statusRaw === 'live' || statusRaw === 'online' || statusRaw === 'inprogress'
                || statusRaw === 'playing' || statusRaw === 'ht' || statusRaw === 'started' || statusRaw === '1'
                || liveStatusRaw.includes('live') || liveStatusRaw.includes('тайм') || liveStatusRaw.includes('перерыв')
                || liveStatusRaw.includes('идет') || liveStatusRaw.includes('эфир') || liveStatusRaw.includes('доп')
                || liveStatusRaw.includes('пенальт') || liveStatusRaw.includes('матч начался')
                || liveStatusRaw.includes('1т') || liveStatusRaw.includes('2т')
                || m.is_live === true || m.live === true
                || (m.minute !== null && m.minute !== undefined && Number(m.minute) > 0)
            );
            const elapsedMs = startDate && !isNaN(startDate.getTime()) ? (now.getTime() - startDate.getTime()) : -1;
            const isStartedByTime = !isFinished && !isCanceled && startDate && elapsedMs >= 0 && elapsedMs <= 135 * 60 * 1000;
            const isLive = !isFinished && !isCanceled && (isExplicitLive || isStartedByTime);
            const isScheduled = !isLive && !isFinished;

            // Robust Live Match Normalization
            if (isLive) {
                if (m.minute && (Number(m.minute) > 140 || Number(m.minute) < 0)) {
                    m.minute = null; // Clean up unusual raw counter; display live status cleanly
                }
                if (startDate && (now.getTime() - startDate.getTime() > 12 * 60 * 60 * 1000)) {
                    return; // Zombie match stuck in database from previous days
                }
                if (startDate && (startDate.getTime() - now.getTime() > 60 * 60 * 1000)) {
                    return; // Falsely tagged as live long before start
                }
            }

            let statusText = '';
            let badgeClass = '';
            const timeStr = startDate ? formatHHMM(startDate) : '';

            if (isLive) {
                badgeClass = 'badge-live';
                const cleanLiveLabel = (m.live_status && !liveStatusRaw.includes('не начался')) ? m.live_status : 'Идет игра';
                statusText = m.minute ? `${m.minute}' • ${cleanLiveLabel}` : cleanLiveLabel;
            } else if (isFinished) {
                badgeClass = 'badge-finished';
                statusText = 'Завершен';
            } else if (diffDays === 0) {
                badgeClass = 'badge-today';
                statusText = `Сегодня, ${timeStr}`;
            } else if (diffDays === 1) {
                badgeClass = 'badge-tomorrow';
                statusText = `Завтра, ${timeStr}`;
            } else if (diffDays > 1) {
                badgeClass = 'badge-upcoming';
                statusText = `${formatShortDate(startDate)}, ${timeStr}`;
            } else {
                badgeClass = 'badge-finished';
                statusText = 'Матч окончен';
            }

            // Scores
            const scoreHome = (m.score_home !== null && m.score_home !== undefined) ? String(m.score_home) : (isLive ? '0' : '-');
            const scoreAway = (m.score_away !== null && m.score_away !== undefined) ? String(m.score_away) : (isLive ? '0' : '-');

            // Club Logos
            const homeLogo = m.home_logo || getTeamLogo(homeName);
            const awayLogo = m.away_logo || getTeamLogo(awayName);

            // Stream Resolution Strictly for THIS Match (No unrelated channel substitutions)
            const streams = [];
            const appendMatchStreamSources = (srcUrl, labelPrefix) => {
                if (!srcUrl || typeof srcUrl !== 'string' || !srcUrl.startsWith('http')) return;
                const cleanSrc = srcUrl.trim();
                const filename = cleanSrc.split('/').pop().split('?')[0].toLowerCase();

                // 1. Direct media URL (.m3u8 / .mp4)
                if (cleanSrc.includes('.m3u8') || cleanSrc.includes('.mp4')) {
                    if (!streams.some(s => s.url === cleanSrc)) {
                        streams.push({ name: `${labelPrefix} (Direct HD)`, url: cleanSrc, rawUrl: cleanSrc });
                    }
                    return;
                }

                // 2. If match explicitly airs on a named TV channel (e.g. mtv.php, m1.php, b5.php), add that exact channel's HLS mirrors
                const mappedExact = mapStreamWrapperToChannelUrls(cleanSrc);
                mappedExact.forEach(mc => {
                    if (!streams.some(s => s.url === mc.url)) {
                        streams.push({ name: `📺 ${mc.name}`, url: mc.url });
                    }
                });

                // 3. Native APK resolved .m3u8 (filtered out automatically on browsers by buildUnifiedStreamPool)
                const resolvedDirect = resolveCdn3Fast(cleanSrc);
                if ((resolvedDirect.includes('.m3u8') || resolvedDirect.includes('.mp4')) && !streams.some(s => s.url === resolvedDirect)) {
                    streams.push({ name: `${labelPrefix} (Native HD)`, url: resolvedDirect, rawUrl: cleanSrc });
                }

                // 4. Exact match web player stream (embeddable liveone.top stream2/stream3 endpoints with no X-Frame-Options block)
                if (cleanSrc.includes('liveone.top/stream2/') || cleanSrc.includes('liveone.top/stream3/')) {
                    if (!streams.some(s => s.url === cleanSrc)) {
                        streams.push({
                            name: `${labelPrefix} (${cleanSrc.includes('/stream2/') ? 'P2P Плеер' : 'Веб-поток'})`,
                            url: cleanSrc,
                            rawUrl: cleanSrc,
                            isIframe: true
                        });
                    }
                    const altFile = filename;
                    const altUrl = cleanSrc.includes('/stream2/')
                        ? `https://liveone.top/stream3/${altFile}`
                        : `https://liveone.top/stream2/${altFile}`;
                    if (!streams.some(s => s.url === altUrl)) {
                        streams.push({
                            name: `${labelPrefix} (Резерв ${cleanSrc.includes('/stream2/') ? 'Поток 3' : 'Поток 2'})`,
                            url: altUrl,
                            rawUrl: altUrl,
                            isIframe: true
                        });
                    }
                } else if (cleanSrc.includes('matchtvlive.com/CDN3/') || cleanSrc.includes('smotrimatch.com/CDN3/')) {
                    // matchtvlive.com/smotrimatch.com block iframes (X-Frame-Options: DENY), so map the exact match filename to liveone.top stream3/stream2
                    const embedFile = (filename === 'okko-sport.php' || filename === 'footballokko.php') ? 'okkosport.php' : filename;
                    const s3 = `https://liveone.top/stream3/${embedFile}`;
                    const s2 = `https://liveone.top/stream2/${embedFile}`;
                    if (!streams.some(s => s.url === s3)) {
                        streams.push({ name: `${labelPrefix} (Веб-поток)`, url: s3, rawUrl: cleanSrc, isIframe: true });
                    }
                    if (!streams.some(s => s.url === s2)) {
                        streams.push({ name: `${labelPrefix} (Резерв P2P)`, url: s2, rawUrl: cleanSrc, isIframe: true });
                    }
                    // Keep original URL for native Android APK WebView fallback
                    if (isNativeAndroid && !streams.some(s => s.url === cleanSrc)) {
                        streams.push({ name: `${labelPrefix} (Native Web)`, url: cleanSrc, rawUrl: cleanSrc, isIframe: true });
                    }
                } else if (cleanSrc.includes('vk.ru/video_ext') || cleanSrc.includes('vkvideo.ru') || cleanSrc.includes('.php')) {
                    if (!streams.some(s => s.url === cleanSrc)) {
                        streams.push({ name: `${labelPrefix}`, url: cleanSrc, rawUrl: cleanSrc, isIframe: true });
                    }
                }
            };

            if (m.stream) {
                appendMatchStreamSources(m.stream, '⚡ Основной поток');
            }
            if (Array.isArray(m.player_variants)) {
                m.player_variants.forEach((v, vIdx) => {
                    if (typeof v === 'string' && v !== m.stream) {
                        appendMatchStreamSources(v, `⚡ Источник ${vIdx + 2}`);
                    }
                });
            }

            parsed.push({
                id: `fd-${m.id || Math.random().toString(36).substring(2)}`,
                rawId: m.id,
                sport: 'Футбол',
                sportType: 'football',
                league: leagueTitle,
                leagueIcon: m.league_img || '',
                tournament: tournament,
                team1: {
                    name: homeName,
                    logo: homeLogo,
                    score: scoreHome
                },
                team2: {
                    name: awayName,
                    logo: awayLogo,
                    score: scoreAway
                },
                startDate: startDate,
                diffDays: diffDays,
                dayCategory: dayCategory,
                statusText: statusText,
                badgeClass: badgeClass,
                isLive: isLive,
                isFinished: isFinished,
                isScheduled: isScheduled,
                streams: streams
            });
        });

        return parsed;
    }

    // Dynamic Mirror Domains (Resilient Domain Manager)
    const BOOTSTRAP_MIRRORS_URLS = [
        'https://raw.githubusercontent.com/FletCHGM/3c1f9b7a-5e6d-4d2a-9f13-8c7b2a91e4c6/main/1.json',
        'https://www.jsonkeeper.com/b/X5V4L',
        'https://gitlab.com/FletCHGM/3c1f9b7a-5e6d-4d2a-9f13-8c7b2a91e4c6/-/raw/main/1.json?ref_type=heads'
    ];
    const DEFAULT_API_DOMAINS = [
        'varline.store',
        'lsport.vip',
        'msport.vip',
        'xlsport.vip',
        'hpsport.vip'
    ];
    let cachedApiDomains = [...DEFAULT_API_DOMAINS];

    async function resolveLiveApiDomains() {
        for (const bootstrapUrl of BOOTSTRAP_MIRRORS_URLS) {
            try {
                const sep = bootstrapUrl.includes('?') ? '&' : '?';
                const res = await fetchWithTimeout(bootstrapUrl + sep + 't=' + Date.now(), {}, 3000);
                if (res.ok) {
                    const json = await res.json();
                    if (Array.isArray(json.domains) && json.domains.length > 0) {
                        cachedApiDomains = json.domains;
                        return cachedApiDomains;
                    }
                }
            } catch (_) {}
        }
        return cachedApiDomains;
    }

    // Fetch Football Matches from Live Broadcast API
    async function fetchAllLiveMatches(forceRefresh = false) {
        const now = Date.now();
        if (!forceRefresh && allMatchesCache && (now - lastCacheTime < CACHE_TTL_MS)) {
            return allMatchesCache;
        }

        const domains = await resolveLiveApiDomains();
        let rawMatches = null;

        for (const domain of domains) {
            const url = `https://${domain}/api/matchlist?limit=500`;
            try {
                const res = await fetchWithTimeout(url, {
                    headers: { 'Accept': 'application/json' }
                }, 5000);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data) && data.length > 0) {
                        rawMatches = data;
                        break;
                    }
                }
            } catch (err) {
                console.warn(`[API] Mirror ${domain} failed:`, err.message);
            }
        }

        if (!rawMatches) {
            return allMatchesCache || [];
        }

        const parsed = parseRawMatchlist(rawMatches);
        allMatchesCache = parsed;
        lastCacheTime = now;
        return parsed;
    }

    // UI Elements
    const categoriesNav = document.getElementById('categoriesNav');
    const filterPills = document.getElementById('filterPills');
    const cardsGrid = document.getElementById('cardsGrid');
    const sectionTitle = document.getElementById('sectionTitle');
    const matchCounter = document.getElementById('matchCounter');
    const clockEl = document.getElementById('clock');

    // Settings Modal Elements
    const settingsModal = document.getElementById('settingsModal');
    const btnSettingsNav = document.getElementById('btnSettingsNav');
    const btnCheckUpdateManual = document.getElementById('btnCheckUpdateManual');
    const btnCloseSettings = document.getElementById('btnCloseSettings');
    let isSettingsModalOpen = false;

    // Remove Settings button completely for WEB / Media Station X version
    const isNativeAndroid = typeof window.AndroidBridge !== 'undefined';
    if (btnSettingsNav) {
        if (isNativeAndroid) {
            btnSettingsNav.style.display = '';
        } else {
            btnSettingsNav.remove();
        }
    }

    // Player Elements
    const playerModal = document.getElementById('playerModal');
    const tvVideo = document.getElementById('tvVideo');
    const btnClosePlayerFloat = document.getElementById('btnClosePlayerFloat');
    const playerOverlay = document.getElementById('playerOverlay');
    const playerTransportBar = document.getElementById('playerTransportBar');
    const btnPlayPause = document.getElementById('btnPlayPause');
    const btnMuteToggle = document.getElementById('btnMuteToggle');
    const btnVolDown = document.getElementById('btnVolDown');
    const btnVolUp = document.getElementById('btnVolUp');
    const btnReloadStream = document.getElementById('btnReloadStream');
    const btnFullscreen = document.getElementById('btnFullscreen');
    const btnClosePlayerOverlay = document.getElementById('btnClosePlayerOverlay');
    const playerLeague = document.getElementById('playerLeague');
    const playerTitle = document.getElementById('playerTitle');
    const playerQualityBadge = document.getElementById('playerQualityBadge');
    const serverButtons = document.getElementById('serverButtons');
    const playerLoader = document.getElementById('playerLoader');
    const loaderText = document.getElementById('loaderText');

    // Prematch Dialog Elements
    const prematchModal = document.getElementById('prematchModal');
    const prematchLeague = document.getElementById('prematchLeague');
    const prematchTime = document.getElementById('prematchTime');
    const prematchLogo1 = document.getElementById('prematchLogo1');
    const prematchLogo2 = document.getElementById('prematchLogo2');
    const prematchName1 = document.getElementById('prematchName1');
    const prematchName2 = document.getElementById('prematchName2');
    const prematchBroadcastText = document.getElementById('prematchBroadcastText');
    const btnWatchChannel = document.getElementById('btnWatchChannel');
    const btnClosePrematch = document.getElementById('btnClosePrematch');

    let currentCategory = 'live';
    let currentFilter = 'all';
    let currentMatch = null;
    let currentStreamIndex = 0;
    let prematchItem = null;
    let hls = null;
    let overlayTimeout = null;
    let focusedElement = null;
    let failoverTimer = null;
    let failoverAttempts = 0;

    // General Russian TV Channels & Live Tele-Guide (EPG)
    let generalTvCategories = [
        { id: 'all', name: 'Все каналы', icon: '📺' },
        { id: 'federal', name: 'Федеральные', icon: '📡' },
        { id: 'series', name: 'Сериалы 24/7', icon: '🎞️' },
        { id: 'movies', name: 'Кино и кинозалы', icon: '🎬' },
        { id: 'kids', name: 'Мультфильмы', icon: '🧸' },
        { id: 'news', name: 'Новости', icon: '📰' },
        { id: 'music', name: 'Музыка', icon: '🎵' },
        { id: 'docs', name: 'Познавательные', icon: '🌍' },
        { id: 'entertainment', name: 'Развлекательные', icon: '🎭' },
        { id: 'regional', name: 'Региональные', icon: '🏛️' }
    ];
    let generalTvChannels = [];
    let epgStore = {};
    let epgMeta = { updatedAt: 0, source: '', loading: false, error: '' };
    let isEpgModalOpen = false;
    let activeEpgChannel = null;
    let tvDisplayLimit = 60;
    let tvSearchQuery = '';

    const tvSearchWrap = document.getElementById('tvSearchWrap');
    const tvSearchInput = document.getElementById('tvSearchInput');
    const btnTvSearchClear = document.getElementById('btnTvSearchClear');

    const epgModal = document.getElementById('epgModal');
    const epgModalLogo = document.getElementById('epgModalLogo');
    const epgModalCat = document.getElementById('epgModalCat');
    const epgModalTitle = document.getElementById('epgModalTitle');
    const epgModalList = document.getElementById('epgModalList');
    const btnEpgWatch = document.getElementById('btnEpgWatch');
    const btnEpgRefresh = document.getElementById('btnEpgRefresh');
    const btnCloseEpg = document.getElementById('btnCloseEpg');

    function escapeHtml(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function formatClockTime(ms) {
        if (!ms || isNaN(ms)) return '';
        const d = new Date(ms);
        return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function getCatBadgeLabel(catId) {
        const found = generalTvCategories.find(c => c.id === catId);
        return found ? `${found.icon} ${found.name}` : '📺 ТВ';
    }

    function getChannelInitials(name) {
        const clean = String(name || 'TV').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
        const parts = clean.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
        return clean.slice(0, 3).toUpperCase() || 'TV';
    }

    function getChannelEpgSummary(channelId) {
        const list = epgStore[channelId];
        if (!Array.isArray(list) || list.length === 0) {
            return { now: null, next: null, progressPct: 0, upcoming: [] };
        }
        const nowMs = Date.now();
        let nowProg = null;
        let nextProg = null;
        const upcoming = [];
        for (let i = 0; i < list.length; i++) {
            const p = list[i];
            if (p.s <= nowMs && nowMs < p.e) {
                nowProg = p;
                upcoming.push({ ...p, isNow: true });
            } else if (p.s >= nowMs) {
                if (!nextProg) nextProg = p;
                if (upcoming.length < 16) upcoming.push({ ...p, isNow: false });
            }
        }
        if (!nowProg && !nextProg && list.length > 0) {
            const last = list[list.length - 1];
            return { now: null, next: null, progressPct: 0, upcoming: [{ ...last, isNow: false }] };
        }
        let progressPct = 0;
        if (nowProg && nowProg.e > nowProg.s) {
            progressPct = Math.max(2, Math.min(100, Math.round(((nowMs - nowProg.s) * 100) / (nowProg.e - nowProg.s))));
        }
        return { now: nowProg, next: nextProg, progressPct, upcoming };
    }

    function buildEpgOsdSummary(item) {
        if (!item || !item.isGeneralTv) return '';
        const sum = getChannelEpgSummary(item.id);
        const parts = [];
        if (sum.now) {
            parts.push(`▶ ${formatClockTime(sum.now.s)}–${formatClockTime(sum.now.e)} ${sum.now.t}`);
        }
        if (sum.next) {
            parts.push(`⏭ ${formatClockTime(sum.next.s)} ${sum.next.t}`);
        }
        return parts.join('   •   ');
    }

    async function requestRussianEpg(forceRefresh = false) {
        if (epgMeta.loading && !forceRefresh) return;
        if (!isNativeAndroid || !window.AndroidBridge) {
            if (generalTvChannels.length === 0) return;
            epgMeta.loading = true;
            epgMeta.error = '';
            try {
                const bust = Date.now();
                let epgRes = await fetchWithTimeout('epg.json?t=' + bust, {}, 6500).catch(() => null);
                if ((!epgRes || !epgRes.ok) && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
                    epgRes = await fetchWithTimeout('/mock_epg.json?t=' + bust, {}, 3500).catch(() => null);
                }
                if (epgRes && epgRes.ok) {
                    const epgData = await epgRes.json();
                    window.onEpgDataReady(epgData);
                    return;
                }
                window.onEpgDataError('Не удалось загрузить телегид');
            } catch (err) {
                window.onEpgDataError('Ошибка загрузки телегида');
            }
            return;
        }
        const fn = forceRefresh ? window.AndroidBridge.forceRefreshEpg : window.AndroidBridge.fetchEpgAsync;
        if (typeof fn !== 'function' || generalTvChannels.length === 0) return;
        epgMeta.loading = true;
        epgMeta.error = '';
        try {
            const specs = generalTvChannels.map(ch => ({
                id: ch.id,
                tgId: ch.tgId || '',
                iptvxId: ch.iptvxId || '',
                aliases: Array.isArray(ch.epgAliases) && ch.epgAliases.length > 0 ? ch.epgAliases : [ch.name]
            }));
            fn.call(window.AndroidBridge, JSON.stringify(specs));
        } catch (err) {
            epgMeta.loading = false;
            console.warn('[EPG] Bridge invocation failed:', err);
        }
    }

    window.onEpgDataReady = function (payload) {
        try {
            const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
            if (data && data.channels) {
                epgStore = data.channels;
                epgMeta = {
                    updatedAt: data.updatedAt || Date.now(),
                    source: data.source || 'XMLTV',
                    loading: false,
                    error: ''
                };
                console.log('[EPG] Loaded schedules for', Object.keys(epgStore).length, 'channels from', epgMeta.source);
                if (currentCategory === 'tv') {
                    renderCurrentCategory();
                }
                if (isEpgModalOpen && activeEpgChannel) {
                    renderEpgModalContent(activeEpgChannel);
                }
            }
        } catch (e) {
            epgMeta.loading = false;
            console.warn('[EPG] Failed to apply EPG payload:', e);
        }
    };

    window.onEpgDataError = function (errMsg) {
        epgMeta.loading = false;
        epgMeta.error = errMsg || 'Не удалось обновить телегид';
        if (currentCategory === 'tv') {
            renderCurrentCategory();
        }
    };

    function renderEpgModalContent(ch) {
        if (!ch || !epgModalList) return;
        if (epgModalLogo) epgModalLogo.src = ch.logo || 'img/logo.png';
        if (epgModalCat) epgModalCat.textContent = getCatBadgeLabel(ch.category);
        if (epgModalTitle) epgModalTitle.textContent = ch.name;

        const sum = getChannelEpgSummary(ch.id);
        if (sum.upcoming.length === 0) {
            const hint = epgMeta.loading
                ? '⏳ Загрузка программы передач...'
                : (epgMeta.error || 'Программа передач для этого канала временно отсутствует. Нажмите «Обновить».');
            epgModalList.innerHTML = `<div class="epg-row"><div class="epg-row-body"><div class="epg-row-title">${escapeHtml(hint)}</div></div></div>`;
            return;
        }
        epgModalList.innerHTML = sum.upcoming.map(p => {
            const timeRange = `${formatClockTime(p.s)}–${formatClockTime(p.e)}`;
            const badge = p.isNow ? `<span class="epg-now-pill" style="margin-right:6px;">СЕЙЧАС</span>` : '';
            const progBar = p.isNow ? `<div class="epg-progress-track" style="margin-top:6px;"><div class="epg-progress-fill" style="width:${sum.progressPct}%"></div></div>` : '';
            const descHtml = p.d ? `<div class="epg-row-desc">${escapeHtml(p.d)}</div>` : '';
            return `
                <div class="epg-row ${p.isNow ? 'is-now' : ''}">
                    <div class="epg-row-time">${timeRange}</div>
                    <div class="epg-row-body">
                        <div class="epg-row-title">${badge}${escapeHtml(p.t)}</div>
                        ${descHtml}
                        ${progBar}
                    </div>
                </div>
            `;
        }).join('');
    }

    function openEpgModal(ch) {
        if (!epgModal || !ch) return;
        activeEpgChannel = ch;
        isEpgModalOpen = true;
        renderEpgModalContent(ch);
        epgModal.classList.remove('hidden');
        if (epgModalList) epgModalList.scrollTop = 0;
        if (btnEpgWatch) setFocus(btnEpgWatch);
    }

    function closeEpgModal() {
        if (!epgModal) return;
        isEpgModalOpen = false;
        epgModal.classList.add('hidden');
        if (activeEpgChannel) {
            const card = document.querySelector(`.match-card[data-id="${activeEpgChannel.id}"]`);
            if (card) setFocus(card);
        }
        activeEpgChannel = null;
    }

    if (btnEpgWatch) {
        btnEpgWatch.addEventListener('click', () => {
            const ch = activeEpgChannel;
            closeEpgModal();
            if (ch) openPlayer(ch);
        });
    }
    if (btnEpgRefresh) {
        btnEpgRefresh.addEventListener('click', () => {
            if (epgModalList) {
                epgModalList.innerHTML = `<div class="epg-row"><div class="epg-row-body"><div class="epg-row-title">⏳ Обновление телегида...</div></div></div>`;
            }
            requestRussianEpg(true);
        });
    }
    if (btnCloseEpg) {
        btnCloseEpg.addEventListener('click', () => closeEpgModal());
    }
    if (epgModal) {
        epgModal.addEventListener('click', (e) => {
            if (e.target === epgModal) closeEpgModal();
        });
    }

    function updateClock() {
        const now = new Date();
        const h = pad2(now.getHours());
        const m = pad2(now.getMinutes());
        if (clockEl) clockEl.textContent = `${h}:${m}`;
    }
    setInterval(updateClock, 1000);
    updateClock();

    function setFocus(el) {
        if (!el) return;
        document.querySelectorAll('.focused').forEach(node => {
            if (node !== el) {
                node.classList.remove('focused');
                try { node.blur(); } catch(e) {}
            }
        });
        focusedElement = el;
        el.classList.add('focused');
        try { el.focus(); } catch(e) {}
        if (el.classList.contains('server-btn') || el.classList.contains('nav-btn') || el.classList.contains('pill-btn')) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } else {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }

    // Card Component Factory: Displays Full Championship Name across full card width (NO quality indicators on tiles)
    function createCardElement(item) {
        const card = document.createElement('div');
        card.className = `match-card focusable ${item.isChannel ? 'channel-card' : ''} ${item.isGeneralTv ? 'tv-channel-card' : ''}`;
        card.tabIndex = 0;
        card.dataset.id = item.id;

        if (item.isGeneralTv) {
            const sum = getChannelEpgSummary(item.id);
            const initials = getChannelInitials(item.name);
            const catLabel = getCatBadgeLabel(item.category);
            const logoHtml = item.logo
                ? `<img src="${escapeHtml(item.logo)}" alt="${escapeHtml(item.name)}" class="tv-ch-logo-img" loading="lazy" decoding="async" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><span class="tv-ch-logo-fallback" style="display:none;">${escapeHtml(initials)}</span>`
                : `<span class="tv-ch-logo-fallback">${escapeHtml(initials)}</span>`;

            let epgBodyHtml = '';
            if (sum.now || sum.next) {
                if (sum.now) {
                    epgBodyHtml += `
                        <div class="tv-epg-now-row">
                            <span class="epg-now-pill">СЕЙЧАС</span>
                            <span class="epg-time-str">${formatClockTime(sum.now.s)}–${formatClockTime(sum.now.e)}</span>
                            <span class="epg-prog-title" title="${escapeHtml(sum.now.t)}">${escapeHtml(sum.now.t)}</span>
                        </div>
                        <div class="epg-progress-track"><div class="epg-progress-fill" style="width:${sum.progressPct}%"></div></div>
                    `;
                }
                if (sum.next) {
                    epgBodyHtml += `
                        <div class="tv-epg-next-row">
                            <span class="epg-next-pill">ДАЛЕЕ</span>
                            <span class="epg-time-str">${formatClockTime(sum.next.s)}</span>
                            <span class="epg-prog-title" title="${escapeHtml(sum.next.t)}">${escapeHtml(sum.next.t)}</span>
                        </div>
                    `;
                }
            } else {
                const defaultSubtitle = item.category === 'series'
                    ? '24/7 Сериалы • Прямой эфир'
                    : (item.category === 'movies' ? '24/7 Кинозал • Прямой эфир' : 'Прямой эфир • Русское ТВ');
                const msg = epgMeta.loading
                    ? '⏳ Загрузка программы передач...'
                    : (isNativeAndroid ? `${defaultSubtitle}` : defaultSubtitle);
                epgBodyHtml = `<div class="epg-loading-hint">${msg}</div>`;
            }

            card.innerHTML = `
                <div class="tv-ch-header">
                    <div class="tv-ch-logo-wrap">${logoHtml}</div>
                    <div class="tv-ch-title-col">
                        <div class="tv-ch-meta-row">
                            <span class="tv-ch-cat-badge">${escapeHtml(catLabel)}</span>
                            <button type="button" class="tv-ch-epg-btn" tabindex="-1">📅 Телегид</button>
                        </div>
                        <h3 class="tv-ch-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</h3>
                    </div>
                </div>
                <div class="tv-epg-box">${epgBodyHtml}</div>
            `;

            const epgBtn = card.querySelector('.tv-ch-epg-btn');
            if (epgBtn) {
                epgBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openEpgModal(item);
                });
            }
        } else if (item.isChannel) {
            // TV Channel Tile: Original logo on clean white container, channel name, short description
            card.innerHTML = `
                <div class="channel-card-top">
                    <div class="channel-logo-container">
                        <img src="${item.logo}" alt="${item.name}" class="channel-logo-img">
                    </div>
                </div>
                <div class="channel-card-body">
                    <h3 class="channel-name">${item.name}</h3>
                    <p class="channel-desc">${item.desc}</p>
                </div>
            `;
        } else {
            const isLive = item.isLive;
            let statusBadgeHtml = '';

            if (isLive) {
                statusBadgeHtml = `<span class="badge-live"><span class="live-indicator"></span> ${item.statusText || 'В ЭФИРЕ'}</span>`;
            } else if (item.isFinished) {
                statusBadgeHtml = `<span class="badge-finished">Завершен</span>`;
            } else if (item.diffDays === 0) {
                statusBadgeHtml = `<span class="badge-today">${item.statusText || 'Сегодня'}</span>`;
            } else if (item.diffDays === 1) {
                statusBadgeHtml = `<span class="badge-tomorrow">${item.statusText || 'Завтра'}</span>`;
            } else {
                statusBadgeHtml = `<span class="badge-upcoming">${item.statusText || 'Скоро'}</span>`;
            }

            const team1LogoHtml = item.team1.logo 
                ? `<img src="${item.team1.logo}" alt="${item.team1.name}" class="team-crest-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><span class="team-crest-fallback" style="display:none;">⚽</span>` 
                : `<span class="team-crest-fallback">⚽</span>`;
            
            const team2LogoHtml = item.team2.logo 
                ? `<img src="${item.team2.logo}" alt="${item.team2.name}" class="team-crest-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"><span class="team-crest-fallback" style="display:none;">⚽</span>` 
                : `<span class="team-crest-fallback">⚽</span>`;

            const leagueIconHtml = item.leagueIcon
                ? `<img src="${item.leagueIcon}" alt="" class="league-icon-img" onerror="this.style.display='none';">`
                : '';

            card.innerHTML = `
                <div class="card-top">
                    <span class="league-badge" title="${item.league}">
                        ${leagueIconHtml}
                        ${item.league}
                    </span>
                </div>
                <div class="teams-container">
                    <div class="team-row">
                        <div class="team-info">
                            ${team1LogoHtml}
                            <span class="team-name">${item.team1.name}</span>
                        </div>
                        <span class="team-score ${isLive ? 'winning' : ''}">${item.team1.score}</span>
                    </div>
                    <div class="team-row">
                        <div class="team-info">
                            ${team2LogoHtml}
                            <span class="team-name">${item.team2.name}</span>
                        </div>
                        <span class="team-score ${isLive ? 'winning' : ''}">${item.team2.score}</span>
                    </div>
                </div>
                <div class="card-bottom">
                    ${statusBadgeHtml}
                    ${isLive ? '<span class="time-badge">📺 Прямой эфир</span>' : ''}
                </div>
            `;
        }

        card.addEventListener('click', () => {
            const nowMs = Date.now();
            const isNearStart = item.startDate && ((item.startDate.getTime() - nowMs) <= 20 * 60 * 1000);
            if (item.isChannel || item.isLive || (!item.isFinished && isNearStart && item.streams && item.streams.length > 0)) {
                openPlayer(item);
            } else {
                openPrematch(item);
            }
        });
        card.addEventListener('focus', () => setFocus(card));

        return card;
    }

    function createSectionHeader(title, countText) {
        const header = document.createElement('div');
        header.className = 'date-section-header';
        header.innerHTML = `
            <span class="date-section-title">${title}</span>
            ${countText ? `<span class="date-section-badge">${countText}</span>` : ''}
        `;
        return header;
    }

    function renderSections(sections, meta = {}) {
        cardsGrid.innerHTML = '';
        let totalCount = 0;

        sections.forEach(sec => {
            if (!sec.items || sec.items.length === 0) return;
            totalCount += sec.items.length;

            if (sec.title) {
                const h = createSectionHeader(sec.title, `${sec.items.length} матчей`);
                cardsGrid.appendChild(h);
            }

            sec.items.forEach(item => {
                const card = createCardElement(item);
                cardsGrid.appendChild(card);
            });
        });

        const overallCount = typeof meta.totalFiltered === 'number' ? meta.totalFiltered : totalCount;
        if (meta.hasMore && meta.remaining > 0) {
            const wrap = document.createElement('div');
            wrap.className = 'load-more-wrap';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'btnLoadMoreTv';
            btn.className = 'load-more-btn focusable';
            btn.tabIndex = 0;
            btn.textContent = `➕ Показать ещё ${Math.min(60, meta.remaining)} (показано ${totalCount} из ${overallCount})`;
            btn.addEventListener('click', () => {
                const prevLen = totalCount;
                tvDisplayLimit += 60;
                renderCurrentCategory().then(() => {
                    const cards = cardsGrid.querySelectorAll('.tv-channel-card');
                    if (cards[prevLen]) setFocus(cards[prevLen]);
                });
            });
            btn.addEventListener('focus', () => setFocus(btn));
            wrap.appendChild(btn);
            cardsGrid.appendChild(wrap);
        }

        if (currentCategory === 'tv') {
            const epgInfo = epgMeta.updatedAt
                ? ` • Телегид ${formatClockTime(epgMeta.updatedAt)}`
                : (epgMeta.loading ? ' • Загрузка телегида...' : '');
            matchCounter.textContent = `${overallCount} каналов${epgInfo}`;
        } else {
            matchCounter.textContent = currentCategory === 'channels' ? `${overallCount} каналов` : `${overallCount} событий`;
        }

        if (totalCount === 0) {
            const emptyTitle = currentCategory === 'tv'
                ? 'Каналы по вашему запросу не найдены'
                : 'Нет запланированных матчей в этом разделе';
            const emptyDesc = currentCategory === 'tv'
                ? 'Попробуйте изменить поисковый запрос или выбрать другую категорию.'
                : 'Выберите другой раздел меню или переключите фильтр лиги.';
            cardsGrid.innerHTML = `
                <div class="live-empty-banner">
                    <div class="live-empty-icon">${currentCategory === 'tv' ? '📺' : '⚽'}</div>
                    <div class="live-empty-info">
                        <h2 class="live-empty-title">${emptyTitle}</h2>
                        <p class="live-empty-desc">${emptyDesc}</p>
                    </div>
                </div>
            `;
        }

        // Keep focus on nav-btn if user is navigating the top menu
        if (focusedElement && cardsGrid.contains(focusedElement)) {
            const firstCard = cardsGrid.querySelector('.focusable');
            if (firstCard) setFocus(firstCard);
        } else if (!focusedElement) {
            const activeNav = categoriesNav.querySelector('.nav-btn.active') || categoriesNav.querySelector('.nav-btn');
            if (activeNav) setFocus(activeNav);
        }
    }

    function switchFilter(filterKey) {
        currentFilter = filterKey;
        tvDisplayLimit = 60;
        const pillButtons = filterPills.querySelectorAll('.pill-btn');
        pillButtons.forEach(btn => {
            if (btn.dataset.filter === filterKey) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        renderCurrentCategory();
    }

    // Master Navigation Category Switcher
    async function switchCategory(cat, keepNavFocus = true) {
        currentCategory = cat;
        currentFilter = 'all';
        tvDisplayLimit = 60;

        if (tvSearchWrap) {
            tvSearchWrap.style.display = (cat === 'tv') ? 'flex' : 'none';
            if (cat !== 'tv' && tvSearchInput && tvSearchInput.value) {
                tvSearchInput.value = '';
                tvSearchQuery = '';
                if (btnTvSearchClear) btnTvSearchClear.classList.add('hidden');
            }
        }

        const viewport = document.getElementById('contentViewport');
        if (viewport) viewport.scrollTop = 0;

        const navButtons = categoriesNav.querySelectorAll('.nav-btn');
        let activeNavBtn = null;
        navButtons.forEach(btn => {
            if (btn.dataset.cat === cat) {
                btn.classList.add('active');
                activeNavBtn = btn;
            } else {
                btn.classList.remove('active');
            }
        });

        if (keepNavFocus && activeNavBtn) {
            setFocus(activeNavBtn);
        }

        // Setup filter pills dynamically
        if (cat === 'live' || cat === 'channels') {
            filterPills.style.display = 'none';
        } else if (cat === 'tv') {
            filterPills.style.display = 'flex';
            filterPills.innerHTML = generalTvCategories.map((c, idx) =>
                `<button class="pill-btn ${idx === 0 ? 'active' : ''} focusable" data-filter="${c.id}" tabindex="0">${c.icon} ${escapeHtml(c.name)}</button>`
            ).join('');
        } else if (cat === 'today') {
            filterPills.style.display = 'flex';
            filterPills.innerHTML = `
                <button class="pill-btn active focusable" data-filter="all" tabindex="0">Все матчи</button>
                <button class="pill-btn focusable" data-filter="live" tabindex="0">🔴 В эфире</button>
            `;
        } else if (cat === 'future') {
            filterPills.style.display = 'flex';
            filterPills.innerHTML = `
                <button class="pill-btn active focusable" data-filter="all" tabindex="0">Все турниры</button>
                <button class="pill-btn focusable" data-filter="today" tabindex="0">⏰ Сегодня</button>
                <button class="pill-btn focusable" data-filter="uefa" tabindex="0">🇪🇺 Еврокубки</button>
                <button class="pill-btn focusable" data-filter="russia" tabindex="0">🇷🇺 Россия</button>
                <button class="pill-btn focusable" data-filter="england" tabindex="0">🏴󠁧󠁢󠁥󠁮󠁧󠁿 Англия</button>
                <button class="pill-btn focusable" data-filter="spain" tabindex="0">🇪🇸 Испания</button>
                <button class="pill-btn focusable" data-filter="italy" tabindex="0">🇮🇹 Италия</button>
                <button class="pill-btn focusable" data-filter="germany" tabindex="0">🇩🇪 Германия</button>
                <button class="pill-btn focusable" data-filter="france" tabindex="0">🇫🇷 Франция</button>
                <button class="pill-btn focusable" data-filter="other" tabindex="0">🌍 Другие</button>
            `;
        }

        const titles = {
            live: '🔴 Футбольные матчи в прямом эфире',
            today: '⏰ Футбол: Расписание матчей на Сегодня',
            channels: '⚽ Спортивные телеканалы Full HD',
            tv: '📺 ТВ Каналы (Россия) и Телегид',
            future: '📅 Будущие трансляции (сегодня и на неделю)'
        };
        sectionTitle.textContent = titles[cat] || 'Футбольные трансляции';

        cardsGrid.innerHTML = `
            <div class="player-loader" style="position: static; transform: none; margin: 40px auto; grid-column: 1 / -1;">
                <div class="spinner"></div>
                <div class="loader-text">Загрузка футбольного расписания...</div>
            </div>
        `;

        try {
            await renderCurrentCategory();
        } catch (renderErr) {
            console.error('[Render Error]:', renderErr);
            if (cardsGrid) {
                cardsGrid.innerHTML = `
                    <div class="live-empty-banner">
                        <div class="live-empty-icon">⚠️</div>
                        <div class="live-empty-info">
                            <h2 class="live-empty-title">Не удалось загрузить расписание матчей</h2>
                            <p class="live-empty-desc">Проверьте интернет-соединение или перейдите в раздел «ТВ каналы» для просмотра прямых эфиров.</p>
                        </div>
                    </div>
                `;
            }
        }
    }

    // Render contents for current category and filter
    async function renderCurrentCategory() {
        const now = new Date();

        // 1. SPORTS TV CHANNELS TAB
        if (currentCategory === 'channels') {
            renderSections([
                {
                    title: null,
                    items: tvChannels
                }
            ]);
            return;
        }

        // 1.5 GENERAL RUSSIAN TV CHANNELS TAB
        if (currentCategory === 'tv') {
            if (generalTvChannels.length === 0) {
                await loadGeneralTvChannels();
            }
            let items = (currentFilter && currentFilter !== 'all')
                ? generalTvChannels.filter(c => c.category === currentFilter)
                : generalTvChannels;
            const q = (tvSearchQuery || '').trim().toLowerCase().replace(/ё/g, 'е');
            if (q) {
                items = items.filter(c => {
                    const nameLow = (c.name || '').toLowerCase().replace(/ё/g, 'е');
                    if (nameLow.includes(q)) return true;
                    if (Array.isArray(c.epgAliases) && c.epgAliases.some(a => a.toLowerCase().replace(/ё/g, 'е').includes(q))) return true;
                    if (Array.isArray(c.matchTerms) && c.matchTerms.some(t => t.toLowerCase().replace(/ё/g, 'е').includes(q))) return true;
                    return false;
                });
            }
            const visibleItems = items.slice(0, tvDisplayLimit);
            renderSections(
                [{ title: null, items: visibleItems }],
                {
                    totalFiltered: items.length,
                    hasMore: items.length > visibleItems.length,
                    remaining: items.length - visibleItems.length
                }
            );
            return;
        }

        // Fetch live football matches from broadcast feed
        const allMatches = await fetchAllLiveMatches();

        // 2. LIVE TAB (Strictly Live Football Matches)
        if (currentCategory === 'live') {
            const liveMatches = allMatches.filter(m => m.isLive);
            const sections = [];

            if (liveMatches.length > 0) {
                sections.push({
                    title: '🔴 МАТЧИ В ПРЯМОМ ЭФИРЕ (ИДЕТ ИГРА)',
                    items: liveMatches
                });
            } else {
                cardsGrid.innerHTML = `
                    <div class="live-empty-banner">
                        <div class="live-empty-icon">⚽</div>
                        <div class="live-empty-info">
                            <h2 class="live-empty-title">Сейчас нет футбольных матчей в прямом эфире</h2>
                            <p class="live-empty-desc">Ближайшие трансляции смотрите в разделах «Сегодня» и «Будущие трансляции», либо включите спортивные «ТВ каналы».</p>
                        </div>
                    </div>
                `;
                matchCounter.textContent = '0 матчей';
                return;
            }

            renderSections(sections);
            return;
        }

        // 3. TODAY TAB (Today's Football Matches)
        if (currentCategory === 'today') {
            let todayMatches = allMatches.filter(m => m.diffDays === 0 || (m.isLive && m.diffDays <= 0));

            if (currentFilter === 'live') {
                todayMatches = todayMatches.filter(m => m.isLive);
            }

            const livePart = todayMatches.filter(m => m.isLive);
            const scheduledPart = todayMatches.filter(m => !m.isLive && !m.isFinished).sort((a, b) => {
                const aTime = (a.startDate && a.startDate.getTime) ? a.startDate.getTime() : 0;
                const bTime = (b.startDate && b.startDate.getTime) ? b.startDate.getTime() : 0;
                return aTime - bTime;
            });
            const finishedPart = todayMatches.filter(m => m.isFinished);

            const sections = [];
            if (livePart.length > 0) {
                sections.push({
                    title: '🔴 СЕЙЧАС В ЭФИРЕ',
                    items: livePart
                });
            }

            if (scheduledPart.length > 0) {
                sections.push({
                    title: `⏰ ВСЕ МАТЧИ СЕГОДНЯ (${formatDateHeader(now).toUpperCase()})`,
                    items: scheduledPart
                });
            }

            if (finishedPart.length > 0 && currentFilter === 'all') {
                sections.push({
                    title: '🏁 ЗАВЕРШЕННЫЕ МАТЧИ',
                    items: finishedPart
                });
            }

            renderSections(sections);
            return;
        }

        // 4. FUTURE TAB: All upcoming scheduled matches today & for the week, distributed by competition
        if (currentCategory === 'future') {
            let futureMatches = allMatches.filter(m => !m.isLive && !m.isFinished && m.diffDays >= 0 && m.diffDays <= 8);

            if (currentFilter === 'today') {
                futureMatches = futureMatches.filter(m => m.diffDays === 0);
            } else if (currentFilter !== 'all') {
                futureMatches = futureMatches.filter(m => m.tournament && m.tournament.groupKey === currentFilter);
            }

            const groupsMap = {};
            futureMatches.forEach(m => {
                const key = m.tournament ? m.tournament.groupKey : 'other';
                const title = m.tournament ? m.tournament.groupTitle : '🌍 ДРУГИЕ ЧЕМПИОНАТЫ И КУБКИ';
                const order = m.tournament ? m.tournament.order : 99;

                if (!groupsMap[key]) {
                    groupsMap[key] = {
                        title: title,
                        order: order,
                        items: []
                    };
                }
                groupsMap[key].items.push(m);
            });

            Object.values(groupsMap).forEach(g => {
                g.items.sort((a, b) => {
                    const aTime = (a.startDate && a.startDate.getTime) ? a.startDate.getTime() : 0;
                    const bTime = (b.startDate && b.startDate.getTime) ? b.startDate.getTime() : 0;
                    return aTime - bTime;
                });
            });

            const sortedSections = Object.values(groupsMap).sort((a, b) => a.order - b.order);

            renderSections(sortedSections);
            return;
        }
    }

    // Prematch Dialog
    function openPrematch(item) {
        prematchItem = item;
        prematchLeague.textContent = item.league || 'ФУТБОЛЬНЫЙ МАТЧ';
        prematchTime.textContent = item.statusText || 'Скоро';

        prematchName1.textContent = item.team1.name;
        prematchName2.textContent = item.team2.name;
        prematchLogo1.src = item.team1.logo || 'img/channels/match-tv.png';
        prematchLogo2.src = item.team2.logo || 'img/channels/match-tv.png';

        prematchBroadcastText.innerHTML = `📺 Прямая трансляция матча в <strong>1080p Full HD</strong> начнется за 15 минут до стартового свистка.`;
        btnWatchChannel.textContent = `📺 Смотреть спортивные ТВ каналы`;

        prematchModal.classList.remove('hidden');
        setFocus(btnWatchChannel);
    }

    function closePrematch() {
        prematchModal.classList.add('hidden');
        if (prematchItem) {
            const card = document.querySelector(`.match-card[data-id="${prematchItem.id}"]`);
            if (card) setFocus(card);
        }
        prematchItem = null;
    }

    btnWatchChannel.addEventListener('click', () => {
        closePrematch();
        switchCategory('channels');
    });

    btnClosePrematch.addEventListener('click', () => {
        closePrematch();
    });


    // =========================================================================
    // Dynamic Stream Harvester & Autonomous Self-Healing Resolver
    // =========================================================================
    const DYNAMIC_CACHE_KEY = 'footdroid_dynamic_streams_v10';
    let dynamicStreamPool = {};

    try {
        localStorage.removeItem('footdroid_dynamic_streams_v7');
        localStorage.removeItem('footdroid_dynamic_streams_v8');
        localStorage.removeItem('footdroid_dynamic_streams_v9');
        localStorage.removeItem('footdroid_cached_channels_v2');
        const cached = localStorage.getItem(DYNAMIC_CACHE_KEY);
        if (cached) dynamicStreamPool = JSON.parse(cached);
    } catch(e) {}

    // Verified Channel Clusters (Cleaned of dead hosts; HTTPS & Native fallbacks prioritized)
    const CLUSTER_FALLBACKS = {
        'ch-matchtv': [
            { name: '⚡ Резерв 1 (Официальный HTTPS)', url: 'https://bl.video.matchtv.ru/media/playlist/free_d46d0cf1712c0542ec7fd4f0808f600a_hd/17_89756005/1080/e6bef86de8a133cd7b27deb040758a00/4796141934.m3u8' },
            { name: '⚡ Резерв 2 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-d3098523a4409835/video.m3u8' },
            { name: '⚡ Резерв 3 (Direct HD)', url: 'http://178.134.1.158:8081/matchtv/index.m3u8' },
            { name: '⚡ Резерв 4 (Веб-поток)', url: 'https://liveone.top/stream3/mtv.php', isIframe: true }
        ],
        'ch-premier': [
            { name: '⚡ Резерв 1 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-ee3651e1e7ce5cbf/video.m3u8' },
            { name: '⚡ Резерв 2 (Direct HD)', url: 'http://185.23.80.23:8080/MATCH_PREMIER/index.m3u8' },
            { name: '⚡ Резерв 3 (APK Native HD)', url: 'https://t5.ultrastream.vip/matchprem/index.m3u8' },
            { name: '⚡ Резерв 4 (Веб-поток)', url: 'https://liveone.top/stream3/mp.php', isIframe: true },
            { name: '⚡ Резерв 5 (Веб P2P)', url: 'https://liveone.top/stream2/mp.php', isIframe: true }
        ],
        'ch-okko': [
            { name: '⚡ Сервер 1 (APK Native HD)', url: 'https://t6.ultrastream.vip/okkosport/index.m3u8' },
            { name: '⚡ Сервер 2 (Веб-поток)', url: 'https://liveone.top/stream3/okkosport.php', isIframe: true },
            { name: '⚡ Сервер 3 (Веб P2P)', url: 'https://liveone.top/stream2/okkosport.php', isIframe: true }
        ],
        'ch-futbol1': [
            { name: '⚡ Сервер 1 (Direct HD)', url: 'http://185.121.1.163:8083/FootballHD/index.m3u8' },
            { name: '⚡ Резерв 2 (APK Native HD)', url: 'https://t5.ultrastream.vip/m1_laliga/index.m3u8' },
            { name: '⚡ Резерв 3 (Веб-поток)', url: 'https://liveone.top/stream3/m1.php', isIframe: true },
            { name: '⚡ Резерв 4 (Веб P2P)', url: 'https://liveone.top/stream2/m1.php', isIframe: true }
        ],
        'ch-futbol2': [
            { name: '⚡ Сервер 1 (APK Native HD)', url: 'https://t5.ultrastream.vip/m2_laliga/index.m3u8' },
            { name: '⚡ Резерв 2 (Веб-поток)', url: 'https://liveone.top/stream3/m2.php', isIframe: true },
            { name: '⚡ Резерв 3 (Веб P2P)', url: 'https://liveone.top/stream2/m2.php', isIframe: true }
        ],
        'ch-futbol3': [
            { name: '⚡ Сервер 1 (Direct HD)', url: 'http://185.57.68.33/110/index.m3u8' },
            { name: '⚡ Резерв 2 (Direct 176 HD)', url: 'http://176.100.46.245:90/matchfootball3/index.m3u8' },
            { name: '⚡ Резерв 3 (APK Native HD)', url: 'https://t5.ultrastream.vip/m3_laliga/index.m3u8' },
            { name: '⚡ Резерв 4 (Веб-поток)', url: 'https://liveone.top/stream3/m3.php', isIframe: true },
            { name: '⚡ Резерв 5 (Веб P2P)', url: 'https://liveone.top/stream2/m3.php', isIframe: true }
        ],
        'ch-setanta1': [
            { name: '⚡ Сервер 1 (Direct HD)', url: 'http://178.134.1.158:8081/setanta1/index.m3u8' },
            { name: '⚡ Резерв 2 (APK Native HD)', url: 'https://t5.ultrastream.vip/Setanta1_La_Liga/index.m3u8' },
            { name: '⚡ Резерв 3 (Веб-поток)', url: 'https://liveone.top/stream3/setanta1.php', isIframe: true },
            { name: '⚡ Резерв 4 (Веб P2P)', url: 'https://liveone.top/stream2/setanta1.php', isIframe: true }
        ],
        'ch-setanta2': [
            { name: '⚡ Сервер 1 (Direct HD)', url: 'http://85.117.61.84/setanta2/index.m3u8' },
            { name: '⚡ Резерв 2 (Setanta 3 HD)', url: 'http://85.117.61.84/setanta3/index.m3u8' },
            { name: '⚡ Резерв 3 (Веб-поток)', url: 'https://liveone.top/stream3/setanta2.php', isIframe: true },
            { name: '⚡ Резерв 4 (Веб P2P)', url: 'https://liveone.top/stream2/setanta2.php', isIframe: true }
        ],
        'ch-bt5': [
            { name: '⚡ Резерв 1 (Белтелеком HTTPS)', url: 'https://edge55.dc.beltelecom.by/ngtrk/smil:belarus5.smil/playlist.m3u8' },
            { name: '⚡ Резерв 2 (Белтелеком 2 HTTPS)', url: 'https://ngtrk.dc.beltelecom.by/ngtrk/_definst_/smil:belarus5.smil/playlist.m3u8' },
            { name: '⚡ Резерв 3 (Белтелеком 3 HTTPS)', url: 'https://edge50.dc.beltelecom.by/ngtrk/_definst_/smil:belarus5.smil/index.m3u8' },
            { name: '⚡ Резерв 4 (Веб / P2P)', url: 'https://liveone.top/stream2/b5.php', isIframe: true }
        ],
        'ch-wwe': [
            { name: '⚡ Резерв HD', url: 'https://aka-live1050.delivery.roku.com/34b065a4-682e-4e46-97f1-5c9a26aab12a/t2-origin/out/v1/live_720.m3u8' }
        ],
        'ch-euro1': [
            { name: '⚡ Резерв 1 (HTTPS Full HD)', url: 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1/live.livx/playlist.m3u8' },
            { name: '⚡ Резерв 2 (Direct HD)', url: 'http://31.148.5.241/Eurosport_1_HD/index.m3u8' },
            { name: '⚡ Резерв 3 (Direct 141 HD)', url: 'http://141.94.193.53:80/Eurosport_1_HD/index.m3u8' },
            { name: '⚡ Резерв 4 (Direct 178 HD)', url: 'http://178.134.1.158:8081/eurosport/index.m3u8' }
        ],
        'ch-euro2': [
            { name: '⚡ Резерв 1 (HTTPS Full HD)', url: 'https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2/live.livx/playlist.m3u8' },
            { name: '⚡ Резерв 2 (Direct 141 HD)', url: 'http://141.94.193.53:80/Eurosport_2_HD/index.m3u8' }
        ],
        'ch-khl': [
            { name: '⚡ Резерв 1 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-e3d23fc7511b5fcd/video.m3u8' },
            { name: '⚡ Резерв 2 (OTCNet Hockey HTTPS)', url: 'https://live-3.otcnet.ru/hockey/index.m3u8' },
            { name: '⚡ Резерв 3 (Веб / VK)', url: 'https://liveone.top/stream3/khl.php', isIframe: true }
        ],
        'ch-viju': [
            { name: '⚡ Сервер 1 (Direct 178 HD)', url: 'http://178.134.1.158:8081/viasatsport/index.m3u8' }
        ],
        'ch-udar': [],
        'ch-boxtv': [],
        'ch-mmatv': [
            { name: '⚡ Резерв 1 (Sofast HTTPS)', url: 'https://streams2.sofast.tv/vglive-sk-462904/playlist.m3u8' }
        ],
        'ch-sportivny': [
            { name: '⚡ Сервер 1 (OTCNet HTTPS)', url: 'https://live-3.otcnet.ru/sportivny/index.m3u8' },
            { name: '⚡ Резерв 2 (Веб / P2P)', url: 'https://liveone.top/stream2/starttv.php', isIframe: true }
        ],
        'ch-boets': [
            { name: '⚡ Сервер 1 (APK Native HD)', url: 'https://t7.ultrastream.vip/mboyets/index.m3u8' },
            { name: '⚡ Сервер 2 (Веб / VK)', url: 'https://liveone.top/stream3/mboyets.php', isIframe: true }
        ],
        'ch-strana': [
            { name: '⚡ Сервер 1 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-6db4f59c21aec361/video.m3u8' }
        ],
        'ch-igra': [
            { name: '⚡ Сервер 1 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-1bfac9df3d938c1f/video.m3u8' }
        ],
        'ch-arena': [
            { name: '⚡ Сервер 1 (Flussonic HTTPS)', url: 'https://flussonic.mkpnet.ru/tv-9dda1dd9d740a9a4/video.m3u8' },
            { name: '⚡ Резерв 2 (Direct HD)', url: 'http://31.148.5.241/kanal_3/index.m3u8' },
            { name: '⚡ Резерв 3 (APK Native HD)', url: 'https://t7.ultrastream.vip/marena/index.m3u8' }
        ]
    };

    const M3U_CHANNEL_MATCHERS = [
        { id: 'ch-matchtv', terms: ['матч тв', 'матч!', 'match tv', 'match!'], exclude: ['премьер', 'premier', 'футбол', 'football', 'боец', 'boets', 'арена', 'arena', 'игра', 'igra', 'страна', 'strana', 'планета', 'planeta', 'ultra', 'match4'] },
        { id: 'ch-premier', terms: ['матч премьер', 'матч! премьер', 'match premier', 'match! premier'] },
        { id: 'ch-okko', terms: ['okko спорт', 'окко спорт', 'okko sport'], exclude: ['setanta'] },
        { id: 'ch-futbol1', terms: ['матч! футбол 1', 'матч футбол 1', 'match! football 1', 'match football 1'] },
        { id: 'ch-futbol2', terms: ['матч! футбол 2', 'матч футбол 2', 'match! football 2', 'match football 2'] },
        { id: 'ch-futbol3', terms: ['матч! футбол 3', 'матч футбол 3', 'match! football 3', 'match football 3'] },
        { id: 'ch-setanta1', terms: ['setanta sports 1', 'setanta 1', 'сетанта 1'], exclude: ['ukraine', 'setanta 2', 'setanta 3'] },
        { id: 'ch-setanta2', terms: ['setanta sports 2', 'setanta 2', 'сетанта 2'], exclude: ['ukraine'] },
        { id: 'ch-bt5', terms: ['беларусь 5', 'belarus 5'] },
        { id: 'ch-euro1', terms: ['eurosport 1', 'евроспорт 1'], exclude: ['polska', 'hungary', 'czech', 'romania', 'bulgaria', 'serbia', 'spain', 'portugal', 'germany', 'turkiye'] },
        { id: 'ch-euro2', terms: ['eurosport 2', 'евроспорт 2'], exclude: ['polska', 'hungary', 'czech', 'romania', 'bulgaria', 'serbia', 'spain', 'portugal', 'germany', 'turkiye'] },
        { id: 'ch-khl', terms: ['khl prime', 'кхл prime', 'кхл прайм', 'кхл khl', 'кхл тв', 'khl'], exclude: ['nhl', 'нхл'] },
        { id: 'ch-viju', terms: ['viju+ sport', 'viju sport', 'viasat sport'] },
        { id: 'ch-udar', terms: ['удар', 'udar'], exclude: ['муз', 'кино', 'фильм'] },
        { id: 'ch-boxtv', terms: ['бокс тв', 'бокс!', 'box tv'], exclude: ['juke', 'radio', 'music', 'film', 'movie', 'asian', 'fast', 'fightbox', 'cast'] },
        { id: 'ch-mmatv', terms: ['mma-tv', 'mma tv'] },
        { id: 'ch-sportivny', terms: ['спортивный', 'sportivny'] },
        { id: 'ch-boets', terms: ['матч! боец', 'матч боец', 'match! boets'] },
        { id: 'ch-strana', terms: ['матч! страна', 'матч страна', 'match! strana'] },
        { id: 'ch-igra', terms: ['матч! игра', 'матч игра', 'match! igra'] },
        { id: 'ch-arena', terms: ['матч! арена', 'матч арена', 'match! arena'] }
    ];

    function normGeneralTvTitle(s) {
        return String(s || '')
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/\b(hd|uhd|4k|fhd|sd|\+0|\+2|\+4|\+7|orig)\b/gi, ' ')
            .replace(/[^a-zа-я0-9]+/g, '');
    }

    const DYNAMIC_SERIAL_WATCHERS = [
        'солдат', 'глухар', 'универ', 'интерн', 'кухн', 'сашатан',
        'бригад', 'папины дочк', 'физрук', 'южный парк', 'south park',
        'реальные пацан', 'ералаш', 'маша и медвед', 'ворон', 'сват'
    ];

    async function harvestOnlineStreams() {
        console.log('[StreamHarvester] Automated online discovery started...');
        // 1. Refresh latest verified channels.json from GitHub cloud first
        await loadDynamicChannels();

        // Build fast lookup map for general Russian TV channels (norm name/alias -> channel)
        const generalLookup = new Map();
        generalTvChannels.forEach(ch => {
            const keys = new Set();
            keys.add(normGeneralTvTitle(ch.name));
            (ch.matchTerms || []).forEach(t => keys.add(normGeneralTvTitle(t)));
            (ch.epgAliases || []).forEach(t => keys.add(normGeneralTvTitle(t)));
            keys.forEach(k => {
                if (k && k.length >= 2) {
                    if (!generalLookup.has(k)) generalLookup.set(k, []);
                    generalLookup.get(k).push(ch);
                }
            });
        });

        const freshThisRun = {};
        const recordFresh = (chId, url, label) => {
            if (!chId || !url || url.includes('stream.mcquack.net') || url.includes('stream8.cinerama.uz')) return;
            if (!freshThisRun[chId]) freshThisRun[chId] = [];
            if (!freshThisRun[chId].some(s => s.url === url)) {
                freshThisRun[chId].push({ name: label, url });
            }
        };

        const endpoints = [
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
            'https://raw.githubusercontent.com/substanc1/iptv-russia/main/streams/ru_tvteleport.m3u'
        ];

        for (const ep of endpoints) {
            try {
                let text = '';
                try {
                    const res = await fetchWithTimeout(ep, {}, 7500);
                    if (res.ok) text = await res.text();
                } catch (_) {}
                if (!text && isNativeAndroid && window.AndroidBridge && typeof window.AndroidBridge.fetchNative === 'function') {
                    try { text = window.AndroidBridge.fetchNative(ep) || ''; } catch (_) {}
                }
                if (!text) continue;

                const lines = text.split('\n');
                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    if (!line.startsWith('#EXTINF')) continue;
                    const low = line.toLowerCase();
                    if (low.includes('18+') || low.includes('adult') || low.includes('xxx') || low.includes('радио') || low.includes('radio')) continue;
                    let nextUrl = null;
                    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
                        const cand = lines[j].trim();
                        if (cand.startsWith('#EXTINF')) break;
                        if (cand.startsWith('http')) {
                            nextUrl = cand;
                            break;
                        }
                    }
                    if (!nextUrl || nextUrl.includes('stream.mcquack.net') || nextUrl.includes('stream8.cinerama.uz')) continue;

                    // Match sports channels
                    for (const matcher of M3U_CHANNEL_MATCHERS) {
                        const hasMatch = matcher.terms.some(t => low.includes(t));
                        const hasExclude = matcher.exclude && matcher.exclude.some(e => low.includes(e));
                        if (hasMatch && !hasExclude) {
                            recordFresh(matcher.id, nextUrl, nextUrl.startsWith('https://') ? '⚡ Онлайн HTTPS' : '⚡ Онлайн Резерв');
                        }
                    }

                    // Match general Russian TV channels (skip timeshift duplicates)
                    if (!/\(\+[1-9]\)|\(\s*-[1-9]\s*\)/.test(low)) {
                        const commaIdx = line.lastIndexOf(',');
                        const rawTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
                        const rawLow = rawTitle.toLowerCase();
                        const nk = normGeneralTvTitle(rawTitle);
                        const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
                        const harvestedLogo = logoMatch ? logoMatch[1].trim() : '';

                        if (nk && generalLookup.has(nk)) {
                            generalLookup.get(nk).forEach(gCh => {
                                recordFresh(gCh.id, nextUrl, nextUrl.startsWith('https://') ? '⚡ Автопоток HTTPS' : '⚡ Автопоток HD');
                                if (!gCh.logo && harvestedLogo) gCh.logo = harvestedLogo;
                            });
                        } else if (nk && rawTitle && !rawLow.includes('iptv.org.ua') && !rawLow.includes('веб-камера') && !rawLow.includes('проспект') && DYNAMIC_SERIAL_WATCHERS.some(w => rawLow.includes(w))) {
                            // Dynamically discover newly appearing 24/7 serial/cartoon channels (e.g., Солдаты, Глухарь, Интерны, Универ)
                            const dynId = 'tv-dyn-' + nk.slice(0, 24);
                            let existing = generalTvChannels.find(c => c.id === dynId);
                            if (!existing) {
                                existing = {
                                    id: dynId,
                                    name: rawTitle,
                                    category: 'series',
                                    logo: harvestedLogo,
                                    tgId: '',
                                    iptvxId: '',
                                    epgAliases: [rawTitle],
                                    matchTerms: [rawLow],
                                    streams: [{ name: '⚡ Автопоток HD', url: nextUrl }],
                                    isChannel: true,
                                    isGeneralTv: true
                                };
                                generalTvChannels.unshift(existing);
                                generalLookup.set(nk, [existing]);
                            }
                            recordFresh(dynId, nextUrl, '⚡ Автопоток HD');
                        }
                    }
                }
            } catch (err) {
                console.warn('[StreamHarvester] Query to ' + ep + ' skipped:', err.message);
            }
        }

        // Merge fresh streams while preserving verified HTTPS streams from cloud tv_streams_live.json
        Object.keys(freshThisRun).forEach(chId => {
            const freshList = freshThisRun[chId];
            if (freshList && freshList.length > 0) {
                const freshHttps = freshList.filter(s => s.url && s.url.startsWith('https://'));
                const curHttps = (dynamicStreamPool[chId] || []).filter(s => s && s.url && s.url.startsWith('https://') && !freshHttps.some(f => f.url === s.url));
                const freshHttp = freshList.filter(s => s.url && !s.url.startsWith('https://'));
                dynamicStreamPool[chId] = [...freshHttps, ...curHttps, ...freshHttp].slice(0, 8);
            }
        });

        try {
            localStorage.setItem(DYNAMIC_CACHE_KEY, JSON.stringify(dynamicStreamPool));
        } catch(e) {}
    }

    function addStreamToPool(channelId, url, name) {
        if (!url || typeof url !== 'string') return;
        if (url.includes('stream.mcquack.net')) return;
        if (!dynamicStreamPool[channelId]) dynamicStreamPool[channelId] = [];
        if (!dynamicStreamPool[channelId].some(s => s.url === url)) {
            dynamicStreamPool[channelId].unshift({ name: name || '⚡ Онлайн Резерв', url: url });
        }
    }

    // Session Blacklist of Inactive / Broken Stream URLs (Never shown to the user)
    const deadStreamUrls = new Set();

    function buildUnifiedStreamPool(item) {
        const directHttpsPool = [];
        const nativeHttpsPool = [];
        const iframePool = [];
        const httpPool = [];
        const seenUrls = new Set();
        const isHttpsWeb = !isNativeAndroid && window.location.protocol === 'https:';
        const isHlsJsBrowser = !isNativeAndroid && typeof Hls !== 'undefined' && Hls.isSupported();

        const addCandidate = (url, name, isIframe = false, rawUrl = null) => {
            if (!url || typeof url !== 'string') return;
            const cleanUrl = url.trim();
            if (deadStreamUrls.has(cleanUrl) || seenUrls.has(cleanUrl)) return;
            if (cleanUrl.includes('stream.mcquack.net') || cleanUrl.includes('stream8.cinerama.uz')) return;
            // In web browsers without native UA override, raw ultrastream.vip URLs return HTTP 403
            if (!isNativeAndroid && !isIframe && cleanUrl.includes('ultrastream.vip')) return;
            // In web browsers, matchtvlive.com, smotrimatch.com and liveone.top/PT/ send X-Frame-Options: DENY
            if (!isNativeAndroid && isIframe && (cleanUrl.includes('matchtvlive.com') || cleanUrl.includes('smotrimatch.com') || cleanUrl.includes('liveone.top/PT/'))) return;

            seenUrls.add(cleanUrl);
            const entry = {
                name: name || ((directHttpsPool.length + iframePool.length + httpPool.length) === 0 ? '⚡ Основной поток' : `⚡ Резерв ${directHttpsPool.length + iframePool.length + httpPool.length}`),
                url: cleanUrl,
                isIframe: !!isIframe,
                rawUrl: rawUrl || null
            };
            if (isIframe) {
                iframePool.push(entry);
            } else if (cleanUrl.startsWith('https://')) {
                // Origin-strict CDNs (e.g. fs.uplink.kz) fail on XHR with Origin in Hls.js, but play natively on Safari/iPad/APK
                if (isHlsJsBrowser && cleanUrl.includes('fs.uplink.kz')) {
                    nativeHttpsPool.push(entry);
                } else {
                    directHttpsPool.push(entry);
                }
            } else {
                httpPool.push(entry);
            }
        };

        // 1. Dynamically harvested fresh streams first (so renewed tokens always win)
        if (item.isChannel && dynamicStreamPool[item.id]) {
            dynamicStreamPool[item.id].forEach(s => addCandidate(s.url, s.name, !!s.isIframe, s.rawUrl));
        }

        // 2. Primary bundled item streams
        if (Array.isArray(item.streams)) {
            item.streams.forEach(s => addCandidate(s.url, s.name, s.isIframe, s.rawUrl));
        }

        // 3. Verified Channel Cluster Streams
        if (item.isChannel && CLUSTER_FALLBACKS[item.id]) {
            CLUSTER_FALLBACKS[item.id].forEach(s => addCandidate(s.url, s.name, !!s.isIframe, s.rawUrl));
        }

        // On HTTPS web pages, Mixed Content blocks http:// streams - prioritize Direct HTTPS HLS -> Web Fallback -> Native-only HTTPS
        if (isHttpsWeb) {
            item._hasSkippedHttpStreams = httpPool.length > 0 && directHttpsPool.length === 0 && nativeHttpsPool.length === 0 && iframePool.length === 0;
            return [...directHttpsPool, ...iframePool, ...nativeHttpsPool];
        }

        return [...directHttpsPool, ...httpPool, ...nativeHttpsPool, ...iframePool];
    }

    // Auto-search for new streams if current pool is failing
    async function autoSearchStreamsForActiveMatch() {
        if (!currentMatch) return false;
        playerLoader.classList.remove('hidden');
        const spinner = playerLoader.querySelector('.spinner');
        if (spinner) spinner.style.display = 'block';
        loaderText.innerHTML = `
            <div style="font-size: 1.15rem; font-weight: 700; color: #38bdf8; margin-bottom: 6px;">⚡ Автоматический поиск рабочего потока...</div>
            <div style="font-size: 0.9rem; color: #94a3b8;">Опрос облачных зеркал и свежих плейлистов...</div>
        `;

        // 1. Refresh channels & playlists from GitHub
        await harvestOnlineStreams();

        if (currentMatch.isChannel) {
            const updatedChannel = (currentMatch.isGeneralTv
                ? generalTvChannels.find(c => c.id === currentMatch.id)
                : tvChannels.find(c => c.id === currentMatch.id)) || currentMatch;
            const updatedPool = buildUnifiedStreamPool(updatedChannel);
            if (updatedPool && updatedPool.length > 0) {
                currentMatch.streams = updatedPool;
                currentStreamIndex = 0;
                renderServerButtons();
                playStream(0, false);
                return true;
            }
        } else {
            // 2. If it's a match, re-fetch matchlist + tournament fallback channels
            try {
                const domains = cachedApiDomains && cachedApiDomains.length > 0 ? cachedApiDomains : DEFAULT_API_DOMAINS;
                let freshMatches = null;
                for (const d of domains) {
                    try {
                        const r = await fetchWithTimeout(`https://${d}/api/matchlist?limit=500`, {}, 4500);
                        if (r.ok) {
                            freshMatches = await r.json();
                            if (Array.isArray(freshMatches) && freshMatches.length > 0) break;
                        }
                    } catch (_) {}
                }
                if (Array.isArray(freshMatches)) {
                    const homeTarget = (currentMatch.team1 ? currentMatch.team1.name : '').toLowerCase();
                    const awayTarget = (currentMatch.team2 ? currentMatch.team2.name : '').toLowerCase();
                    const matched = freshMatches.find(m => {
                        const h = (m.home || m.home_en || '').toLowerCase();
                        const a = (m.away || m.away_en || '').toLowerCase();
                        return (m.id && m.id === currentMatch.rawId) || (h && homeTarget && h.includes(homeTarget)) || (a && awayTarget && a.includes(awayTarget));
                    });

                    if (matched && matched.stream) {
                        const freshCandidates = [];
                        const addFresh = (name, url, isIframe = false) => {
                            if (url && !freshCandidates.some(s => s.url === url)) {
                                freshCandidates.push({ name, url, isIframe });
                            }
                        };
                        const mappedList = mapStreamWrapperToChannelUrls(matched.stream);
                        mappedList.forEach(mc => addFresh(`📺 ${mc.name}`, mc.url, false));
                        const newUrl = resolveCdn3Fast(matched.stream);
                        if (newUrl.includes('.m3u8') || newUrl.includes('.mp4')) {
                            addFresh('⚡ Свежий автопоток', newUrl, false);
                        }
                        if (matched.stream.includes('liveone.top/stream2/') || matched.stream.includes('liveone.top/stream3/')) {
                            addFresh('⚡ Свежий веб-поток', matched.stream, true);
                        } else if (matched.stream.includes('matchtvlive.com/CDN3/') || matched.stream.includes('smotrimatch.com/CDN3/')) {
                            const fn = matched.stream.split('/').pop().split('?')[0].toLowerCase();
                            const embedFile = (fn === 'okko-sport.php' || fn === 'footballokko.php') ? 'okkosport.php' : fn;
                            addFresh('⚡ Свежий веб-поток', `https://liveone.top/stream3/${embedFile}`, true);
                            addFresh('⚡ Свежий резерв P2P', `https://liveone.top/stream2/${embedFile}`, true);
                        }
                        const validPool = buildUnifiedStreamPool({ streams: freshCandidates });
                        if (validPool.length > 0) {
                            currentMatch.streams.push(...validPool);
                            currentStreamIndex = currentMatch.streams.length - validPool.length;
                            renderServerButtons();
                            playStream(currentStreamIndex, false);
                            return true;
                        }
                    }
                }
            } catch (err) {
                console.warn('[StreamEngine] Match re-fetch error:', err);
            }
        }
        return false;
    }

    // Initialize background harvester
    setTimeout(harvestOnlineStreams, 1500);
    setInterval(harvestOnlineStreams, 15 * 60 * 1000);

    // Native Hybrid Player Bridge (Hardware MediaPlayer + Embedded WebView on Android APK)
    function launchNativePlayerIfAndroid(title, streamsList, startIndex, epgSummary) {
        if (!isNativeAndroid || !window.AndroidBridge || typeof window.AndroidBridge.playNativeList !== 'function') {
            return false;
        }
        if (!Array.isArray(streamsList) || streamsList.length === 0) return false;

        const expanded = [];
        const seen = new Set();
        const pushUnique = (name, url, isWeb) => {
            if (!url || seen.has(url)) return;
            seen.add(url);
            expanded.push({ name: name || 'Поток', url: url, isWeb: !!isWeb });
        };

        for (const s of streamsList) {
            const raw = s.rawUrl || s.url;
            // Enrich stream3 wrapper pages by extracting real embed & m3u8
            if (raw && raw.includes('liveone.top/stream3/') && typeof window.AndroidBridge.fetchNative === 'function') {
                try {
                    const html = window.AndroidBridge.fetchNative(raw);
                    const extM3u8 = extractStreamFromHtml(html);
                    const extVk = extractIframeFromHtml(html);
                    if (extM3u8) pushUnique('⚡ Основной (Native HD)', extM3u8, false);
                    if (extVk) {
                        const vkAuto = extVk.includes('autoplay=') ? extVk : (extVk + (extVk.includes('?') ? '&autoplay=1' : '?autoplay=1'));
                        pushUnique('⚡ Веб-резерв (VK)', vkAuto, true);
                    }
                } catch (_) {}
            }
            const isWebUrl = !!(s.isIframe
                || (s.url && (s.url.includes('.php') || s.url.includes('vk.ru/') || s.url.includes('vk.com/')
                    || s.url.includes('liveone.top/') || s.url.includes('matchtvlive.com/') || s.url.includes('smotrimatch.com/'))));
            pushUnique(s.name, s.url, isWebUrl);
        }

        if (expanded.length === 0) return false;
        try {
            const idx = Math.max(0, Math.min(startIndex || 0, expanded.length - 1));
            if (typeof window.AndroidBridge.playNativeListWithEpg === 'function') {
                window.AndroidBridge.playNativeListWithEpg(JSON.stringify(expanded), idx, title || 'FootDroid TV', epgSummary || '');
            } else {
                window.AndroidBridge.playNativeList(JSON.stringify(expanded), idx, title || 'FootDroid TV');
            }
            return true;
        } catch (err) {
            console.warn('[NativePlayer] Launch failed:', err);
            return false;
        }
    }

    // Fullscreen TV Video Player Engine
    function openPlayer(item) {
        const fullStreams = buildUnifiedStreamPool(item);
        currentMatch = {
            ...item,
            streams: fullStreams.length > 0 ? fullStreams : (item.streams || []).map(s => ({ ...s }))
        };
        currentStreamIndex = 0;

        const matchTitle = item.isChannel ? item.name : `${item.team1.name} — ${item.team2.name}`;
        const epgOsd = buildEpgOsdSummary(item);
        if (currentMatch.streams.length > 0 && launchNativePlayerIfAndroid(matchTitle, currentMatch.streams, 0, epgOsd)) {
            return;
        }

        playerModal.classList.remove('hidden');
        playerLoader.classList.remove('hidden');
        loaderText.textContent = 'Подключение к трансляции Full HD...';

        playerLeague.textContent = item.isGeneralTv
            ? getCatBadgeLabel(item.category)
            : (item.league || (item.isChannel ? 'ТЕЛЕКАНАЛ' : 'ПРЯМОЙ ЭФИР'));
        playerTitle.textContent = item.isChannel ? item.name : `${item.team1.name} — ${item.team2.name}`;
        playerQualityBadge.textContent = '⚡ Full HD 1080p';

        const metaEl = document.getElementById('playerMatchMeta');
        if (metaEl) {
            if (item.isGeneralTv) {
                metaEl.innerHTML = `<span class="player-meta-info">${escapeHtml(epgOsd || 'Прямой эфир • Русскоязычное ТВ')}</span>`;
            } else if (item.isChannel) {
                metaEl.innerHTML = `<span class="player-meta-info">${item.desc}</span>`;
            } else if (item.isLive) {
                metaEl.innerHTML = `<span class="player-live-badge"><span class="live-dot"></span> ПРЯМОЙ ЭФИР: ${item.statusText || 'Идет игра'}</span> <span class="player-score-highlight">СЧЕТ: ${item.team1.score} : ${item.team2.score}</span>`;
            } else if (item.isFinished) {
                metaEl.innerHTML = `<span class="player-finished-badge">Матч завершен (Счет: ${item.team1.score} : ${item.team2.score})</span>`;
            } else {
                metaEl.innerHTML = `<span class="player-upcoming-badge">⏰ Начало матча: ${item.statusText}. Подготовка к эфиру.</span>`;
            }
        }

        const liveIndicatorBadge = document.querySelector('.player-status-badge');
        if (liveIndicatorBadge) {
            if (item.isChannel || item.isLive) {
                liveIndicatorBadge.innerHTML = '<span class="live-indicator"></span> ПРЯМОЙ ЭФИР';
            } else if (item.isFinished) {
                liveIndicatorBadge.innerHTML = 'МАТЧ ЗАВЕРШЕН';
            } else {
                liveIndicatorBadge.innerHTML = 'ОЖИДАНИЕ НАЧАЛА';
            }
        }

        tvVideo.muted = true;
        if (typeof syncPlayerControlsUI === 'function') syncPlayerControlsUI();

        renderServerButtons();
        playStream(currentStreamIndex);
        showOverlay(4500);
        startStallDetector();
        validateBackgroundMirrors(currentMatch);

        setTimeout(() => {
            const firstCtrl = (btnPlayPause && btnPlayPause.offsetParent !== null) ? btnPlayPause : null;
            const activeServerBtn = serverButtons.querySelector('.server-btn.active') || serverButtons.querySelector('.server-btn');
            if (firstCtrl) {
                setFocus(firstCtrl);
            } else if (activeServerBtn) {
                setFocus(activeServerBtn);
            }
        }, 100);
    }

    // Mirror / Stream Selector Buttons (Auto-updates dynamically when broken streams are pruned)
    function renderServerButtons() {
        serverButtons.innerHTML = '';
        if (!currentMatch.streams || currentMatch.streams.length === 0) return;

        if (currentStreamIndex >= currentMatch.streams.length) {
            currentStreamIndex = 0;
        }

        currentMatch.streams.forEach((stream, idx) => {
            const btn = document.createElement('button');
            btn.className = `server-btn focusable ${idx === currentStreamIndex ? 'active' : ''}`;
            btn.textContent = stream.name || (idx === 0 ? '⚡ Основной поток' : `⚡ Резерв ${idx}`);
            btn.tabIndex = 0;
            btn.setAttribute('data-stream-idx', String(idx));
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (currentStreamIndex !== idx) {
                    currentStreamIndex = idx;
                    renderServerButtons();
                    playStream(idx);
                }
            });
            btn.addEventListener('focus', () => setFocus(btn));
            serverButtons.appendChild(btn);
        });
    }

    function clearPlayerIframe() {
        const existing = document.getElementById('playerIframe');
        if (existing) existing.remove();
        if (tvVideo) tvVideo.style.display = '';
        if (playerOverlay) playerOverlay.classList.remove('iframe-mode');
    }

    function showPlaybackError(message) {
        if (failoverTimer) {
            clearTimeout(failoverTimer);
            failoverTimer = null;
        }
        if (stallCheckTimer) {
            clearInterval(stallCheckTimer);
            stallCheckTimer = null;
        }
        clearPlayerIframe();

        const isHttpsWeb = !isNativeAndroid && window.location.protocol === 'https:';
        const extraHint = (isHttpsWeb && currentMatch && currentMatch._hasSkippedHttpStreams)
            ? '<div style="font-size:0.9rem;color:#fbbf24;margin-top:8px;max-width:560px;line-height:1.45;">Этот канал сейчас вещает по HTTP — в защищённом веб-браузере такие потоки блокируются. Откройте канал в Android-приложении FootDroid или напрямую через плитку Media Station X.</div>'
            : '<div style="font-size:0.9rem;color:#94a3b8;margin-top:6px;">Попробуйте повторить поиск или выбрать другой канал.</div>';

        playerLoader.classList.remove('hidden');
        const spinner = playerLoader.querySelector('.spinner');
        if (spinner) spinner.style.display = 'none';

        loaderText.innerHTML = `
            <div style="text-align:center;max-width:620px;padding:12px;">
                <div style="font-size:2.2rem;margin-bottom:8px;">📡</div>
                <div style="font-size:1.15rem;font-weight:700;color:#f87171;margin-bottom:4px;">${message || 'Источник временно недоступен'}</div>
                ${extraHint}
                <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;flex-wrap:wrap;">
                    <button id="btnRetryStream" class="server-btn focusable" tabindex="0" style="padding:10px 18px;background:#0284c7;color:#fff;">🔄 Повторить поиск</button>
                    <button id="btnErrorClosePlayer" class="server-btn focusable" tabindex="0" style="padding:10px 18px;">◀ Назад к списку</button>
                </div>
            </div>
        `;

        const btnRetry = document.getElementById('btnRetryStream');
        const btnClose = document.getElementById('btnErrorClosePlayer');
        if (btnRetry) {
            btnRetry.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!currentMatch) return;
                deadStreamUrls.clear();
                autoSearchStreamsForActiveMatch().then(ok => {
                    if (!ok) showPlaybackError('Рабочие зеркала пока не найдены.');
                });
            });
            setFocus(btnRetry);
        }
        if (btnClose) {
            btnClose.addEventListener('click', (e) => {
                e.stopPropagation();
                closePlayer();
            });
        }
    }

    // Pre-flight Stream Health Probe (Always Asynchronous & Non-Blocking)
    async function probeStreamAlive(url, isIframe = false) {
        if (!url || typeof url !== 'string' || deadStreamUrls.has(url)) return false;
        if (isIframe) return true; // Iframes cannot be probed via CORS fetch

        try {
            const resp = await fetchWithTimeout(url, { method: 'GET' }, 3000);
            if (!resp.ok) return false;
            const text = await resp.text();
            if (!text || !text.includes('#EXTM3U')) return false;
            // Reject dead Cinerama-style infinite loops
            if (text.includes('tracks-v1a1/mono.m3u8') && url.includes('tracks-v1a1/mono.m3u8')) {
                return false;
            }
            return true;
        } catch (_) {
            return false;
        }
    }

    // Asynchronously checks secondary candidate mirrors and auto-removes non-working ones from UI
    async function validateBackgroundMirrors(matchRef) {
        if (!matchRef || !matchRef.streams || matchRef.streams.length <= 1) return;
        const targetId = matchRef.id;

        const candidates = matchRef.streams
            .map((s, idx) => ({ ...s, origIdx: idx }))
            .filter(s => s.origIdx !== currentStreamIndex && !s.isIframe);

        for (const item of candidates) {
            if (!currentMatch || currentMatch.id !== targetId) break;
            if (currentMatch.streams.length <= 1) break;

            const alive = await probeStreamAlive(item.url, item.isIframe);
            if (!alive && currentMatch && currentMatch.id === targetId && currentMatch.streams.length > 1) {
                console.warn(`[Auto-Prune] Background probe detected dead mirror: "${item.name}" (${item.url}). Removing button...`);
                deadStreamUrls.add(item.url);
                const curIdx = currentMatch.streams.findIndex(s => s.url === item.url);
                if (curIdx > -1 && curIdx !== currentStreamIndex) {
                    currentMatch.streams.splice(curIdx, 1);
                    if (currentStreamIndex > curIdx) currentStreamIndex--;
                    renderServerButtons();
                }
            }
        }
    }

    // Dynamic Auto-Removal of Broken Stream Mirror + Instant Seamless Failover
    function removeBrokenStream(idx, reason) {
        if (!currentMatch || !currentMatch.streams || currentMatch.streams.length === 0) {
            showPlaybackError('Трансляция временно недоступна. Попробуйте позже.');
            return;
        }

        const broken = currentMatch.streams[idx];
        if (broken && broken.url) {
            console.warn(`[Auto-Prune] Removing broken mirror: "${broken.name}" (${broken.url}) - Reason: ${reason}`);
            deadStreamUrls.add(broken.url);
        }

        failoverAttempts++;
        currentMatch.streams.splice(idx, 1);

        if (currentMatch.streams.length > 0) {
            if (currentStreamIndex >= currentMatch.streams.length) {
                currentStreamIndex = 0;
            }
            renderServerButtons();

            playerLoader.classList.remove('hidden');
            loaderText.innerHTML = `
                <div style="font-size: 1.05rem; font-weight: 600; color: #f87171; margin-bottom: 4px;">⚡ Зеркало не отвечает (${reason || 'сбой'})</div>
                <div style="font-size: 0.9rem; color: #38bdf8;">Авто-переключение на зеркало ${currentStreamIndex + 1} из ${currentMatch.streams.length}...</div>
            `;

            playStream(currentStreamIndex, false);
        } else {
            renderServerButtons();
            console.warn(`[Auto-Prune] All mirrors exhausted for ${currentMatch.name || currentMatch.title}. Launching autonomous stream search...`);
            autoSearchStreamsForActiveMatch().then(recovered => {
                if (!recovered) {
                    showPlaybackError('Все источники для данной трансляции временно недоступны.');
                }
            }).catch(() => {
                showPlaybackError('Все источники для данной трансляции временно недоступны.');
            });
        }
    }

    function triggerFailoverNow(reason) {
        removeBrokenStream(currentStreamIndex, reason);
    }

    function playStream(index, resetAttempts = true) {
        const spinner = playerLoader.querySelector('.spinner');
        if (spinner) spinner.style.display = 'block';
        if (!currentMatch || !currentMatch.streams || currentMatch.streams.length === 0 || !currentMatch.streams[index]) {
            showPlaybackError(currentMatch && currentMatch.isChannel ? 'Прямой эфир появится во время трансляций матчей' : 'Трансляция временно недоступна. Попробуйте позже.');
            return;
        }
        if (resetAttempts) failoverAttempts = 0;
        const stream = currentMatch.streams[index];

        playerLoader.classList.remove('hidden');
        loaderText.innerHTML = `<div style="font-size:1.05rem; font-weight:600; color:#38bdf8;">Загрузка: ${stream.name}...</div>`;

        if (hls) {
            hls.destroy();
            hls = null;
        }
        clearPlayerIframe();

        // Handle embeddable match streams in non-blocking iframe container (center clicks reach player; bars stay clickable)
        if (stream.isIframe) {
            if (failoverTimer) {
                clearTimeout(failoverTimer);
                failoverTimer = null;
            }
            tvVideo.pause();
            tvVideo.removeAttribute('src');
            tvVideo.style.display = 'none';
            if (playerOverlay) playerOverlay.classList.add('iframe-mode');

            const iframe = document.createElement('iframe');
            iframe.id = 'playerIframe';
            let iframeSrc = stream.url;
            if ((iframeSrc.includes('vk.ru/video_ext.php') || iframeSrc.includes('vk.com/video_ext.php')) && !iframeSrc.includes('autoplay=')) {
                iframeSrc += (iframeSrc.includes('?') ? '&autoplay=1' : '?autoplay=1');
            }
            iframe.src = iframeSrc;
            iframe.setAttribute('allowfullscreen', 'true');
            iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture; screen-wake-lock');
            iframe.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;border:0;z-index:1;background:#000;';
            iframe.onload = () => {
                playerLoader.classList.add('hidden');
                showOverlay(4500);
            };
            playerModal.insertBefore(iframe, playerOverlay);
            setTimeout(() => {
                if (document.getElementById('playerIframe')) {
                    playerLoader.classList.add('hidden');
                }
            }, 3500);
            return;
        }

        let videoSrc = stream.url;

        // If the stream is a .php or CDN wrapper, fetch the real .m3u8 manifest URL
        if (videoSrc.includes('.php') || videoSrc.includes('/CDN3/') || videoSrc.includes('/stream3/')) {
            if (window.AndroidBridge && typeof window.AndroidBridge.fetchNative === 'function') {
                try {
                    const html = window.AndroidBridge.fetchNative(videoSrc);
                    const extracted = extractStreamFromHtml(html);
                    if (extracted) {
                        videoSrc = extracted;
                        stream.url = videoSrc;
                    }
                } catch (err) {
                    console.warn('[Player] fetchNative error:', err);
                }
            }
            videoSrc = resolveCdn3Fast(videoSrc);
            stream.url = videoSrc;
        }

        console.log(`[Player] Playing stream ${index} (${stream.name}):`, videoSrc);

        const markPlayingSuccess = () => {
            playerLoader.classList.add('hidden');
            if (failoverTimer) {
                clearTimeout(failoverTimer);
                failoverTimer = null;
            }
        };

        tvVideo.onplaying = function () {
            markPlayingSuccess();
            showOverlay(3500);
        };
        tvVideo.oncanplay = function () {
            markPlayingSuccess();
        };
        tvVideo.onwaiting = function () {
            if (tvVideo.readyState < 3) {
                playerLoader.classList.remove('hidden');
                if (spinner) spinner.style.display = 'block';
                loaderText.textContent = 'Буферизация Full HD...';
            }
        };
        tvVideo.onerror = function () {
            if (!Hls.isSupported()) {
                triggerFailoverNow('Ошибка нативного HLS плеера');
            }
        };

        if (Hls.isSupported()) {
            hls = new Hls({
                enableWorker: false,
                capLevelToPlayerSize: false,
                autoLevelCapping: -1,
                startLevel: -1,
                maxBufferLength: 30,
                maxMaxBufferLength: 60,
                maxBufferSize: 60 * 1000 * 1000,
                manifestLoadingTimeOut: 12000,
                manifestLoadingMaxRetry: 2,
                fragLoadingTimeOut: 15000,
                fragLoadingMaxRetry: 2,
                lowLatencyMode: false
            });

            tvVideo.muted = true;

            hls.loadSource(videoSrc);
            hls.attachMedia(tvVideo);

            hls.on(Hls.Events.MANIFEST_PARSED, function (event, data) {
                if (data.levels && data.levels.length > 0) {
                    let highestLevelIdx = data.levels.length - 1;
                    let maxRes = 0;
                    data.levels.forEach((lvl, idx) => {
                        const res = (lvl.height || 0) * (lvl.width || 0);
                        if (res > maxRes) {
                            maxRes = res;
                            highestLevelIdx = idx;
                        }
                    });
                    hls.currentLevel = highestLevelIdx;
                    hls.loadLevel = highestLevelIdx;
                    const topLvl = data.levels[highestLevelIdx];
                    if (topLvl && topLvl.height) {
                        const h = topLvl.height;
                        let qText = '1080p Full HD';
                        if (h >= 1440) qText = '2K Ultra HD';
                        else if (h >= 1080) qText = '1080p Full HD';
                        else if (h >= 720) qText = '720p HD';
                        else qText = '1080p Full HD';
                        playerQualityBadge.textContent = `⚡ ${qText} / 50 FPS`;
                    }
                }

                tvVideo.play().then(() => {
                    setTimeout(() => {
                        tvVideo.muted = false;
                    }, 400);
                }).catch(err => {
                    console.warn('Playback with sound blocked, trying muted:', err);
                    tvVideo.muted = true;
                    tvVideo.play().catch(() => {});
                });
            });

            hls.on(Hls.Events.ERROR, function (event, data) {
                console.warn('[HLS Event Error]', data.type, data.details, data.response ? data.response.code : '');
                if (data.fatal) {
                    if (data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR || 
                        data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT ||
                        data.details === Hls.ErrorDetails.LEVEL_LOAD_ERROR ||
                        (data.response && (data.response.code === 404 || data.response.code === 403 || data.response.code >= 500))) {
                        console.error('[HLS] Stream URL unavailable (HTTP error), immediate automatic failover...');
                        triggerFailoverNow('Поток недоступен');
                        return;
                    }

                    if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                        if (!hls._networkRetried) {
                            hls._networkRetried = true;
                            hls.startLoad();
                        } else {
                            triggerFailoverNow('Сетевой сбой потока');
                        }
                        return;
                    }

                    if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                        if (!hls._mediaRetried) {
                            hls._mediaRetried = true;
                            hls.recoverMediaError();
                        } else {
                            triggerFailoverNow('Сбой медиа-декодера');
                        }
                        return;
                    }

                    triggerFailoverNow('Критическая ошибка HLS');
                }
            });
        } else if (tvVideo.canPlayType('application/vnd.apple.mpegurl')) {
            tvVideo.muted = true;
            tvVideo.src = videoSrc;
            tvVideo.play().then(() => {
                setTimeout(() => { tvVideo.muted = false; }, 500);
            }).catch(() => {
                tvVideo.muted = true;
                tvVideo.play().catch(() => {});
            });
        } else {
            showPlaybackError('Ваш браузер не поддерживает воспроизведение HLS.');
            return;
        }

        // Automatic failover watchdog timer: if stream hangs without response, automatically try next mirror
        if (failoverTimer) clearTimeout(failoverTimer);
        failoverTimer = setTimeout(() => {
            if (playerLoader && !playerLoader.classList.contains('hidden')) {
                console.warn('[Player] Connection timed out after 10s. Initiating automatic failover...');
                triggerFailoverNow('Таймаут подключения (10 сек)');
            }
        }, 10000);
    }

    let stallCheckTimer = null;
    let lastPlayheadPosition = -1;
    let stallCount = 0;

    function startStallDetector() {
        if (stallCheckTimer) clearInterval(stallCheckTimer);
        lastPlayheadPosition = -1;
        stallCount = 0;

        stallCheckTimer = setInterval(() => {
            if (playerModal.classList.contains('hidden')) {
                clearInterval(stallCheckTimer);
                stallCheckTimer = null;
                return;
            }

            // Check stall only when video has begun active playback
            if (!tvVideo.paused && !tvVideo.ended && !tvVideo.seeking && tvVideo.readyState >= 3) {
                const currentPos = tvVideo.currentTime;
                if (currentPos > 0 && Math.abs(currentPos - lastPlayheadPosition) < 0.1) {
                    stallCount++;
                    if (stallCount >= 8) { // 8 seconds stall
                        stallCount = 0;
                        triggerFailoverNow('Поток завис при воспроизведении');
                    }
                } else {
                    lastPlayheadPosition = currentPos;
                    stallCount = 0;
                }
            } else {
                stallCount = 0;
            }
        }, 1000);
    }

    
    // ==========================================
    // OTA Auto-Update Subsystem
    // ==========================================
    let isOtaModalOpen = false;
    let currentOtaInfo = null;

    const otaModal = document.getElementById('otaModal');
    const otaVersionTitle = document.getElementById('otaVersionTitle');
    const otaChangelog = document.getElementById('otaChangelog');
    const otaProgressContainer = document.getElementById('otaProgressContainer');
    const otaProgressBarFill = document.getElementById('otaProgressBarFill');
    const otaProgressText = document.getElementById('otaProgressText');
    const otaButtons = document.getElementById('otaButtons');
    const btnOtaInstall = document.getElementById('btnOtaInstall');
    const btnOtaLater = document.getElementById('btnOtaLater');

    function formatBytes(bytes) {
        if (!bytes || bytes <= 0) return '0 Б';
        const k = 1024;
        const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    function openOtaModal(info) {
        if (!otaModal) return;
        currentOtaInfo = info;
        isOtaModalOpen = true;

        if (otaVersionTitle) {
            otaVersionTitle.textContent = `Новая версия FootDroid TV ${info.versionName || ''}`;
        }
        if (otaChangelog) {
            otaChangelog.textContent = info.changelog || 'Доступны важные улучшения стабильности и обновлённые спортивные каналы.';
        }
        if (otaProgressContainer) {
            otaProgressContainer.classList.add('hidden');
        }
        if (otaButtons) {
            otaButtons.classList.remove('hidden');
        }

        otaModal.classList.remove('hidden');
        if (btnOtaInstall) {
            setFocus(btnOtaInstall);
        }
    }

    function closeOtaModal() {
        if (!otaModal) return;
        isOtaModalOpen = false;
        otaModal.classList.add('hidden');
        focusGridItem(0);
    }

    if (btnOtaLater) {
        btnOtaLater.addEventListener('click', () => {
            closeOtaModal();
        });
    }

    if (btnOtaInstall) {
        btnOtaInstall.addEventListener('click', () => {
            if (!currentOtaInfo) return;
            if (otaButtons) otaButtons.classList.add('hidden');
            if (otaProgressContainer) otaProgressContainer.classList.remove('hidden');
            if (otaProgressBarFill) otaProgressBarFill.style.width = '0%';
            if (otaProgressText) otaProgressText.textContent = 'Инициализация загрузки...';

            const apkDownloadUrl = currentOtaInfo.apkUrl || currentOtaInfo.fallbackUrl;
            const targetVer = currentOtaInfo.versionName || 'update';

            if (window.AndroidBridge && typeof window.AndroidBridge.downloadAndInstallApk === 'function') {
                console.log('[OTA] Starting native download and install:', apkDownloadUrl);
                window.AndroidBridge.downloadAndInstallApk(apkDownloadUrl, targetVer);
            } else {
                console.log('[OTA] Web fallback download:', apkDownloadUrl);
                window.location.href = apkDownloadUrl;
            }
        });
    }


    let currentAppVersion = '1.6.0';
    let currentAppBuild = 13;

    function updateVersionLabels(ver, build) {
        currentAppVersion = ver || currentAppVersion;
        currentAppBuild = build || currentAppBuild;
        const curVerBadge = document.getElementById('settingsCurrentVersion');
        if (curVerBadge) curVerBadge.textContent = 'v' + currentAppVersion;
        const installedVer = document.getElementById('settingsInstalledVer');
        if (installedVer) installedVer.textContent = currentAppVersion + ' (Сборка ' + currentAppBuild + ')';
        const aboutVer = document.getElementById('settingsAboutVersion');
        if (aboutVer) aboutVer.textContent = currentAppVersion + ' (Build ' + currentAppBuild + ')';
        const platEl = document.getElementById('settingsPlatformVal');
        if (platEl) {
            platEl.textContent = (typeof window.AndroidBridge !== 'undefined')
                ? 'Android TV (Native)'
                : 'Smart TV / Media Station X (Web)';
        }
    }

    async function syncAppVersion() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getVersionName === 'function') {
            try {
                updateVersionLabels(window.AndroidBridge.getVersionName(), window.AndroidBridge.getVersionCode());
                return;
            } catch (_) {}
        }
        try {
            const res = await fetchWithTimeout('version.json?t=' + Date.now(), {}, 3000);
            if (res.ok) {
                const data = await res.json();
                if (data && (data.version || data.versionName)) {
                    updateVersionLabels(data.version || data.versionName, data.versionCode);
                }
            }
        } catch (_) {}
    }

    // Settings Modal Logic
    function openSettingsModal() {
        if (!settingsModal) return;
        isSettingsModalOpen = true;
        settingsModal.classList.remove('hidden');

        const isNativeAndroid = typeof window.AndroidBridge !== 'undefined';
        const updateSection = document.getElementById('settingsUpdateSection');
        if (updateSection) {
            updateSection.style.display = isNativeAndroid ? '' : 'none';
        }

        const statusEl = document.getElementById('settingsUpdateStatus');
        if (statusEl) {
            statusEl.innerHTML = '<span style="color:#94a3b8;">Нажмите «Проверить обновления» для поиска новой версии</span>';
        }

        syncAppVersion();

        if (isNativeAndroid && btnCheckUpdateManual) {
            setFocus(btnCheckUpdateManual);
        } else if (btnCloseSettings) {
            setFocus(btnCloseSettings);
        }
    }

    function closeSettingsModal() {
        if (!settingsModal) return;
        isSettingsModalOpen = false;
        settingsModal.classList.add('hidden');
        if (btnSettingsNav && document.body.contains(btnSettingsNav)) {
            setFocus(btnSettingsNav);
        } else if (categoriesNav) {
            const liveBtn = categoriesNav.querySelector('[data-cat="live"]');
            if (liveBtn) setFocus(liveBtn);
        }
    }

    function triggerManualUpdateCheck() {
        const statusEl = document.getElementById('settingsUpdateStatus');
        if (statusEl) {
            statusEl.innerHTML = '<span style="color:#38bdf8;">⏳ Проверка сервера обновлений...</span>';
        }

        if (window.AndroidBridge && typeof window.AndroidBridge.checkForUpdates === 'function') {
            window.AndroidBridge.checkForUpdates();
        } else {
            // Web / MSX Fallback
            fetchWithTimeout('version.json?t=' + Date.now(), {}, 3000)
                .then(r => r.json())
                .then(data => {
                    const localVerCode = currentAppBuild || 7;
                    if (data && data.versionCode > localVerCode) {
                        closeSettingsModal();
                        window.showUpdatePrompt(data);
                    } else {
                        if (statusEl) {
                            statusEl.innerHTML = '<span style="color:#4ade80;">✅ У вас установлена актуальная версия (v' + (data.versionName || data.version || '1.1.1') + ')! Обновлений не требуется.</span>';
                        }
                    }
                })
                .catch(err => {
                    if (statusEl) {
                        statusEl.innerHTML = '<span style="color:#f87171;">⚠️ Ошибка соединения с сервером</span>';
                    }
                });
        }
    }

    if (btnSettingsNav) {
        btnSettingsNav.addEventListener('click', () => {
            openSettingsModal();
        });
    }

    if (btnCloseSettings) {
        btnCloseSettings.addEventListener('click', () => {
            closeSettingsModal();
        });
    }

    if (btnCheckUpdateManual) {
        btnCheckUpdateManual.addEventListener('click', () => {
            triggerManualUpdateCheck();
        });
    }

    window.showUpdatePrompt = function(info) {
        console.log('[OTA] showUpdatePrompt received:', info);
        if (isSettingsModalOpen) {
            closeSettingsModal();
        }
        openOtaModal(info);
    };

    window.onUpdateDownloadProgress = function(percent, curBytes, totBytes) {
        if (otaProgressBarFill) otaProgressBarFill.style.width = percent + '%';
        if (otaProgressText) {
            otaProgressText.textContent = `Загрузка: ${percent}% (${formatBytes(curBytes)} из ${formatBytes(totBytes)})`;
        }
    };

    window.onUpdateDownloadComplete = function() {
        if (otaProgressBarFill) otaProgressBarFill.style.width = '100%';
        if (otaProgressText) {
            otaProgressText.innerHTML = '<span style="color:#4ade80;">✅ Загрузка завершена! Открытие установщика Android...</span>';
        }
    };

    window.onUpdateDownloadError = function(errMsg) {
        if (otaProgressText) {
            otaProgressText.innerHTML = `<span style="color:#f87171;">⚠️ Ошибка: ${errMsg || 'Сбой сети'}. Попробуйте позже.</span>`;
        }
        if (otaButtons) {
            otaButtons.classList.remove('hidden');
            if (btnOtaInstall) setFocus(btnOtaInstall);
        }
    };

    window.onUpdateCheckComplete = function(hasUpdate) {
        console.log('[OTA] Update check finished. Has update:', hasUpdate);
        const statusEl = document.getElementById('settingsUpdateStatus');
        if (statusEl) {
            if (!hasUpdate) {
                statusEl.innerHTML = `<span style="color:#4ade80;">✅ У вас установлена актуальная версия (v${currentAppVersion})! Обновлений не требуется.</span>`;
            }
        }
    };

    window.triggerAutoUpdateCheck = function() {
        console.log('[OTA] Triggering automatic update check...');
        if (window.AndroidBridge && typeof window.AndroidBridge.checkForUpdates === 'function') {
            window.AndroidBridge.checkForUpdates();
        } else {
            // Web / MSX Fallback check
            fetch('version.json?t=' + Date.now())
                .then(r => r.json())
                .then(data => {
                    console.log('[OTA Web] Remote version.json:', data);
                })
                .catch(e => console.warn('[OTA Web] Check failed:', e.message));
        }
    };

    window.handleBack = function () {
        if (isEpgModalOpen) {
            closeEpgModal();
            return true;
        }
        if (isSettingsModalOpen) {
            closeSettingsModal();
            return true;
        }
        if (isOtaModalOpen) {
            closeOtaModal();
            return true;
        }
        if (!playerModal.classList.contains('hidden')) {
            if (isOverlayVisible()) {
                hideOverlay();
                return true;
            }
            closePlayer();
            return true;
        }
        if (!prematchModal.classList.contains('hidden')) {
            closePrematch();
            return true;
        }
        if (currentCategory !== 'live') {
            switchCategory('live');
            const liveBtn = categoriesNav.querySelector('[data-cat="live"]');
            if (liveBtn) setFocus(liveBtn);
            return true;
        }
        return false;
    };

    function closePlayer() {
        if (stallCheckTimer) {
            clearInterval(stallCheckTimer);
            stallCheckTimer = null;
        }
        if (failoverTimer) {
            clearTimeout(failoverTimer);
            failoverTimer = null;
        }
        if (overlayTimeout) {
            clearTimeout(overlayTimeout);
            overlayTimeout = null;
        }
        if (hls) {
            hls.destroy();
            hls = null;
        }
        clearPlayerIframe();
        tvVideo.onplaying = null;
        tvVideo.oncanplay = null;
        tvVideo.onwaiting = null;
        tvVideo.onerror = null;
        tvVideo.pause();
        tvVideo.removeAttribute('src');
        tvVideo.load();
        playerModal.classList.add('hidden');
        playerLoader.classList.add('hidden');
        hideOverlay();

        if (currentMatch) {
            const card = document.querySelector(`.match-card[data-id="${currentMatch.id}"]`);
            if (card) {
                setFocus(card);
            } else {
                const firstCard = cardsGrid.querySelector('.focusable');
                if (firstCard) setFocus(firstCard);
            }
        }
        currentMatch = null;
    }

    function isOverlayVisible() {
        return !playerOverlay.classList.contains('hidden') && !playerOverlay.classList.contains('idle');
    }

    function showOverlay(duration = 4000) {
        playerOverlay.classList.remove('hidden');
        playerOverlay.classList.remove('idle');
        if (overlayTimeout) clearTimeout(overlayTimeout);
        if (duration > 0) {
            overlayTimeout = setTimeout(() => {
                hideOverlay();
            }, duration);
        }
    }

    function hideOverlay() {
        if (overlayTimeout) {
            clearTimeout(overlayTimeout);
            overlayTimeout = null;
        }
        playerOverlay.classList.add('hidden');
        playerOverlay.classList.add('idle');
    }

    function syncPlayerControlsUI() {
        if (btnPlayPause && tvVideo) {
            btnPlayPause.textContent = tvVideo.paused ? '▶ Пуск' : '⏸ Пауза';
        }
        if (btnMuteToggle && tvVideo) {
            const volPct = Math.round((tvVideo.volume || 0) * 100);
            btnMuteToggle.textContent = (tvVideo.muted || volPct === 0) ? '🔇 Без звука' : `🔊 Звук ${volPct}%`;
        }
        if (btnFullscreen) {
            const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
            btnFullscreen.textContent = isFs ? '⛶ Свернуть' : '⛶ Экран';
        }
    }

    function togglePlayPause() {
        if (tvVideo.paused) {
            const p = tvVideo.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
            tvVideo.pause();
        }
        syncPlayerControlsUI();
        showOverlay(4500);
    }

    function toggleMute() {
        if (tvVideo.muted || tvVideo.volume === 0) {
            tvVideo.muted = false;
            if (tvVideo.volume === 0) tvVideo.volume = 1.0;
        } else {
            tvVideo.muted = true;
        }
        syncPlayerControlsUI();
        showOverlay(4500);
    }

    function togglePlayerFullscreen() {
        try {
            const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
            if (fsEl) {
                if (document.exitFullscreen) document.exitFullscreen();
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            } else {
                if (playerModal.requestFullscreen) playerModal.requestFullscreen();
                else if (playerModal.webkitRequestFullscreen) playerModal.webkitRequestFullscreen();
                else if (tvVideo.webkitEnterFullscreen) tvVideo.webkitEnterFullscreen();
            }
        } catch (err) {
            console.warn('[Player] Fullscreen toggle skipped:', err.message);
        }
        syncPlayerControlsUI();
        showOverlay(4500);
    }

    if (tvVideo) {
        tvVideo.addEventListener('play', syncPlayerControlsUI);
        tvVideo.addEventListener('pause', syncPlayerControlsUI);
        tvVideo.addEventListener('volumechange', syncPlayerControlsUI);
    }
    document.addEventListener('fullscreenchange', syncPlayerControlsUI);

    if (btnPlayPause) {
        btnPlayPause.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePlayPause();
        });
    }
    if (btnMuteToggle) {
        btnMuteToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMute();
        });
    }
    if (btnVolDown) {
        btnVolDown.addEventListener('click', (e) => {
            e.stopPropagation();
            tvVideo.muted = false;
            tvVideo.volume = Math.max(0, Math.round(((tvVideo.volume || 0) - 0.2) * 10) / 10);
            syncPlayerControlsUI();
            showOverlay(4500);
        });
    }
    if (btnVolUp) {
        btnVolUp.addEventListener('click', (e) => {
            e.stopPropagation();
            tvVideo.muted = false;
            tvVideo.volume = Math.min(1, Math.round(((tvVideo.volume || 0) + 0.2) * 10) / 10);
            syncPlayerControlsUI();
            showOverlay(4500);
        });
    }
    if (btnReloadStream) {
        btnReloadStream.addEventListener('click', (e) => {
            e.stopPropagation();
            showOverlay(4500);
            if (currentMatch && currentMatch.streams && currentMatch.streams.length > 0) {
                playStream(currentStreamIndex, true);
            }
        });
    }
    if (btnFullscreen) {
        btnFullscreen.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePlayerFullscreen();
        });
    }
    if (btnClosePlayerOverlay) {
        btnClosePlayerOverlay.addEventListener('click', (e) => {
            e.stopPropagation();
            closePlayer();
        });
    }
    if (btnClosePlayerFloat) {
        btnClosePlayerFloat.addEventListener('click', (e) => {
            e.stopPropagation();
            closePlayer();
        });
    }

    function getPlayerControlRows() {
        const rows = [];
        if (playerTransportBar) {
            const tBtns = Array.from(playerTransportBar.querySelectorAll('.player-ctrl-btn'))
                .filter(b => b.offsetParent !== null);
            if (tBtns.length > 0) rows.push(tBtns);
        }
        if (serverButtons) {
            const sBtns = Array.from(serverButtons.querySelectorAll('.server-btn'))
                .filter(b => b.offsetParent !== null);
            if (sBtns.length > 0) rows.push(sBtns);
        }
        return rows;
    }

    playerModal.addEventListener('click', (e) => {
        if (e.target.closest('.server-btn') || e.target.closest('.player-action-btn') || e.target.closest('.player-ctrl-btn')) {
            showOverlay(4500);
            return;
        }
        if (isOverlayVisible()) {
            hideOverlay();
        } else {
            showOverlay(4500);
        }
    });

    playerModal.addEventListener('mousemove', () => {
        showOverlay(4000);
    });

    // Android TV / MediaStation X D-Pad & Remote Control Navigation
    document.addEventListener('keydown', (e) => {
        const keyCode = e.keyCode;
        const key = e.key;

        const isUp = keyCode === 19 || keyCode === 38 || key === 'ArrowUp';
        const isDown = keyCode === 20 || keyCode === 40 || key === 'ArrowDown';
        const isLeft = keyCode === 21 || keyCode === 37 || key === 'ArrowLeft';
        const isRight = keyCode === 22 || keyCode === 39 || key === 'ArrowRight';
        const isEnter = keyCode === 23 || keyCode === 66 || keyCode === 13 || key === 'Enter';
        const isPlayPauseKey = keyCode === 179 || keyCode === 32 || key === 'MediaPlayPause' || key === ' ';
        const isMuteKey = keyCode === 173 || key === 'AudioVolumeMute';
        const isChUp = keyCode === 427 || keyCode === 33 || key === 'ChannelUp';
        const isChDown = keyCode === 428 || keyCode === 34 || key === 'ChannelDown';
        const isBack = keyCode === 4 || keyCode === 27 || keyCode === 8 || keyCode === 10009 || keyCode === 461 || key === 'Escape' || key === 'GoBack' || key === 'Back' || key === 'Backspace';

        // 1. In Fullscreen Player
        if (!playerModal.classList.contains('hidden')) {
            if (isBack) {
                e.preventDefault();
                if (isOverlayVisible()) {
                    hideOverlay();
                } else {
                    closePlayer();
                }
                return;
            }

            if (isPlayPauseKey) {
                e.preventDefault();
                togglePlayPause();
                return;
            }

            if (isMuteKey) {
                e.preventDefault();
                toggleMute();
                return;
            }

            if (isChUp || isChDown) {
                e.preventDefault();
                if (currentMatch && currentMatch.streams && currentMatch.streams.length > 1) {
                    const delta = isChUp ? 1 : -1;
                    currentStreamIndex = (currentStreamIndex + delta + currentMatch.streams.length) % currentMatch.streams.length;
                    renderServerButtons();
                    playStream(currentStreamIndex);
                    showOverlay(4500);
                }
                return;
            }

            // Error dialog controls inside playerLoader
            const btnRetry = document.getElementById('btnRetryStream');
            const btnErrClose = document.getElementById('btnErrorClosePlayer');
            if (btnRetry && btnErrClose && !playerLoader.classList.contains('hidden')) {
                if (isLeft || isUp) {
                    e.preventDefault();
                    setFocus(btnRetry);
                    return;
                }
                if (isRight || isDown) {
                    e.preventDefault();
                    setFocus(btnErrClose);
                    return;
                }
                if (isEnter) {
                    e.preventDefault();
                    if (focusedElement === btnErrClose) btnErrClose.click();
                    else btnRetry.click();
                    return;
                }
            }

            // If overlay is hidden, navigation wakes up the overlay and focuses a control button
            if (!isOverlayVisible()) {
                e.preventDefault();
                showOverlay(5000);
                const rows = getPlayerControlRows();
                const targetBtn = (rows[0] && rows[0][0]) || serverButtons.querySelector('.server-btn.active');
                if (targetBtn) setFocus(targetBtn);
                return;
            }

            // Overlay is already visible: refresh timeout on user action
            showOverlay(5000);

            const rows = getPlayerControlRows();
            let curRowIdx = -1;
            let curColIdx = -1;
            const curEl = (focusedElement && playerOverlay.contains(focusedElement))
                ? focusedElement
                : (document.activeElement && playerOverlay.contains(document.activeElement) ? document.activeElement : null);

            rows.forEach((row, rIdx) => {
                const cIdx = row.indexOf(curEl);
                if (cIdx !== -1) {
                    curRowIdx = rIdx;
                    curColIdx = cIdx;
                }
            });

            if (isDown) {
                e.preventDefault();
                if (curRowIdx >= 0 && curRowIdx + 1 < rows.length) {
                    const nextRow = rows[curRowIdx + 1];
                    setFocus(nextRow[Math.min(curColIdx, nextRow.length - 1)]);
                } else {
                    hideOverlay();
                }
                return;
            }

            if (isUp) {
                e.preventDefault();
                if (curRowIdx > 0) {
                    const prevRow = rows[curRowIdx - 1];
                    setFocus(prevRow[Math.min(curColIdx, prevRow.length - 1)]);
                } else if (rows[0] && rows[0][0]) {
                    setFocus(rows[0][0]);
                }
                return;
            }

            if (isRight) {
                e.preventDefault();
                if (rows.length > 0) {
                    const r = curRowIdx >= 0 ? rows[curRowIdx] : rows[0];
                    const nextCol = curColIdx >= 0 ? (curColIdx + 1) % r.length : 0;
                    setFocus(r[nextCol]);
                }
                return;
            }

            if (isLeft) {
                e.preventDefault();
                if (rows.length > 0) {
                    const r = curRowIdx >= 0 ? rows[curRowIdx] : rows[0];
                    const prevCol = curColIdx >= 0 ? (curColIdx - 1 + r.length) % r.length : 0;
                    setFocus(r[prevCol]);
                }
                return;
            }

            if (isEnter) {
                e.preventDefault();
                if (curEl && (curEl.classList.contains('player-ctrl-btn') || curEl.classList.contains('server-btn'))) {
                    curEl.click();
                } else {
                    togglePlayPause();
                }
                return;
            }

            return;
        }

        // 2. In Prematch Dialog
        if (!prematchModal.classList.contains('hidden')) {
            if (isBack) {
                e.preventDefault();
                closePrematch();
                return;
            }

            if (isLeft || isUp) {
                e.preventDefault();
                setFocus(btnWatchChannel);
                return;
            }

            if (isRight || isDown) {
                e.preventDefault();
                setFocus(btnClosePrematch);
                return;
            }

            if (isEnter) {
                e.preventDefault();
                if (focusedElement) focusedElement.click();
                return;
            }

            return;
        }

        // 2.2 In EPG Tele-Guide Modal
        if (isEpgModalOpen) {
            const epgBtns = [btnEpgWatch, btnEpgRefresh, btnCloseEpg].filter(Boolean);
            if (isBack) {
                e.preventDefault();
                closeEpgModal();
                return;
            }
            if (isUp || isDown) {
                e.preventDefault();
                if (epgModalList) {
                    epgModalList.scrollBy({ top: isDown ? 140 : -140, behavior: 'smooth' });
                }
                return;
            }
            if (isLeft || isRight) {
                e.preventDefault();
                const curIdx = epgBtns.indexOf(focusedElement);
                const nextIdx = curIdx === -1
                    ? 0
                    : (isRight ? (curIdx + 1) % epgBtns.length : (curIdx - 1 + epgBtns.length) % epgBtns.length);
                if (epgBtns[nextIdx]) setFocus(epgBtns[nextIdx]);
                return;
            }
            if (isEnter) {
                e.preventDefault();
                if (focusedElement) focusedElement.click();
                return;
            }
            return;
        }

        // 2.5 In Settings Modal Dialog
        if (isSettingsModalOpen) {
            if (isBack) {
                e.preventDefault();
                closeSettingsModal();
                return;
            }

            if (isLeft || isUp) {
                e.preventDefault();
                if (btnCheckUpdateManual) setFocus(btnCheckUpdateManual);
                return;
            }

            if (isRight || isDown) {
                e.preventDefault();
                if (btnCloseSettings) setFocus(btnCloseSettings);
                return;
            }

            if (isEnter) {
                e.preventDefault();
                if (focusedElement) focusedElement.click();
                return;
            }

            return;
        }

        // 2.7 In OTA Update Dialog
        if (typeof isOtaModalOpen !== 'undefined' && isOtaModalOpen) {
            if (isBack) {
                e.preventDefault();
                closeOtaModal();
                return;
            }

            if (isLeft || isUp) {
                e.preventDefault();
                if (btnOtaInstall) setFocus(btnOtaInstall);
                return;
            }

            if (isRight || isDown) {
                e.preventDefault();
                if (btnOtaLater) setFocus(btnOtaLater);
                return;
            }

            if (isEnter) {
                e.preventDefault();
                if (focusedElement) focusedElement.click();
                return;
            }

            return;
        }

        // 3. Main Screen Navigation (let user type freely when tvSearchInput is active)
        if (document.activeElement === tvSearchInput) {
            if (isDown) {
                e.preventDefault();
                const activePill = filterPills.querySelector('.pill-btn.active') || filterPills.querySelector('.pill-btn');
                if (activePill) setFocus(activePill);
                return;
            }
            if (isUp) {
                e.preventDefault();
                const activeNav = categoriesNav.querySelector('.nav-btn.active') || categoriesNav.querySelector('.nav-btn');
                if (activeNav) setFocus(activeNav);
                return;
            }
            if (isBack) {
                e.preventDefault();
                tvSearchInput.blur();
                const activeNav = categoriesNav.querySelector('.nav-btn.active') || categoriesNav.querySelector('.nav-btn');
                if (activeNav) setFocus(activeNav);
                return;
            }
            return;
        }

        if (isBack) {
            if (currentCategory !== 'live') {
                e.preventDefault();
                switchCategory('live');
                const liveBtn = categoriesNav.querySelector('[data-cat="live"]');
                if (liveBtn) setFocus(liveBtn);
            }
            return;
        }

        if (isEnter) {
            e.preventDefault();
            if (focusedElement) {
                if (focusedElement.dataset && focusedElement.dataset.cat === 'settings') {
                    openSettingsModal();
                    return;
                }
                focusedElement.click();
            }
            return;
        }

        if (currentCategory === 'tv' && focusedElement && focusedElement.classList.contains('tv-channel-card')
            && (keyCode === 457 || keyCode === 82 || key === 'i' || key === 'I' || key === 'e' || key === 'E')) {
            e.preventDefault();
            const ch = generalTvChannels.find(c => c.id === focusedElement.dataset.id);
            if (ch) openEpgModal(ch);
            return;
        }

        if (isUp || isDown || isLeft || isRight) {
            e.preventDefault();
            handleDpadNavigation(isUp, isDown, isLeft, isRight);
        }
    });

    function handleDpadNavigation(isUp, isDown, isLeft, isRight) {
        const inNav = focusedElement && focusedElement.classList.contains('nav-btn');
        const inPills = focusedElement && focusedElement.classList.contains('pill-btn');
        const inGrid = focusedElement && (focusedElement.classList.contains('match-card') || focusedElement.classList.contains('channel-card'));

        // Settings Modal Navigation
        if (isSettingsModalOpen) {
            if (isUp || isLeft) {
                if (btnCheckUpdateManual) setFocus(btnCheckUpdateManual);
            } else if (isDown || isRight) {
                if (btnCloseSettings) setFocus(btnCloseSettings);
            }
            return;
        }

        // A. In Top Categories Navigation (Allows free Left/Right browsing without stealing focus!)
        if (inNav) {
            const navButtons = Array.from(categoriesNav.querySelectorAll('.nav-btn')).filter(btn => btn.style.display !== 'none');
            const currentIdx = navButtons.indexOf(focusedElement);

            if (isLeft && currentIdx > 0) {
                const prevBtn = navButtons[currentIdx - 1];
                setFocus(prevBtn);
                if (prevBtn.dataset.cat && prevBtn.dataset.cat !== 'settings') {
                    switchCategory(prevBtn.dataset.cat, true);
                }
            } else if (isRight && currentIdx < navButtons.length - 1) {
                const nextBtn = navButtons[currentIdx + 1];
                setFocus(nextBtn);
                if (nextBtn.dataset.cat && nextBtn.dataset.cat !== 'settings') {
                    switchCategory(nextBtn.dataset.cat, true);
                }
            } else if (isDown) {
                if (focusedElement.dataset.cat === 'settings') {
                    openSettingsModal();
                    return;
                }
                if (tvSearchWrap && tvSearchWrap.style.display !== 'none' && tvSearchInput) {
                    setFocus(tvSearchInput);
                    return;
                }
                if (filterPills.style.display !== 'none') {
                    const activePill = filterPills.querySelector('.pill-btn.active') || filterPills.querySelector('.pill-btn');
                    if (activePill) {
                        setFocus(activePill);
                        return;
                    }
                }
                const firstCard = cardsGrid.querySelector('.focusable');
                if (firstCard) setFocus(firstCard);
            }
            return;
        }

        // B. In Filter Pills Bar
        if (inPills) {
            const pills = Array.from(filterPills.querySelectorAll('.pill-btn'));
            const currentIdx = pills.indexOf(focusedElement);

            if (isLeft && currentIdx > 0) {
                setFocus(pills[currentIdx - 1]);
                switchFilter(pills[currentIdx - 1].dataset.filter);
            } else if (isRight && currentIdx < pills.length - 1) {
                setFocus(pills[currentIdx + 1]);
                switchFilter(pills[currentIdx + 1].dataset.filter);
            } else if (isUp) {
                if (tvSearchWrap && tvSearchWrap.style.display !== 'none' && tvSearchInput) {
                    setFocus(tvSearchInput);
                    return;
                }
                const activeNav = categoriesNav.querySelector('.nav-btn.active') || categoriesNav.querySelector('.nav-btn');
                if (activeNav) setFocus(activeNav);
            } else if (isDown) {
                const firstCard = cardsGrid.querySelector('.focusable');
                if (firstCard) setFocus(firstCard);
            }
            return;
        }

        // C. In Cards Grid (Both match-card, channel-card, and load-more-btn)
        if (inGrid || (focusedElement && focusedElement.id === 'btnLoadMoreTv') || cardsGrid.querySelector('.match-card, .channel-card')) {
            const btnLoadMore = document.getElementById('btnLoadMoreTv');
            const cards = Array.from(cardsGrid.querySelectorAll('.match-card, .channel-card'));
            if (focusedElement && focusedElement === btnLoadMore) {
                if (isUp && cards.length > 0) {
                    setFocus(cards[cards.length - 1]);
                }
                return;
            }
            let currentIdx = cards.indexOf(focusedElement);
            if (currentIdx === -1 && document.activeElement) {
                currentIdx = cards.indexOf(document.activeElement.closest('.match-card, .channel-card'));
            }
            if (currentIdx === -1) {
                currentIdx = 0;
                if (cards[0]) setFocus(cards[0]);
                return;
            }

            let cols = 3;
            if (cards.length >= 2) {
                const firstTop = cards[0].offsetTop;
                let c = 1;
                while (c < cards.length && cards[c].offsetTop === firstTop) {
                    c++;
                }
                if (c >= 1 && c <= 6) {
                    cols = c;
                }
            }

            if (isLeft && currentIdx > 0) {
                setFocus(cards[currentIdx - 1]);
            } else if (isRight && currentIdx < cards.length - 1) {
                setFocus(cards[currentIdx + 1]);
            } else if (isUp) {
                if (currentIdx - cols >= 0) {
                    setFocus(cards[currentIdx - cols]);
                } else {
                    if (filterPills.style.display !== 'none') {
                        const activePill = filterPills.querySelector('.pill-btn.active') || filterPills.querySelector('.pill-btn');
                        if (activePill) {
                            setFocus(activePill);
                            return;
                        }
                    }
                    const activeNav = categoriesNav.querySelector('.nav-btn.active') || categoriesNav.querySelector('.nav-btn');
                    if (activeNav) setFocus(activeNav);
                }
            } else if (isDown) {
                if (currentIdx + cols < cards.length) {
                    setFocus(cards[currentIdx + cols]);
                } else if (btnLoadMore) {
                    setFocus(btnLoadMore);
                } else if (currentIdx < cards.length - 1) {
                    setFocus(cards[cards.length - 1]);
                }
            }
        }
    }

    if (tvSearchInput) {
        tvSearchInput.addEventListener('input', () => {
            tvSearchQuery = tvSearchInput.value || '';
            tvDisplayLimit = 60;
            if (btnTvSearchClear) {
                if (tvSearchQuery.trim()) btnTvSearchClear.classList.remove('hidden');
                else btnTvSearchClear.classList.add('hidden');
            }
            if (currentCategory === 'tv') {
                renderCurrentCategory();
            }
        });
        tvSearchInput.addEventListener('focus', () => setFocus(tvSearchInput));
    }
    if (btnTvSearchClear) {
        btnTvSearchClear.addEventListener('click', () => {
            if (tvSearchInput) tvSearchInput.value = '';
            tvSearchQuery = '';
            tvDisplayLimit = 60;
            btnTvSearchClear.classList.add('hidden');
            if (currentCategory === 'tv') renderCurrentCategory();
        });
    }

    // Top Navigation Click Listeners
    if (categoriesNav) {
        categoriesNav.addEventListener('click', (e) => {
            const btn = e.target.closest('.nav-btn');
            if (btn && btn.dataset.cat) {
                setFocus(btn);
                switchCategory(btn.dataset.cat);
            }
        });
    }

    // Sub-Filter Click Listeners
    if (filterPills) {
        filterPills.addEventListener('click', (e) => {
            const pill = e.target.closest('.pill-btn');
            if (pill && pill.dataset.filter) {
                setFocus(pill);
                switchFilter(pill.dataset.filter);
            }
        });
    }

    // Auto-refresh match live data every 60 seconds
    setInterval(async () => {
        try {
            if (playerModal && !playerModal.classList.contains('hidden')) return;
            await fetchAllLiveMatches(true);
            await renderCurrentCategory();
        } catch (_) {}
    }, 60000);

    // Dynamic Layout Adaptation across Screen Resolutions (4K, 1080p, 720p, Mobile)
    function adaptScreenLayout() {
        try {
            var root = document.documentElement;
            var isAndroid = typeof window.AndroidBridge !== 'undefined';
            if (isAndroid) {
                root.classList.add('is-android-tv');
            }

            var dpr = window.devicePixelRatio || 1;
            var w = window.innerWidth || root.clientWidth || (window.screen ? window.screen.width : 1920);
            var h = window.innerHeight || root.clientHeight || (window.screen ? window.screen.height : 1080);

            // In Android TV APK with high DPI, calculate effective resolution
            var effW = (isAndroid && w < 1400 && dpr > 1) ? Math.round(w * dpr) : w;
            var effH = (isAndroid && h < 800 && dpr > 1) ? Math.round(h * dpr) : h;

            root.classList.remove('tv-screen-4k', 'tv-screen-fhd', 'tv-screen-hd', 'tv-screen-compact', 'tv-screen-mobile', 'tv-screen-short');

            if (effW >= 2400 || effH >= 1350) {
                root.classList.add('tv-screen-4k');
            } else if (effW <= 640 && !isAndroid) {
                root.classList.add('tv-screen-mobile');
            } else if (effW <= 1024 && !isAndroid) {
                root.classList.add('tv-screen-compact');
            } else if (effW <= 1440 || effH <= 820) {
                root.classList.add('tv-screen-hd');
            } else {
                root.classList.add('tv-screen-fhd');
            }

            if (effH <= 640 && !isAndroid) {
                root.classList.add('tv-screen-short');
            }
        } catch (e) {
            console.warn('[Layout] adaptScreenLayout error:', e);
        }
    }

    window.addEventListener('resize', adaptScreenLayout);
    adaptScreenLayout();

    async function loadDynamicChannels() {
        function fetchLocalXhr(url) {
            return new Promise(function(resolve, reject) {
                try {
                    var xhr = new XMLHttpRequest();
                    xhr.open('GET', url, true);
                    xhr.onreadystatechange = function() {
                        if (xhr.readyState === 4) {
                            if (xhr.status === 200 || xhr.status === 0) {
                                try {
                                    resolve(JSON.parse(xhr.responseText));
                                } catch(e) {
                                    reject(e);
                                }
                            } else {
                                reject(new Error('XHR status ' + xhr.status));
                            }
                        }
                    };
                    xhr.onerror = reject;
                    xhr.send();
                } catch(err) {
                    reject(err);
                }
            });
        }

        // 1. Try local assets first via XHR (immediate offline fallback)
        try {
            const localData = await fetchLocalXhr('channels.json');
            if (localData && Array.isArray(localData.channels) && localData.channels.length > 0) {
                console.log(`[Channels] Loaded ${localData.channels.length} channels from local assets`);
                tvChannels = localData.channels;
            }
        } catch (_) {}

        // 2. Fetch latest verified channels from GitHub
        const remoteSources = [
            'https://raw.githubusercontent.com/dimc48/msx/main/channels.json?t=' + Date.now(),
            'https://dimc48.github.io/msx/channels.json?t=' + Date.now()
        ];
        for (const src of remoteSources) {
            try {
                const res = await fetchWithTimeout(src, {}, 3500);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.channels) && data.channels.length > 0) {
                        console.log(`[Channels] Successfully loaded ${data.channels.length} dynamic channels from ${src}`);
                        tvChannels = data.channels;
                        try {
                            localStorage.setItem('footdroid_cached_channels_v3', JSON.stringify(data.channels));
                        } catch(_) {}
                        return;
                    }
                }
            } catch (err) {
                // Try next source
            }
        }

        // 3. Cached fallback
        try {
            const cached = localStorage.getItem('footdroid_cached_channels_v3');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    tvChannels = parsed;
                }
            }
        } catch (_) {}
    }

    async function loadGeneralTvChannels() {
        function fetchLocalTvXhr(url) {
            return new Promise(function(resolve, reject) {
                try {
                    var xhr = new XMLHttpRequest();
                    xhr.open('GET', url, true);
                    xhr.onreadystatechange = function() {
                        if (xhr.readyState === 4) {
                            if (xhr.status === 200 || xhr.status === 0) {
                                try { resolve(JSON.parse(xhr.responseText)); } catch(e) { reject(e); }
                            } else {
                                reject(new Error('XHR status ' + xhr.status));
                            }
                        }
                    };
                    xhr.onerror = reject;
                    xhr.send();
                } catch(err) { reject(err); }
            });
        }

        const applyPayload = (data) => {
            if (data && Array.isArray(data.categories) && data.categories.length > 0) {
                generalTvCategories = data.categories;
            }
            if (data && Array.isArray(data.channels) && data.channels.length > 0) {
                generalTvChannels = data.channels.map(ch => ({
                    ...ch,
                    isChannel: true,
                    isGeneralTv: true
                }));
                try {
                    localStorage.setItem('footdroid_cached_general_tv_v1', JSON.stringify(generalTvChannels));
                } catch (_) {}
                return true;
            }
            return false;
        };

        try {
            const localData = await fetchLocalTvXhr('tv_channels.json');
            if (applyPayload(localData)) {
                console.log(`[GeneralTV] Loaded ${generalTvChannels.length} channels from local tv_channels.json`);
            }
        } catch (_) {}

        if (generalTvChannels.length === 0) {
            try {
                const cached = localStorage.getItem('footdroid_cached_general_tv_v1');
                if (cached) applyPayload({ channels: JSON.parse(cached) });
            } catch (_) {}
        }

        // Apply fresh cloud token overlay updated every 2h by GitHub Actions (critical for Web/MSX where CORS blocks external M3U playlists)
        try {
            const liveRes = await fetchWithTimeout('tv_streams_live.json?t=' + Date.now(), {}, 4500);
            if (liveRes.ok) {
                const liveData = await liveRes.json();
                if (liveData && liveData.streams && typeof liveData.streams === 'object') {
                    Object.keys(liveData.streams).forEach(chId => {
                        const arr = liveData.streams[chId];
                        if (Array.isArray(arr) && arr.length > 0) {
                            dynamicStreamPool[chId] = arr;
                        }
                    });
                }
                if (liveData && Array.isArray(liveData.extraChannels) && liveData.extraChannels.length > 0) {
                    const existingIds = new Set(generalTvChannels.map(c => c.id));
                    liveData.extraChannels.forEach(ec => {
                        if (ec && ec.id && !existingIds.has(ec.id)) {
                            generalTvChannels.unshift({ ...ec, isChannel: true, isGeneralTv: true });
                            existingIds.add(ec.id);
                        }
                    });
                }
            }
        } catch (_) {}

        requestRussianEpg(false);
    }

    // Refresh TV card EPG progress bars every 30s without re-downloading XMLTV
    setInterval(() => {
        try {
            if (currentCategory === 'tv' && (!playerModal || playerModal.classList.contains('hidden')) && !isEpgModalOpen) {
                renderCurrentCategory();
            }
        } catch (_) {}
    }, 30000);

    // Startup
    async function init() {
        try {
            adaptScreenLayout();
            syncAppVersion();
            await loadDynamicChannels();
            await loadGeneralTvChannels();
            const liveBtn = categoriesNav ? categoriesNav.querySelector('[data-cat="live"]') : null;
            if (liveBtn) setFocus(liveBtn);

            await switchCategory('live', true);
        } catch (initErr) {
            console.error('[FootDroid Init Error]:', initErr);
            try {
                await switchCategory('channels', true);
            } catch (_) {}
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
