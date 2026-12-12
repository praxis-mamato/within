/**
 * Chiron and the two lunar nodes: the words. Chiron is the tender place you keep coming back to and
 * learn to care for (often how you end up helping others); the North Node is the less familiar way you
 * are growing toward, the South Node the well-worn gifts and habits you can lean on too long.
 * Draft text for the approver. Warm, plain, second person, possibilities rather than predictions.
 */

/** Chiron by sign: where the old ache tends to live, and the gift it can turn into. */
export const CHIRON_SIGN: Record<string, string> = {
  Aries: 'The ache may sit around simply taking up space: wanting things, going first, being allowed to exist loudly. You might have learned early to wait your turn. As it heals, you often become the person who helps others find their nerve.',
  Taurus: 'The ache may sit around safety, your body, and feeling you have enough, or are enough. Comfort might have felt unreliable once. As it heals, you can teach other people how to slow down and trust that steady ground is real.',
  Gemini: 'The ache may sit around being heard and understood: maybe you felt talked over, misread, or not smart enough. As it heals, your words often become a gift, the kind that help someone else finally say what they mean.',
  Cancer: 'The ache may sit around belonging, family, and being cared for the way you needed. Home might not have felt like a soft place to land. As it heals, you often know exactly how to make others feel held.',
  Leo: 'The ache may sit around being seen and celebrated for who you are, not for what you do. You might have dimmed your light to keep the peace. As it heals, you can be the one who cheers other people into their own shine.',
  Virgo: 'The ache may sit around being good enough: the feeling that if you fix one more thing, you might finally rest. As it heals, your care for details turns gentle, and you can help others without asking them to be perfect.',
  Libra: 'The ache may sit around relationships and fairness: giving more than you get, or feeling you have to earn your place with people. As it heals, you can model love that has room for both of you.',
  Scorpio: 'The ache may sit around trust, closeness, and loss: letting someone in can feel like a risk you know too well. As it heals, you can sit with other people in the deep end without flinching.',
  Sagittarius: 'The ache may sit around meaning and belief: maybe faith was shaken, or your questions weren’t welcome. As it heals, you can help others find a bigger picture that actually fits their life.',
  Capricorn: 'The ache may sit around achievement and authority: feeling you had to grow up early or prove your worth through work. As it heals, you can show others that being responsible and being tender can live together.',
  Aquarius: 'The ache may sit around fitting in: feeling like the odd one out, even in your own circle. As it heals, you often make space where other outsiders can finally feel at home.',
  Pisces: 'The ache may sit around boundaries and sensitivity: feeling everything, maybe carrying feelings that weren’t yours to carry. As it heals, your compassion becomes something steady that others can lean on.',
};

/** Chiron by house: the part of life where the tender spot tends to show up. */
export const CHIRON_HOUSE: Record<number, string> = {
  1: 'In your 1st house, it can show up in how you see yourself and your body, and in first impressions. Being fully yourself in a room may take courage.',
  2: 'In your 2nd house, it can show up around money, belongings, and self-worth. Learning that your worth isn’t a number is part of the healing.',
  3: 'In your 3rd house, it can show up in everyday talk, learning, and maybe with siblings. Finding your own voice is part of the healing.',
  4: 'In your 4th house, it can show up at home and in your family story. Building the home you needed is part of the healing.',
  5: 'In your 5th house, it can show up in play, creativity, romance, or with children. Letting yourself enjoy things without earning them is part of the healing.',
  6: 'In your 6th house, it can show up in work, routines, and how you treat your body day to day. Kind, steady habits are part of the healing.',
  7: 'In your 7th house, it can show up in close partnerships. The people you choose may mirror the old ache back to you, and that’s often where it softens.',
  8: 'In your 8th house, it can show up around intimacy, trust, shared money, and loss. Letting someone close, slowly and safely, is part of the healing.',
  9: 'In your 9th house, it can show up in beliefs, study, and travel. Trusting your own sense of what life means is part of the healing.',
  10: 'In your 10th house, it can show up in your career and public life, maybe as fear of being judged. Doing work that uses your own story is part of the healing.',
  11: 'In your 11th house, it can show up with friends, groups, and hopes for the future. Finding your people is part of the healing.',
  12: 'In your 12th house, it can show up quietly, in what you keep to yourself. Rest, solitude, and gentle inner work are part of the healing.',
};

/** Chiron touching a personal planet in the birth chart (close aspect): what the ache colors. */
export const CHIRON_CONTACT: Record<string, string> = {
  Sun: 'Chiron touches your Sun, so the ache may be bound up with your sense of who you are. Being yourself can feel tender, and it’s also where your strength comes from.',
  Moon: 'Chiron touches your Moon, so the ache may live in your feelings and in how you were cared for. Gentleness toward your own needs goes a long way.',
  Mercury: 'Chiron touches your Mercury, so the ache may show up in how you think and speak. Your words can heal others because you know how much they matter.',
  Venus: 'Chiron touches your Venus, so the ache may show up in love and in feeling lovable. Receiving care can be the brave part.',
  Mars: 'Chiron touches your Mars, so the ache may show up around anger and going after what you want. Learning that your drive is allowed is part of the healing.',
  Ascendant: 'Chiron sits close to your rising sign, so the tender spot may be easy for others to sense, even before you say a word. You often put people at ease because you know what it is to feel exposed.',
};

