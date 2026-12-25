export interface StoryMusicTrack {
  id: string;
  title: string;
  artist: string;
  duration: string;
  durationSec: number;
  bpm: number;
  notes: number[];
  wave: OscillatorType;
  coverGradient: string;
  language?: string;
  tags?: string[];
  trending?: boolean;
  royaltyFree?: boolean;
}

export const STORY_MUSIC_TRACKS: StoryMusicTrack[] = [
  {
    id: 'none',
    title: 'Original / No music',
    artist: 'Keep original sound only',
    duration: '—',
    durationSec: 0,
    bpm: 0,
    notes: [],
    wave: 'sine',
    coverGradient: 'from-slate-600 to-slate-800',
    royaltyFree: false,
  },
  {
    id: 'brishti-bheja-raat',
    title: 'Brishti Bheja Raat',
    artist: 'Surjo Collective',
    duration: '0:34',
    durationSec: 34,
    bpm: 82,
    notes: [220.0, 261.63, 329.63, 392.0, 293.66, 329.63, 261.63, 246.94],
    wave: 'triangle',
    coverGradient: 'from-cyan-500 via-blue-600 to-indigo-700',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'rain', 'romantic', 'lofi'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'padma-nadir-gaan',
    title: 'Padma Nadir Gaan',
    artist: 'Bengal Folk Studio',
    duration: '0:42',
    durationSec: 42,
    bpm: 94,
    notes: [246.94, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    wave: 'sine',
    coverGradient: 'from-emerald-500 via-teal-600 to-cyan-700',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'folk', 'acoustic', 'river'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'shonali-bikel',
    title: 'Shonali Bikel',
    artist: 'Dhaka Lo-Fi',
    duration: '0:30',
    durationSec: 30,
    bpm: 86,
    notes: [261.63, 293.66, 349.23, 392.0, 440.0, 349.23, 329.63, 261.63],
    wave: 'triangle',
    coverGradient: 'from-amber-400 via-orange-500 to-rose-500',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'sunset', 'chill', 'dhaka'],
    royaltyFree: true,
  },
  {
    id: 'moner-akash',
    title: 'Moner Akash',
    artist: 'Kolkata Strings',
    duration: '0:38',
    durationSec: 38,
    bpm: 78,
    notes: [196.0, 246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 246.94],
    wave: 'sine',
    coverGradient: 'from-violet-500 via-purple-600 to-fuchsia-600',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'বাংলা গান', 'sky', 'kolkata', 'acoustic'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'chander-alo',
    title: 'Chander Alo',
    artist: 'Meghla Acoustic',
    duration: '0:33',
    durationSec: 33,
    bpm: 80,
    notes: [220.0, 261.63, 329.63, 349.23, 392.0, 349.23, 329.63, 261.63],
    wave: 'sine',
    coverGradient: 'from-slate-700 via-indigo-700 to-sky-500',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'বাংলা গান', 'moonlight', 'night', 'romantic'],
    royaltyFree: true,
  },
  {
    id: 'gramer-shokal',
    title: 'Gramer Shokal',
    artist: 'Bengal Flute Lab',
    duration: '0:40',
    durationSec: 40,
    bpm: 92,
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    wave: 'triangle',
    coverGradient: 'from-lime-500 via-green-600 to-emerald-700',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'বাংলা গান', 'morning', 'village', 'flute'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'bhalobashar-sur',
    title: 'Bhalobashar Sur',
    artist: 'Ruposhi Studio',
    duration: '0:35',
    durationSec: 35,
    bpm: 88,
    notes: [246.94, 293.66, 369.99, 440.0, 369.99, 329.63, 293.66, 246.94],
    wave: 'sine',
    coverGradient: 'from-rose-500 via-pink-500 to-fuchsia-600',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'বাংলা গান', 'love', 'romantic', 'melody'],
    royaltyFree: true,
  },
  {
    id: 'nodi-ar-akash',
    title: 'Nodi Ar Akash',
    artist: 'Sylhet Vibes',
    duration: '0:31',
    durationSec: 31,
    bpm: 96,
    notes: [196.0, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0],
    wave: 'triangle',
    coverGradient: 'from-teal-500 via-sky-500 to-blue-700',
    language: 'Bangla',
    tags: ['bangla', 'bengali', 'বাংলা', 'বাংলা গান', 'river', 'travel', 'chill'],
    royaltyFree: true,
  },
  {
    id: 'blue-hour',
    title: 'Blue Hour Lo-Fi',
    artist: 'Ambient Pulse',
    duration: '0:30',
    durationSec: 30,
    bpm: 84,
    notes: [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 392.0],
    wave: 'triangle',
    coverGradient: 'from-indigo-500 via-blue-600 to-cyan-500',
    language: 'Instrumental',
    tags: ['lofi', 'ambient', 'chill', 'english'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'sunny-pop',
    title: 'Sunny Pop Groove',
    artist: 'City Spark',
    duration: '0:28',
    durationSec: 28,
    bpm: 112,
    notes: [293.66, 369.99, 440.0, 587.33, 329.63, 440.0, 493.88, 659.25],
    wave: 'sine',
    coverGradient: 'from-amber-400 via-orange-500 to-rose-500',
    language: 'Instrumental',
    tags: ['pop', 'upbeat', 'happy', 'english'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'golden-coast',
    title: 'Golden Coast',
    artist: 'Coastal Drift',
    duration: '0:45',
    durationSec: 45,
    bpm: 96,
    notes: [246.94, 329.63, 392.0, 493.88, 196.0, 293.66, 392.0, 440.0],
    wave: 'triangle',
    coverGradient: 'from-teal-400 via-emerald-500 to-sky-500',
    language: 'Instrumental',
    tags: ['travel', 'summer', 'coast', 'english'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'acoustic-breeze',
    title: 'Acoustic Breeze',
    artist: 'Studio Strings',
    duration: '0:40',
    durationSec: 40,
    bpm: 90,
    notes: [220.0, 277.18, 329.63, 440.0, 246.94, 329.63, 369.99, 493.88],
    wave: 'sine',
    coverGradient: 'from-lime-500 via-emerald-600 to-teal-700',
    language: 'Instrumental',
    tags: ['acoustic', 'guitar', 'warm'],
    royaltyFree: true,
  },
  {
    id: 'midnight-drive',
    title: 'Midnight Drive',
    artist: 'Synth Wave',
    duration: '0:32',
    durationSec: 32,
    bpm: 104,
    notes: [196.0, 246.94, 293.66, 392.0, 174.61, 220.0, 261.63, 349.23],
    wave: 'sawtooth',
    coverGradient: 'from-fuchsia-600 via-purple-600 to-indigo-700',
    language: 'Instrumental',
    tags: ['synth', 'night', 'electronic'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'soft-keys',
    title: 'Soft Piano Keys',
    artist: 'Quiet Hours',
    duration: '0:35',
    durationSec: 35,
    bpm: 76,
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
    wave: 'sine',
    coverGradient: 'from-slate-500 via-slate-700 to-zinc-900',
    language: 'Instrumental',
    tags: ['piano', 'soft', 'calm'],
    royaltyFree: true,
  },
  {
    id: 'rooftop-beat',
    title: 'Rooftop Sunset Beat',
    artist: 'Velvet Tempo',
    duration: '0:30',
    durationSec: 30,
    bpm: 98,
    notes: [246.94, 293.66, 369.99, 440.0, 220.0, 293.66, 329.63, 392.0],
    wave: 'triangle',
    coverGradient: 'from-rose-500 via-pink-600 to-orange-500',
    language: 'Instrumental',
    tags: ['beat', 'sunset', 'groove'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'morning-espresso',
    title: 'Morning Espresso',
    artist: 'Corner Cafe',
    duration: '0:38',
    durationSec: 38,
    bpm: 88,
    notes: [261.63, 329.63, 392.0, 440.0, 293.66, 349.23, 440.0, 523.25],
    wave: 'sine',
    coverGradient: 'from-amber-700 via-orange-600 to-yellow-500',
    language: 'Instrumental',
    tags: ['cafe', 'jazz', 'morning'],
    royaltyFree: true,
  },
  // --- Hindi Tracks ---
  {
    id: 'shaam-ki-dhun',
    title: 'Shaam Ki Dhun',
    artist: 'Aarav Acoustic',
    duration: '0:36',
    durationSec: 36,
    bpm: 86,
    notes: [246.94, 293.66, 369.99, 440.0, 329.63, 369.99, 293.66, 246.94],
    wave: 'sine',
    coverGradient: 'from-orange-500 via-amber-500 to-rose-500',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'evening', 'romantic', 'bollywood', 'acoustic'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'aasmaan-ke-taare',
    title: 'Aasmaan Ke Taare',
    artist: 'Mumbai Nights',
    duration: '0:40',
    durationSec: 40,
    bpm: 92,
    notes: [261.63, 329.63, 392.0, 493.88, 349.23, 440.0, 392.0, 329.63],
    wave: 'triangle',
    coverGradient: 'from-purple-600 via-indigo-600 to-blue-600',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'stars', 'night', 'lofi', 'chill'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'dilli-lofi-nights',
    title: 'Dilli Lo-Fi Nights',
    artist: 'Desi Waves',
    duration: '0:31',
    durationSec: 31,
    bpm: 84,
    notes: [220.0, 261.63, 329.63, 392.0, 246.94, 293.66, 349.23, 329.63],
    wave: 'triangle',
    coverGradient: 'from-pink-500 via-rose-500 to-purple-600',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'delhi', 'dilli', 'lofi', 'beat'],
    royaltyFree: true,
  },
  // --- Bhojpuri Tracks ---
  {
    id: 'ganga-kinare-beats',
    title: 'Ganga Kinare Beats',
    artist: 'Purvanchal Pulse',
    duration: '0:32',
    durationSec: 32,
    bpm: 108,
    notes: [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
    wave: 'triangle',
    coverGradient: 'from-amber-500 via-orange-600 to-red-600',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'folk', 'dhol', 'up', 'bihar', 'ganga'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'sawan-ki-masti',
    title: 'Sawan Ki Masti',
    artist: 'Patna Rhythm Crew',
    duration: '0:35',
    durationSec: 35,
    bpm: 114,
    notes: [261.63, 329.63, 349.23, 392.0, 440.0, 392.0, 349.23, 329.63],
    wave: 'sine',
    coverGradient: 'from-emerald-500 via-lime-500 to-teal-600',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'monsoon', 'dance', 'upbeat', 'sawan'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'gaon-ki-subah',
    title: 'Gaon Ki Subah',
    artist: 'Desi Flute Studio',
    duration: '0:39',
    durationSec: 39,
    bpm: 90,
    notes: [220.0, 246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 220.0],
    wave: 'sine',
    coverGradient: 'from-yellow-500 via-amber-500 to-emerald-600',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'morning', 'flute', 'village', 'acoustic'],
    royaltyFree: true,
  },
  // --- Assamese Tracks ---
  {
    id: 'brahmaputra-breeze',
    title: 'Brahmaputra Breeze',
    artist: 'Guwahati Folk Lab',
    duration: '0:37',
    durationSec: 37,
    bpm: 92,
    notes: [246.94, 293.66, 329.63, 440.0, 392.0, 329.63, 293.66, 246.94],
    wave: 'sine',
    coverGradient: 'from-teal-500 via-cyan-600 to-emerald-700',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'river', 'assam', 'folk'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'bihu-fusion-beat',
    title: 'Bihu Fusion Beat',
    artist: 'Northeast Tempo',
    duration: '0:29',
    durationSec: 29,
    bpm: 118,
    notes: [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23],
    wave: 'triangle',
    coverGradient: 'from-rose-500 via-red-500 to-amber-500',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'bihu', 'dance', 'festive', 'assam'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'rongali-rhythm',
    title: 'Rongali Rhythm',
    artist: 'Tea Garden Strings',
    duration: '0:34',
    durationSec: 34,
    bpm: 98,
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63],
    wave: 'sine',
    coverGradient: 'from-green-600 via-emerald-500 to-cyan-500',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'অহমিয়া', 'rongali', 'spring', 'acoustic'],
    royaltyFree: true,
  },
  // --- Additional Hindi Tracks (total 8) ---
  {
    id: 'barish-ki-boondein',
    title: 'Barish Ki Boondein',
    artist: 'Monsoon Strings',
    duration: '0:35',
    durationSec: 35,
    bpm: 82,
    notes: [220.0, 261.63, 293.66, 349.23, 392.0, 349.23, 293.66, 261.63],
    wave: 'sine',
    coverGradient: 'from-sky-500 via-blue-600 to-indigo-600',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'হিন্দি', 'rain', 'monsoon', 'romantic', 'bollywood'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'chai-aur-shaam',
    title: 'Chai Aur Shaam',
    artist: 'Jaipur Indie',
    duration: '0:33',
    durationSec: 33,
    bpm: 88,
    notes: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
    wave: 'triangle',
    coverGradient: 'from-amber-600 via-orange-500 to-yellow-500',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'হিন্দি', 'chai', 'evening', 'chill', 'indie'],
    royaltyFree: true,
  },
  {
    id: 'safar-ka-geet',
    title: 'Safar Ka Geet',
    artist: 'Highway Pulse',
    duration: '0:42',
    durationSec: 42,
    bpm: 102,
    notes: [293.66, 329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63],
    wave: 'triangle',
    coverGradient: 'from-emerald-500 via-teal-600 to-blue-600',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'হিন্দি', 'travel', 'roadtrip', 'safar', 'upbeat'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'dil-ki-dhadkan',
    title: 'Dil Ki Dhadkan',
    artist: 'Studio Mehfil',
    duration: '0:37',
    durationSec: 37,
    bpm: 94,
    notes: [246.94, 293.66, 329.63, 392.0, 440.0, 369.99, 329.63, 293.66],
    wave: 'sine',
    coverGradient: 'from-rose-600 via-pink-500 to-orange-400',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'হিন্দি', 'love', 'romantic', 'melody', 'bollywood'],
    royaltyFree: true,
  },
  {
    id: 'raat-bhar-lofi',
    title: 'Raat Bhar Lo-Fi',
    artist: 'Bombay Tape Club',
    duration: '0:30',
    durationSec: 30,
    bpm: 78,
    notes: [196.0, 246.94, 293.66, 349.23, 392.0, 349.23, 293.66, 246.94],
    wave: 'triangle',
    coverGradient: 'from-indigo-700 via-purple-700 to-pink-600',
    language: 'Hindi',
    tags: ['hindi', 'हिंदी', 'হিন্দি', 'night', 'lofi', 'chill', 'mumbai'],
    royaltyFree: true,
  },
  // --- Additional Bhojpuri Tracks (total 7) ---
  {
    id: 'desi-dhol-vibes',
    title: 'Desi Dhol Vibes',
    artist: 'Bhojpur Beatbox',
    duration: '0:30',
    durationSec: 30,
    bpm: 118,
    notes: [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
    wave: 'triangle',
    coverGradient: 'from-red-600 via-orange-500 to-amber-400',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'ভোজপুরী', 'dhol', 'dance', 'party', 'bihar'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'mela-ki-raat',
    title: 'Mela Ki Raat',
    artist: 'Chhapra Groove',
    duration: '0:36',
    durationSec: 36,
    bpm: 110,
    notes: [293.66, 349.23, 392.0, 440.0, 392.0, 349.23, 293.66, 261.63],
    wave: 'triangle',
    coverGradient: 'from-fuchsia-600 via-amber-500 to-orange-600',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'ভোজপুরী', 'mela', 'festive', 'up', 'folk'],
    royaltyFree: true,
  },
  {
    id: 'banaras-morning',
    title: 'Banaras Morning',
    artist: 'Ghat Acoustic',
    duration: '0:38',
    durationSec: 38,
    bpm: 84,
    notes: [220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63],
    wave: 'sine',
    coverGradient: 'from-orange-500 via-yellow-500 to-teal-500',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'ভোজপুরী', 'banaras', 'morning', 'flute', 'calm'],
    royaltyFree: true,
  },
  {
    id: 'purvi-flute-groove',
    title: 'Purvi Flute Groove',
    artist: 'Eastern Folk Co',
    duration: '0:34',
    durationSec: 34,
    bpm: 96,
    notes: [246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 246.94, 220.0],
    wave: 'sine',
    coverGradient: 'from-emerald-600 via-teal-500 to-amber-500',
    language: 'Bhojpuri',
    tags: ['bhojpuri', 'भोजपुरी', 'ভোজপুরী', 'purvi', 'folk', 'flute', 'melody'],
    royaltyFree: true,
  },
  // --- Additional Assamese Tracks (total 7) ---
  {
    id: 'kaziranga-dawn',
    title: 'Kaziranga Dawn',
    artist: 'Assam Nature Sounds',
    duration: '0:41',
    durationSec: 41,
    bpm: 82,
    notes: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 220.0],
    wave: 'sine',
    coverGradient: 'from-emerald-700 via-green-500 to-lime-400',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'অহমিয়া', 'kaziranga', 'morning', 'nature'],
    royaltyFree: true,
  },
  {
    id: 'pepa-melody',
    title: 'Pepa Melody',
    artist: 'Brahma Folk Lab',
    duration: '0:31',
    durationSec: 31,
    bpm: 112,
    notes: [293.66, 329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63],
    wave: 'triangle',
    coverGradient: 'from-red-500 via-rose-500 to-yellow-500',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'অহমিয়া', 'pepa', 'bihu', 'folk'],
    trending: true,
    royaltyFree: true,
  },
  {
    id: 'majuli-sunset',
    title: 'Majuli Sunset',
    artist: 'Island Breeze Studio',
    duration: '0:36',
    durationSec: 36,
    bpm: 86,
    notes: [246.94, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 246.94],
    wave: 'sine',
    coverGradient: 'from-orange-500 via-pink-500 to-indigo-600',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'অহমিয়া', 'majuli', 'sunset', 'chill'],
    royaltyFree: true,
  },
  {
    id: 'kopou-phool-rhythm',
    title: 'Kopou Phool Rhythm',
    artist: 'Jorhat Beats',
    duration: '0:33',
    durationSec: 33,
    bpm: 106,
    notes: [261.63, 329.63, 349.23, 392.0, 440.0, 392.0, 349.23, 329.63],
    wave: 'triangle',
    coverGradient: 'from-purple-500 via-fuchsia-500 to-pink-500',
    language: 'Assamese',
    tags: ['assamese', 'oxomiya', 'axomiya', 'অসমীয়া', 'অহমিয়া', 'kopou', 'bihu', 'dance'],
    royaltyFree: true,
  },
];

