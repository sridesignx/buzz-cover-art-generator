
export type MessageTone = 'standard' | 'casual' | 'formal' | 'enthusiastic';

export const MESSAGE_TONES: { id: MessageTone; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'casual', label: 'Casual' },
  { id: 'formal', label: 'Formal' },
  { id: 'enthusiastic', label: 'Enthusiastic' },
];

export const EVENT_TEMPLATES: Record<string, Record<MessageTone, string>> = {
  "Party": {
    standard: "YOU ARE INVITED\n\nJoin us for good vibes\nand great company.\n\nWe can't wait to see you!",
    casual: "PARTY TIME\n\nYo! It's happening at my place.\nGood music, cold drinks.\n\nDon't miss out!",
    formal: "CORDIAL INVITATION\n\nYou are invited to an\nevening of celebration.\n\nWe look forward to\nthe pleasure of your company.",
    enthusiastic: "LET'S PARTY!\n\nGet ready for an epic night.\nIt's going to be absolutely\nLEGENDARY!\n\nBe there!"
  },
  "Birthday": {
    standard: "BIRTHDAY CELEBRATION\n\nPlease join us in celebrating\na very special day.\n\nYour presence is the best gift!",
    casual: "ANOTHER YEAR\n\nCome hang out and\neat some cake with us.\n\nIt's gonna be fun!",
    formal: "A MILESTONE MOMENT\n\nWe request the honor of your\npresence to celebrate this\nsignificant occasion.",
    enthusiastic: "BIRTHDAY BASH!\n\nCake, confetti, and chaos!\nIt's time to celebrate.\n\nLet's gooooo!"
  },
  "Festival": {
    standard: "FESTIVAL DAY\n\nJoin us for a day of\nmusic and festivities.\n\nLet's make memories!",
    casual: "GOOD VIBES ONLY\n\nMusic, sun, and friends.\nCome vibe with us\nat the festival!",
    formal: "MUSICAL SHOWCASE\n\nWe invite you to experience\na curated showcase of\nartistry and performance.",
    enthusiastic: "BEATS & BASS\n\nThe festival of the year is here!\nGet ready to dance\nuntil the sun comes up!"
  },
  "Playdate": {
    standard: "PLAYDATE\n\nLet's get the kids together\nfor some fun time.\n\nParents welcome to chill!",
    casual: "KIDS HANG\n\nKids playing, parents relaxing.\nCome over for a bit.\n\nCasual vibes.",
    formal: "CHILDREN'S GATHERING\n\nWe would be delighted if\nyou could join us for\nan afternoon of play.",
    enthusiastic: "PLAYTIME POWER HOUR\n\nFun and games for everyone!\nIt's going to be a blast.\n\nDon't be late!"
  },
  "Hike": {
    standard: "TRAIL ADVENTURE\n\nJoin us for a hike.\nFresh air and great views\nawait us.",
    casual: "LET'S HIKE\n\nHitting the trails.\nCome grab some fresh air\nand stretch your legs.",
    formal: "NATURE EXCURSION\n\nWe invite you to partake in\na scenic excursion through\nnature's beauty.",
    enthusiastic: "SUMMIT SEEKERS\n\nThe mountains are calling!\nLet's conquer this peak\ntogether!"
  },
  "Movie": {
    standard: "MOVIE NIGHT\n\nYou're invited to watch\na great film with us.\n\nPopcorn included!",
    casual: "POPCORN & CHILL\n\nCome over, grab a spot,\nand watch a flick.\n\nSuper chill night.",
    formal: "PRIVATE SCREENING\n\nPlease join us for a\nprivate screening of a\ncinematic masterpiece.",
    enthusiastic: "MOVIE MAGIC\n\nBig screen, big sound,\nBIG FUN!\n\nGet ready for the show!"
  },
  "Date": {
    standard: "DATE NIGHT\n\nI'd love to take you out\nfor a special evening.\n\nJust you and me.",
    casual: "LET'S HANG\n\nLet's grab a drink or food.\nNo pressure, just fun.\n\nWhat do you say?",
    formal: "AN INVITATION\n\nI would be honored to\naccompany you for the evening.\n\nMay I have this pleasure?",
    enthusiastic: "THE BEST NIGHT\n\nCan't wait to see you!\nIt's going to be the\nbest date ever!"
  },
  "Concert": {
    standard: "LIVE CONCERT\n\nJoin us for an experience\nof live music.\n\nGood tunes guaranteed.",
    casual: "GIG NIGHT\n\nLive music, cold drinks.\nCome hang out and\nenjoy the show.",
    formal: "MUSICAL PERFORMANCE\n\nWe invite you to attend\nan evening of\nmusical excellence.",
    enthusiastic: "LIVE & LOUD\n\nGet ready to ROCK!\nIt's going to be an\nunforgettable night!"
  }
};

export function getMessageTemplate(eventType: string, tone: MessageTone): string {
  // Normalize event type key (e.g. "Party" vs "party")
  const normalizedType = Object.keys(EVENT_TEMPLATES).find(k => k.toLowerCase() === eventType.toLowerCase()) || "Party";
  return EVENT_TEMPLATES[normalizedType]?.[tone] || EVENT_TEMPLATES["Party"][tone];
}