/** The North Node by sign: the less familiar way you are growing toward. */
export const NORTH_NODE_SIGN: Record<string, string> = {
  Aries: 'You’re growing toward putting yourself first sometimes: acting on your own instincts and trusting that your wants count.',
  Taurus: 'You’re growing toward simplicity and steadiness: enjoying what you have, trusting your body, and letting life be calm.',
  Gemini: 'You’re growing toward curiosity: asking questions, listening, and letting your mind stay open instead of certain.',
  Cancer: 'You’re growing toward softness: home, feelings, and letting yourself be looked after as well as being the strong one.',
  Leo: 'You’re growing toward joy and self-expression: being seen, playing, and making something that is unmistakably yours.',
  Virgo: 'You’re growing toward practical care: daily rhythms, useful work, and small acts that keep you grounded.',
  Libra: 'You’re growing toward partnership: letting people in, meeting halfway, and learning you don’t have to do it all alone.',
  Scorpio: 'You’re growing toward depth: honest closeness, sharing what’s real, and letting change happen.',
  Sagittarius: 'You’re growing toward the bigger picture: adventure, faith in your own path, and saying what you believe.',
  Capricorn: 'You’re growing toward building something of your own: taking yourself seriously and stepping into your authority.',
  Aquarius: 'You’re growing toward community and your own way of doing things: friends, causes, and the future you care about.',
  Pisces: 'You’re growing toward trust and surrender: intuition, compassion, and letting go of having to control every detail.',
};

/** The South Node by sign: the familiar gifts and habits you came in with, and can lean on too long. */
export const SOUTH_NODE_SIGN: Record<string, string> = {
  Aries: 'You came in knowing how to be brave and independent. It’s a real gift. The habit to watch is going it alone when someone would gladly meet you.',
  Taurus: 'You came in knowing how to make things steady and secure. It’s a real gift. The habit to watch is holding on to comfort when something is asking to change.',
  Gemini: 'You came in quick, curious, and good with words. It’s a real gift. The habit to watch is gathering more information when what you need is to trust your own answer.',
  Cancer: 'You came in knowing how to nurture and protect. It’s a real gift. The habit to watch is tending everyone else’s needs and staying in the safe nest when you’re ready for the world.',
  Leo: 'You came in warm, creative, and at ease being seen. It’s a real gift. The habit to watch is needing the spotlight or approval when belonging to something bigger would feed you more.',
  Virgo: 'You came in capable, careful, and good at fixing things. It’s a real gift. The habit to watch is worry and over-managing when you could trust and let go.',
  Libra: 'You came in knowing how to keep the peace and read other people. It’s a real gift. The habit to watch is shaping yourself around others when your own voice is needed.',
  Scorpio: 'You came in deep, perceptive, and strong in a crisis. It’s a real gift. The habit to watch is bracing for the worst when simple steadiness is available.',
  Sagittarius: 'You came in with a big-picture mind and plenty of conviction. It’s a real gift. The habit to watch is already knowing the answer when the people right in front of you have something to teach.',
  Capricorn: 'You came in responsible and capable, often the grown-up in the room. It’s a real gift. The habit to watch is carrying everything yourself when your feelings and your home need you too.',
  Aquarius: 'You came in independent and a little ahead of your time. It’s a real gift. The habit to watch is staying detached or blending into the group when your own heart wants to be seen.',
  Pisces: 'You came in intuitive, kind, and able to feel what others feel. It’s a real gift. The habit to watch is drifting or rescuing when clear, practical steps would help you more.',
};

/** The nodes by house: where the North Node pulls you, and the house opposite where the South Node rests. */
export const NODE_HOUSE: Record<number, string> = {
  1: 'Growth comes through standing on your own and trusting your instincts.',
  2: 'Growth comes through building your own resources and knowing what you value.',
  3: 'Growth comes through everyday conversation, learning, and staying curious close to home.',
  4: 'Growth comes through home, family, and your inner life.',
  5: 'Growth comes through creativity, play, romance, and doing things for the joy of it.',
  6: 'Growth comes through daily habits, useful work, and caring for your body.',
  7: 'Growth comes through partnership and letting other people matter to you.',
  8: 'Growth comes through intimacy, shared resources, and letting yourself change.',
  9: 'Growth comes through study, travel, and finding what you believe.',
  10: 'Growth comes through your work in the world and stepping into a visible role.',
  11: 'Growth comes through friends, groups, and the future you want to help build.',
  12: 'Growth comes through rest, solitude, and a spiritual or inner practice.',
};

/** Chiron in transit to a natal point, by aspect. {target} is the natal theme. */
export const CHIRON_TRANSIT: Record<string, string> = {
  conjunct: 'Chiron meeting {target} can bring an old tender spot to the surface. It isn’t a punishment; it’s often a chance to tend it with more care than you could before.',
  sextile: 'Chiron supporting {target} can open a gentle chance to heal something here, often through a kind conversation, a teacher, or helping someone else.',
  square: 'Chiron squaring {target} can press on a sore place, so small things may sting more than usual. Being honest about what hurts is where it starts to ease.',
  trine: 'Chiron trining {target} can make healing feel more natural here. What you’ve learned from your own hurts may be easier to share.',
  opposite: 'Chiron opposing {target} can bring an old ache up through other people. What stings in them may point to something in you that wants care.',
};

export const CHIRON_TEXT = {
  title: 'Chiron and your lunar nodes',
  intro: 'Chiron is the tender place you keep coming back to, and the place you often end up helping others from. The lunar nodes are an axis: the North Node is the less familiar way you are growing toward, and the South Node, directly opposite, is what comes naturally and what you can lean on too long.',
  chironReturn: 'This is your Chiron return, around age 50: Chiron comes back to where it was when you were born. Many people find old hurts revisited and finally held differently, and a clearer sense of what they have to offer because of them.',
  noChiron: 'Chiron’s position is only calculated for births from 1900 to 2119, so it isn’t included here.',
  axis: 'Both ends matter. The South Node is where you can rest and draw strength; the North Node is where life keeps nudging you to stretch.',
};