export const STORY_STICKER_BADGES = [
  'NEW',
  'VIBES',
  'LIVE',
  'MOOD',
  'TOP',
  'DAY',
  'LOVE',
  'NOW',
];

export function findStoryMusicTrack(trackIdOrTitle?: string): StoryMusicTrack {
  if (!trackIdOrTitle) return STORY_MUSIC_TRACKS[0];
  const lower = trackIdOrTitle.trim().toLowerCase();
  return (
    STORY_MUSIC_TRACKS.find(
      (t) => t.id.toLowerCase() === lower || t.title.toLowerCase() === lower
    ) || STORY_MUSIC_TRACKS[0]
  );
}

/**
 * Plays a gentle looping ambient chord sequence using Web Audio API.
 * Returns a stop() cleanup function. Safe to call in browsers where audio may be blocked.
 */
export function startStoryMusicLoop(
  trackIdOrTitle: string,
  volumePercent = 65
): () => void {
  const track = findStoryMusicTrack(trackIdOrTitle);
  if (!track || track.id === 'none' || track.notes.length === 0) {
    return () => {};
  }

  let closed = false;
  let timer: number | null = null;
  let ctx: AudioContext | null = null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return () => {};

    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const masterGain = ctx.createGain();
    const clampedVol = Math.min(Math.max(volumePercent, 0), 100) / 100;
    masterGain.gain.value = Math.max(0.0, clampedVol * 0.14);
    masterGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = track.wave === 'sawtooth' ? 680 : 1400;
    filter.connect(masterGain);

    let step = 0;
    const stepMs = Math.max(240, Math.round((60 / Math.max(track.bpm, 60)) * 500));

    const triggerNote = () => {
      if (closed || !ctx || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const freq = track.notes[step % track.notes.length];
      step += 1;

      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, now);

      const durSec = (stepMs / 1000) * 1.65;
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.45, now + 0.045);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

      osc.connect(noteGain);
      noteGain.connect(filter);
      osc.start(now);
      osc.stop(now + durSec + 0.04);

      if (step % 4 === 1) {
        const bass = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(freq * 0.5, now);
        bassGain.gain.setValueAtTime(0.001, now);
        bassGain.gain.exponentialRampToValueAtTime(0.3, now + 0.08);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 1.4);
        bass.connect(bassGain);
        bassGain.connect(filter);
        bass.start(now);
        bass.stop(now + durSec * 1.45);
      }
    };

    triggerNote();
    timer = window.setInterval(triggerNote, stepMs);
  } catch {
    return () => {};
  }

  return () => {
    closed = true;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
    ctx = null;
  };
}

