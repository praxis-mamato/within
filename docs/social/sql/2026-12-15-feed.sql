insert into social_posts (scheduled_at, media_type, image_url, caption, status) values
('2026-12-15 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-15.jpg',$q$Uranus is retrograde at 2°52' Gemini until Feb 8, 2027, when it turns direct at 1°40'. ♅

Uranus is sudden change; retrograde, it works inward. Old habits may surface to be rethought rather than replaced at once.

Ask the Oracle which house Gemini fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#uranus #retrograde #gemini #astrology #transits$q$,'queued'),
('2026-12-16 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-16.jpg',$q$The Sun trines Jupiter on Friday, Dec 18, exact at 26°58' (Sagittarius and Leo). ☉

Both signs are fire, so warmth and optimism line up. One generous yes may do more than five maybes.

Ask the Oracle which houses Sagittarius and Leo fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#sun #jupiter #sagittarius #leo #astrology$q$,'queued'),
('2026-12-17 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-17.jpg',$q$Uranus trines Pluto and is within 1.1° of exact; it perfects again on Jun 15, 2027. ♇

A trine links planets in the same element, here both air. A long cycle, so the pace is slow: small steady change over weeks.

Ask the Oracle which houses Gemini and Aquarius fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#uranus #pluto #astrology #transits #longcycle$q$,'queued'),
('2026-12-18 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-18.jpg',$q$Uranus sextiles Neptune and is within 1.1° of exact; it perfects again on Jan 15, 2027. ♅

A sextile is an easy link: new ideas and imagination can support each other. It may suit trying one small, odd idea.

Ask the Oracle which houses Gemini and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#uranus #neptune #astrology #transits #sextile$q$,'queued'),
('2026-12-19 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-19.jpg',$q$The Sun enters Capricorn on Tuesday, Dec 22, at the December solstice. ☉

Capricorn is an earth sign of structure and the long view. It may suit choosing the few goals worth carrying into the new year.

Ask the Oracle which house Capricorn fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#capricorn #solstice #astrology #sunsign #transits$q$,'queued'),
('2026-12-20 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-20.jpg',$q$The Sun moves from Sagittarius into Capricorn on Tuesday, Dec 22. ♑

From fire to earth: from big ideas to plain steps. In the Vedic zodiac the Sun stays in Sagittarius into January.

Ask the Oracle which house Capricorn fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#capricorn #solstice #vedicastrology #astrology #sunsign$q$,'queued'),
('2026-12-21 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-21.jpg',$q$The Full Moon in Cancer is at 2°14' on the evening of Wed, Dec 23 in the US (Dec 24, 01:28 UTC). 🌕

Cancer is home, family and care. A Full Moon lights what is full, so it may suit noticing what you already have.

Ask the Oracle which house Cancer fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#fullmoon #cancer #astrology #moonphases #holidays$q$,'queued'),
('2026-12-22 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-22.jpg',$q$The Sun squares Neptune tomorrow, Wednesday, Dec 23, exact at 1°38' (Capricorn and Aries). ☉

Neptune can blur plain facts. Confirm times, travel and plans in writing before the holiday.

Ask the Oracle which houses Capricorn and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#sun #neptune #capricorn #aries #astrology$q$,'queued'),
('2026-12-23 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-23.jpg',$q$Mercury trines Jupiter on Dec 23, exact at 26°50' (Sagittarius and Leo). ☿

Fire and fire: talk comes warm and generous. A good day for a kind message you have been putting off.

Ask the Oracle which houses Sagittarius and Leo fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #jupiter #astrology #transits #sagittarius$q$,'queued'),
('2026-12-24 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-24.jpg',$q$Mercury squares Neptune on Saturday, Dec 26, exact at 1°40' (Capricorn and Aries). ☿

Words and facts can blur. It may help to read messages twice and listen more than you decide.

Ask the Oracle which houses Capricorn and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #neptune #capricorn #aries #astrology$q$,'queued'),
('2026-12-25 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-25.jpg',$q$The Sun squares Saturn on Tuesday, Dec 29, exact at 8°15' (Capricorn and Aries). ☉

Saturn can feel like a closed door. A good day to name what is real and what to drop.

Ask the Oracle which houses Capricorn and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#sun #saturn #capricorn #aries #astrology$q$,'queued'),
('2026-12-26 23:00:00+00','IMAGE','https://withinoracle.app/social/2026-12-26.jpg',$q$Neptune sextiles Pluto and is within 2.3° of exact; it perfects again on Jun 28, 2027. ♆

A sextile is an easy link: imagination and deep change can support each other. A long cycle, so think in years, not days.

Ask the Oracle which houses Aries and Aquarius fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#neptune #pluto #astrology #transits #sextile$q$,'queued')
on conflict do nothing returning id, scheduled_at::date d, media_type;
