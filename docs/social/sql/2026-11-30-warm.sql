-- Warm look (Nov 30): swap the queued crystal-ball reels, add Dec 2 and Dec 5-12 reels and Dec 1-12 daily stories.
update social_posts set video_url = replace(video_url, '/reels/2026-12-', '/reels/warm-2026-12-'), cover_url = replace(cover_url, '/reels/2026-12-', '/reels/warm-2026-12-') where id in (163,164,165) and status = 'queued';
insert into social_posts (scheduled_at, media_type, video_url, cover_url, caption, status) values
('2026-12-02 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-02.mp4','https://withinoracle.app/social/reels/warm-2026-12-02-cover.jpg',$q$Mercury squares Jupiter on Friday, Dec 4, exact at 26°53' (Mercury in Scorpio, Jupiter in Leo). ☿

Jupiter inflates whatever it touches, so promises can outrun the details. A good habit that day: put numbers and dates in writing.

Ask the Oracle which houses Scorpio and Leo fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #jupiter #astrology #transits #scorpio$q$,'queued'),
('2026-12-05 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-05.mp4','https://withinoracle.app/social/reels/warm-2026-12-05-cover.jpg',$q$Mercury enters Sagittarius on Dec 6. ☿

Sagittarius is Mercury's detriment: big ideas, loose details. Worth reading messages twice before sending, since the tone can run bigger than meant.

Ask the Oracle which house Sagittarius fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #sagittarius #astrology #transits #communication$q$,'queued'),
('2026-12-06 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-06.mp4','https://withinoracle.app/social/reels/warm-2026-12-06-cover.jpg',$q$Mercury trines Neptune on Monday, Dec 7, exact at 1°37' (Mercury in Sagittarius, Neptune in Aries).

Intuition and words line up, which suits writing, music and brainstorming. Neptune blurs facts, so keep the details clear on paper.

Ask the Oracle which houses Sagittarius and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #neptune #astrology #transits #sagittarius$q$,'queued'),
('2026-12-07 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-07.mp4','https://withinoracle.app/social/reels/warm-2026-12-07-cover.jpg',$q$New Moon in Sagittarius: Dec 8 in the evening for the US (Dec 9, 00:52 UTC), at 16°57'. 🌑

Whole-sign houses from your Sun sign show where it lands, so read your rising sign too. Pause on yours.

What's moving today: withinoracle.app/astrology-today

#newmoon #sagittarius #astrology #houses #moonphases$q$,'queued'),
('2026-12-08 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-08.mp4','https://withinoracle.app/social/reels/warm-2026-12-08-cover.jpg',$q$Tonight (Dec 8 in the US, 00:52 UTC on Dec 9): New Moon at 16°57' Sagittarius, plus Mercury square Mars (4°53') and Venus square Pluto (3°45') on Dec 9. 🌑

A fresh start with some friction: sharp words and strong pulls in love and money. Write the intention, then pause before you send the hard message.

Ask the Oracle which houses are lit for you: link in bio.

What's moving today: withinoracle.app/astrology-today

#newmoon #sagittarius #astrology #transits #intentions$q$,'queued'),
('2026-12-09 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-09.mp4','https://withinoracle.app/social/reels/warm-2026-12-09-cover.jpg',$q$Saturn stations direct on Dec 10 at 7°55' Aries, after 137 days retrograde. 🪐

At a station a planet looks still from Earth, and its themes can feel loudest. Commitments you reviewed since July may start to move forward.

Ask the Oracle which house Aries fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#saturn #saturndirect #astrology #aries #transits$q$,'queued'),
('2026-12-10 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-10.mp4','https://withinoracle.app/social/reels/warm-2026-12-10-cover.jpg',$q$Saturn turns direct today, Dec 10, at 7°55' Aries. 🪐

In the Vedic zodiac Saturn sits in Pisces, in Uttara Bhadrapada nakshatra. A simple use of the day: pick one commitment from this year and give it a steady schedule.

Ask the Oracle which house Aries fills in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#saturn #saturndirect #vedicastrology #astrology #aries$q$,'queued'),
('2026-12-11 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-11.mp4','https://withinoracle.app/social/reels/warm-2026-12-11-cover.jpg',$q$Mercury trines Saturn on Dec 11, exact at 7°55' (Mercury in Sagittarius, Saturn in Aries). ☿

Plain words and firm plans: a good day to agree terms. Neptune turns direct tomorrow at 1°36' Aries.

Ask the Oracle which houses Sagittarius and Aries fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#mercury #saturn #astrology #transits #neptune$q$,'queued'),
('2026-12-12 16:30:00+00','REELS','https://withinoracle.app/social/reels/warm-2026-12-12.mp4','https://withinoracle.app/social/reels/warm-2026-12-12-cover.jpg',$q$Neptune turns direct today, Dec 12, at 1°36' Aries, after 158 days retrograde. 🌊

A retrograde Neptune blurs the picture; direct, it can start to clear. Venus also sextiles Mars at 5°44' (Scorpio and Virgo): desire and effort work together.

Ask the Oracle which houses Aries, Scorpio and Virgo fill in your chart: link in bio.

What's moving today: withinoracle.app/astrology-today

#neptune #neptunedirect #astrology #transits #venus$q$,'queued'),
('2026-12-01 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-01.mp4',NULL,'','queued'),
('2026-12-02 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-02.mp4',NULL,'','queued'),
('2026-12-03 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-03.mp4',NULL,'','queued'),
('2026-12-04 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-04.mp4',NULL,'','queued'),
('2026-12-05 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-05.mp4',NULL,'','queued'),
('2026-12-06 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-06.mp4',NULL,'','queued'),
('2026-12-07 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-07.mp4',NULL,'','queued'),
('2026-12-08 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-08.mp4',NULL,'','queued'),
('2026-12-09 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-09.mp4',NULL,'','queued'),
('2026-12-10 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-10.mp4',NULL,'','queued'),
('2026-12-11 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-11.mp4',NULL,'','queued'),
('2026-12-12 16:35:00+00','STORIES','https://withinoracle.app/social/stories/warm-2026-12-12.mp4',NULL,'','queued');