/**
 * Plays a looping StoryMusicTrack into an existing AudioContext and connects it to one or more
 * AudioNodes (for example, ctx.destination AND a MediaStreamAudioDestinationNode for recording).
 */
export function startStoryMusicToNodes(
  ctx: AudioContext,
  outputs: AudioNode[],
  trackIdOrTitle: string,
  volumePercent = 65
): () => void {
  const track = findStoryMusicTrack(trackIdOrTitle);
  if (!track || track.id === 'none' || track.notes.length === 0 || outputs.length === 0) {
    return () => {};
  }

  let closed = false;
  let timer: number | null = null;
  const masterGain = ctx.createGain();
  const clampedVol = Math.min(Math.max(volumePercent, 0), 100) / 100;
  masterGain.gain.value = Math.max(0.0, clampedVol * 0.16);
  outputs.forEach((node) => {
    try {
      masterGain.connect(node);
    } catch {
      // ignore invalid destination connection
    }
  });

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = track.wave === 'sawtooth' ? 680 : 1400;
  filter.connect(masterGain);

  let step = 0;
  const stepMs = Math.max(240, Math.round((60 / Math.max(track.bpm, 60)) * 500));

  const triggerNote = () => {
    if (closed || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    const freq = track.notes[step % track.notes.length];
    step += 1;

    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();
    osc.type = track.wave;
    osc.frequency.setValueAtTime(freq, now);

    const durSec = (stepMs / 1000) * 1.65;
    noteGain.gain.setValueAtTime(0.001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.45, now + 0.045);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

    osc.connect(noteGain);
    noteGain.connect(filter);
    osc.start(now);
    osc.stop(now + durSec + 0.04);

    if (step % 4 === 1) {
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(freq * 0.5, now);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.exponentialRampToValueAtTime(0.3, now + 0.08);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 1.4);
      bass.connect(bassGain);
      bassGain.connect(filter);
      bass.start(now);
      bass.stop(now + durSec * 1.45);
    }
  };

  triggerNote();
  timer = window.setInterval(triggerNote, stepMs);

  return () => {
    closed = true;
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    try {
      masterGain.disconnect();
      filter.disconnect();
    } catch {
      // ignore disconnect errors
    }
  };
}

