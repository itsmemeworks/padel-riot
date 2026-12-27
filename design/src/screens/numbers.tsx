import { COLOUR, TIME } from '../../tokens/source.mjs'
/* Stats, pairs, rivals, records, predictions, players, badges and Wrapped.
   Every figure on these screens is counted from the same 96 fictional matches, so any person, pair, date or period can be picked and it still adds up. */
import {
  Activity,
  Armchair,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Brain,
  CalendarDays,
  Check,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Croissant,
  Crown,
  Download,
  Ellipsis,
  Eye,
  FileSpreadsheet,
  FolderDown,
  Glasses,
  Heart,
  Link2,
  Luggage,
  MailX,
  MessageCircle,
  Moon,
  Mountain,
  Orbit,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Route,
  Send,
  Share2,
  Shield,
  Ship,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Table2,
  Target,
  Timer,
  Trophy,
  Undo2,
  UserPlus,
  Users,
  VenetianMask,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  A,
  AppContext,
  Btn,
  Chip,
  Coin,
  Coins,
  Court,
  cx,
  Empty,
  Form,
  Group,
  heat,
  IconBtn,
  Menu,
  Meter,
  Note,
  Page,
  Pair,
  Panel,
  Rain,
  Row,
  Rows,
  seats,
  Seg,
  Sets,
  Sheet,
  Stat,
  Switch,
  Tag,
  Text,
  Toast,
  useApp,
  useT,
  type Sky,
  Both,
  short,
  letters,
} from '../kit'
import { D, FULL, ME, n, NIGHT, PEOPLE, SQUAD, type Name } from '../data'
import type { Section } from '../registry'

const SEASON = `260304 2030 xrfm 46.64.75 jz ln aa-ac-dc
260307 1900 mfrj 46.60.61 xzl n aacac--d
260310 1900 nflr 36.46 zxjm - -d--dddd
260313 1900 jznr 60.76 lm fx adaaadcc
260316 1000 mfxj 16.67 - rlnz ddcdcddc
260319 1900 lnrm 06.16 xjf z dcd-aa-d
260322 1900 jxrz 46.63.63 - mfln bdbbbabd
260325 2030 rzln 46.76.75 xjfm - aca-cbcb
260328 1000 xrjz 63.76 nlm f ad-cddad
260331 1900 lxnm 36.67 f jrz dadda-dd
260403 1900 nlzx 64.62 m fjr dcadaaaa
260406 1900 mfrz 61.76 ljn x d--dd-ca
260409 1000 mlfx 46.76.60 nr jz adaddba-
260412 1900 jxrm 46.63.64 fln z aab-a-bb
260415 2030 zmnj 61.61 fl rx ac-aa-cd
260418 1900 mzjf 06.67 rl nx cdddcdcd
260421 1000 fnlz 46.60.75 - mjrx cd-cd-c-
260424 1900 jxnl 61.60 rz mf aaa-dcca
260427 1900 mjnr 46.63.62 l fzx bd--ddbd
260430 1900 njmf 06.36 - rlzx ddaddcad
260503 1000 xfjz 46.06 m rln dacdc-cd
260506 2030 nlmj 46.16 z frx -aada---
260509 1900 njfx 26.16 m rlz add-dd--
260512 1900 rjfx 46.62.64 nmz l aadadccd
260515 1000 mzlf 62.60 rjxn - -aaccac-
260518 1900 xzjn 16.16 lf mr c-acdaaa
260521 1900 fljm 63.62 xrzn - dccadadc
260524 1900 njrl 46.64.75 m fzx cddabdbc
260527 2030 nxfl 06.67 jmrz - ad-da-d-
260530 1900 mzjf 63.62 ln rx aad-d---
260602 1900 frjl 46.06 - mnzx d-a-dadc
260605 1900 jmln 46.76.75 fz rx cd-dcadb
260608 1000 fljz 16.46 rn mx caddd-dc
260611 1900 xljn 46.16 zfm r cdacc--c
260614 1900 lmzf 46.64.61 - jrnx -bcdbc-a
260617 2030 fxlz 63.76 n mjr -a-d-a-a
260620 1000 mnzx 16.46 f jrl ddcdad-d
260623 1900 rflj 64.46.57 mz nx dda-dc-c
260626 1900 fzmj 61.63 xrn l cdcadaaa
260629 1900 flnx 16.46 r mjz cad---cc
260702 1000 jrfz 64.46.36 lx mn -ac-aada
260705 1900 jfmr 64.61 zx ln ddcccadc
260708 2030 xjlf 63.63 mzn r dc-c-dad
260711 1900 xnfm 46.63.60 rzlj - -adcc---
260714 1000 jfzn 61.60 ml rx cacadcda
260717 1900 rxlj 16.46 f mnz dddc-da-
260720 1900 xrml 16.26 jn fz ---dcd-d
260723 1900 lfmr 46.06 nxz j c--adcca
260726 1000 znjl 64.26.57 mfr x dcccdccd
260729 2030 lxrj 61.76 mfz n -ddaadcd
260801 1900 jmlf 64.64 rxn z --dad-c-
260804 1900 mnxl 62.60 - fjrz dca-a--d
260807 1000 lfrn 46.26 mxj z a--dddcd
260810 1900 fjml 63.64 - rnzx -da-ddaa
260813 1900 xjzl 36.67 - mfrn cacddcdd
260816 1900 lxfz 36.67 jrmn - dd-adddd
260819 2030 nxzl 46.63.75 m fjr -ab---ab
260822 1900 xmrj 62.76 nz fl -da--dcd
260825 1900 mjrx 64.67.16 f lnz -acdcdc-
260828 1900 xjfn 46.16 mlr z ddaaad-d
260831 1000 flrn 36.16 j mzx d-add-a-
260903 1900 xzrn 46.61.60 - mfjl db-ddddd
260906 1900 xzlf 60.62 m jrn ac--cdda
260909 2030 rzfj 46.36 m lnx a-cadc-c
260912 1000 mrjl 62.60 znxf - -cdac-dc
260915 1900 mjrl 63.64 nz fx cd-cad--
260918 1900 rmlj 60.76 nxf z ad-c----
260921 1900 rjxm 64.46.06 f lnz -a-dc-ac
260924 1000 nxmz 06.67 jfrl - acdaa--d
260927 1900 zjrm 63.62 fn lx -caaaaa-
260930 2030 xrjm 16.46 lnz f daadc--a
261003 1900 lzrj 61.61 - mfnx -aa-da-d
261006 1000 flmz 46.76.75 n jrx cabd----
261009 1900 nmfz 46.36 rxj l ccddcdd-
261012 1900 rxjl 26.67 nm fz d-dcda-c
261015 1900 jmnz 64.60 - frlx cc--dad-
261018 1000 jfxn 46.61.64 m rlz bdd-cbbc
261021 2030 jmrx 46.76.75 fnz l -ccb-cad
261024 1900 fmxj 60.76 lrz n accddad-
261027 1900 jmnx 46.64.64 r flz ac-cdbbb
261030 1000 xfzm 46.64.60 j rln -acacbbb
261102 1900 njmz 64.60 flxr - c-c-cacc
261105 1900 znlm 60.64 fjrx - cdadcdcd
261108 1900 jfmr 46.76.75 - lnzx c--aadd-
261111 2030 rxfj 36.67 nzlm - -cdaaddc
261114 1900 zlxm 64.64 j frn daaaddad
261117 1900 lzfn 16.06 rjxm - dadd--ac
261120 1900 mfjl 26.36 - rnzx cadd-dd-
261123 1000 xfjn 61.62 mrlz - ca-d-c-a
261126 1900 zmnl 46.60.64 - fjrx cdaabbd-
261129 1900 jnmf 16.36 z rlx --dc-dcd
261202 2030 mrjl 46.76.75 fnz x bbb-bd-a
261205 1000 mjnz 61.62 l frx a--daa-a
261208 1900 mrzf 63.60 n jlx --c-a-aa
261211 1900 mjnf 60.60 rxzl - aa--ccca
261214 1900 mrzl 63.46.75 - fjnx cdaa-c-d`
const BADGES = `played-1|c|First serve|Play your first match|1|1
won-1|c|Off the mark|Win a match|1|@Trophy
comebacks-1|u|Never say die|Win from a set down|1|@Undo2
winsRun-3|s|Hot hands|Win three in a row|3|3
played-10|c|The regular|Play ten matches|10|10
exact-1|p|Crystal ball|Nail the exact set score|1|@Eye
mateWins-3|m|Full house|Win with three different partners|3|3
bagels-1|g|No crumbs|Win a set 6–0|1|6–0
weekends-5|c|Weekend warrior|Play five weekend matches|5|SAT
ties-5|u|Nerves of steel|Win five tie-breaks|5|7–6
nights-10|c|Night shift|Play ten matches from 8pm|10|@Moon
duo-10|m|Power pair|Win ten times with one partner|10|10
sweeps-10|g|Quick work|Win ten in straight sets|10|2–0
exact-3|p|Hat trick|Predict three exact scores|3|3
cups-1|c|Cup royalty|Win a Cup|1|@Crown
winsRun-6|s|Unstoppable|Win six in a row|6|6
nemesis-15|r|Rent free|Beat one rival 15 times|15|15
deciders-10|u|Pressure player|Win ten deciding sets|10|10
sets-100|g|Century club|Win 100 sets|100|100
played-50|c|Frequent flyer|Play 50 matches|50|50
hours-100|c|Court resident|Spend 100 hours on court|100|100h
won-100|c|Legend|Win 100 matches|100|100
mornings-3|c|Breakfast club|Play 3 matches starting before noon|3|@Sun
won-25|c|Quarter century|Win 25 matches|25|25
played-100|c|Club furniture|Play 100 matches|100|@Armchair
sevens-1|g|Extra time|Win a set 7–5|1|7–5
sweeps-5|g|Clean sweep|Win 5 matches in straight sets|5|5
games-250|g|Game collector|Win 250 games|250|250
mirror-1|g|Déjà vu|Win two sets by the same score in one match|1|@Copy
bagels-10|g|Head baker|Win 10 sets 6–0|10|@ChefHat
marathon-34|g|Last ones out|Play 34 games in a match|34|34
double-1|g|Double glazing|Win a match 6–0, 6–0|1|@Croissant
games-1000|g|The grand|Win 1,000 games|1000|1K
setsRun-6|s|Six appeal|Win 6 sets in a row|6|VI
openersRun-5|s|Straight out the blocks|Win the opening set in 5 matches running|5|@Timer
winsRun-5|s|High five|Win 5 matches in a row|5|5
sweepsRun-3|s|No messing|Win 3 straight-set matches in a row|3|@Zap
tiesRun-3|s|Ice cold|Win 3 consecutive tie-breaks|3|@Snowflake
decidersRun-4|s|Last word|Win 4 consecutive deciding sets|4|4
partnersRun-3|s|Pass it on|Win 3 matches in a row with 3 different partners|3|@Repeat
setsRun-12|s|On another planet|Win 12 sets in a row|12|@Orbit
winsRun-10|s|Untouchable|Win 10 matches in a row|10|10
ties-3|u|Hold your nerve|Win 3 tie-breaks|3|3
super-1|u|First to ten|Win a match tie-break|1|10
stolen-1|u|Daylight robbery|Win a match with fewer games than the other team|1|@VenetianMask
finalTie-1|u|Right to the wire|Win a deciding third set 7–6|1|@Activity
twoTies-1|u|Double or nothing|Win 2 tie-breaks in one match|1|x2
comebacks-10|u|The comeback kid|Win 10 matches from a set down|10|10
extended-1|u|Sudden drama|Win a match tie-break with 11 or more points|1|11
bakeryReturn-1|u|Return to sender|Lose the first set 0–6 and still win|1|@MailX
mates-4|m|Social butterfly|Play with 4 different partners|4|@Users
mateRepeat-4|m|Everyone’s favourite|Win twice with 4 different partners|4|@Heart
duo-5|m|Double act|Win 5 matches with the same partner|5|5
duoRun-5|m|Telepathy|Win 5 in a row as a pair|5|@Brain
mateSweeps-4|m|Clean team|Win in straight sets with 4 partners|4|@Sparkles
mateDeciders-4|m|All aboard|Win deciding sets with 4 partners|4|@Ship
mateBacks-4|m|Against the odds|Win from a set down with 4 partners|4|@Mountain
mateBagels-4|m|Breakfast for five|Win a 6–0 set with 4 partners|4|6–0
mateFive-4|m|Five a side|Win five times each with 4 partners|4|5x5
duo-20|m|Joined at the grip|Win 20 matches with one partner|20|20
rivals-4|r|The hit list|Beat 4 different opponents|4|@Target
bounce-1|r|Back with a bang|Win on your return from a sit-out|1|@Volume2
turncoat-1|r|Switch sides|Beat your last partner in your next match|1|@ArrowLeftRight
revenge-1|r|Run it back|Lose to a pair, then beat them next time|1|@RotateCcw
rivalPairs-6|r|Six of the best|Beat 6 different pairs|6|6
rivalSweeps-4|r|No passengers|Beat 4 opponents in straight sets|4|@Luggage
rivalBacks-4|r|Plot twist|Beat 4 opponents from a set down|4|@Route
rivalTies-4|r|Cool as you like|Win tie-breaks against 4 opponents|4|@Glasses
nemesis-25|r|Still rent free|Beat one rival 25 times|25|25
everyDraw-12|r|Final boss|Win 12 different team matchups|12|@Skull`
const EARNED: Record<string, string> = {
  maya: '260304 260307 260307 260406 260418 260313 260331 260307 260614 260822 6/6/10 261205 260723 260319 0/0/1 261211 14/14/15 261202 77/77/100 261129 82/82/100 35/35/100 260515 261015 55/55/100 260605 260430 260711 260415 260921 260605 261211 644/644/1000 260406 260804 260924 260406 260409 3/3/4 260406 1/9/12 7/7/10 260409 0/0/1 0/0/1 0/0/1 0/0/1 261202 0/0/1 0/0/1 260409 260614 260915 261027 260415 260921 260921 260515 261202 11/11/20 260319 260331 260409 260530 260415 260406 260409 260406 14/14/25 260614',
  finn: '260304 260307 260307 260430 260503 260310 260421 260307 260530 260816 6/6/10 8/8/10 260714 260418 0/0/1 261030 10/10/15 7/7/10 60/60/100 261211 75/75/100 27/27/100 260421 261117 50/50/100 260421 260521 260702 0/0/1 9/9/10 261006 0/0/1 515/515/1000 260828 0/4/5 261024 260828 260617 261108 260430 0/6/12 0/9/10 260527 0/0/1 0/0/1 0/0/1 0/0/1 7/7/10 0/0/1 0/0/1 260418 260702 260909 261018 260521 261006 261006 260527 2/2/4 8/8/20 260418 260406 260430 260702 260521 260430 260421 260527 10/10/25 260705',
  jay: '260307 260313 260322 260322 260427 260313 260418 260313 260418 261012 9/9/10 261205 260611 260322 0/0/1 2/5/6 261021 261021 83/83/100 261021 91/91/100 39/39/100 260503 260909 61/61/100 260524 260503 260611 260322 261211 260605 261211 673/673/1000 260611 260717 260623 260714 0/2/3 260512 260427 4/8/12 2/5/10 260418 0/0/1 0/0/1 0/0/1 0/0/1 261021 0/0/1 0/0/1 260415 260524 260708 260708 260506 260524 260524 260602 261012 11/11/20 260316 260313 260313 260316 260424 260316 260427 260316 17/17/25 260524',
  ruby: '260304 260304 260304 261214 260412 260313 260319 260319 260524 261202 8/8/10 7/7/10 9/9/10 260322 0/0/1 3/3/6 9/9/15 6/6/10 41/41/100 41/41/50 61/61/100 15/15/100 260807 15/15/25 41/41/100 260304 260807 260825 0/0/1 5/5/10 260325 0/0/1 438/438/1000 1/5/6 2/2/5 3/3/5 0/1/3 1/2/3 2/2/4 1/2/3 1/5/12 3/3/10 260825 0/0/1 0/0/1 0/0/1 0/0/1 5/5/10 0/0/1 0/0/1 260313 3/3/4 261202 3/3/5 260807 261202 261202 1/1/4 1/1/4 7/7/20 260319 260807 260319 260328 260723 260328 260325 260328 9/9/25 261214',
  liv: '260310 260310 260409 261012 260515 260310 260409 260409 260816 261006 8/8/10 6/6/10 261003 260322 0/0/1 0/3/6 8/8/15 5/5/10 44/44/100 49/49/50 73/73/100 18/18/100 260515 18/18/25 49/49/100 260623 260602 260726 261003 3/3/10 260325 0/0/1 470/470/1000 0/5/6 260605 0/3/5 0/2/3 0/2/3 0/3/4 261012 0/5/12 0/3/10 260729 0/0/1 0/0/1 0/0/1 0/0/1 5/5/10 0/0/1 0/0/1 260409 261003 261012 1/4/5 260602 3/3/4 3/3/4 3/3/4 1/1/4 6/6/20 260403 260310 260403 260521 260602 260403 260623 260729 8/8/25 260813',
  nico: '260310 260331 260421 260819 260427 260310 260421 260421 260726 1/1/5 5/5/10 4/4/10 261102 260325 0/0/1 0/5/6 11/11/15 4/4/10 40/40/100 42/42/50 63/63/100 16/16/100 260714 16/16/25 42/42/100 260421 260629 260819 260518 6/6/10 260325 0/0/1 379/379/1000 260831 261117 260831 261117 0/1/3 0/1/4 260819 0/7/12 0/5/10 1/1/3 0/0/1 0/0/1 0/0/1 0/0/1 4/4/10 0/0/1 0/0/1 260331 260828 4/4/5 0/4/5 260629 3/3/4 3/3/4 261102 0/0/4 4/4/20 260524 260331 260331 260524 260711 260629 260711 2/2/4 11/11/25 261102',
  zoe: '260313 260313 260325 260702 260503 260310 260415 260313 260530 260924 5/5/10 5/5/10 260816 260322 0/0/1 0/3/6 8/8/15 4/4/10 50/50/100 42/42/50 63/63/100 21/21/100 260503 21/21/25 42/42/100 260325 260530 260819 260415 8/8/10 260325 0/0/1 438/438/1000 261003 261009 0/3/5 261003 260924 0/1/4 261003 0/7/12 0/3/10 260813 0/0/1 0/0/1 0/0/1 0/0/1 4/4/10 0/0/1 0/0/1 260415 260903 261126 3/4/5 260626 261126 261126 261105 1/1/4 5/5/20 260415 260313 260816 260530 260530 260503 260702 260813 8/8/25 260816',
  max: '260304 260304 260304 260322 260503 260310 260509 260424 260509 260822 9/9/10 5/5/10 260822 260325 0/0/1 1/5/6 7/7/15 9/9/10 47/47/100 44/44/50 66/66/100 21/21/100 260409 21/21/25 44/44/100 260304 260617 260813 260322 6/6/10 261021 0/0/1 469/469/1000 260629 1/4/5 260711 260629 0/2/3 260903 260629 2/8/12 1/5/10 260617 0/0/1 0/0/1 0/0/1 0/0/1 9/9/10 0/0/1 0/0/1 260403 260711 260708 260708 260620 260903 260903 260921 1/1/4 5/5/20 260322 260316 260328 260424 260509 260328 260322 260328 7/7/25 260711',
}

/* ---------- the season, unpacked */
const KEY: Record<string, Name> = {
    m: 'maya',
    f: 'finn',
    j: 'jay',
    r: 'ruby',
    l: 'liv',
    n: 'nico',
    z: 'zoe',
    x: 'max',
  },
  CALL: Record<string, [number, number]> = { a: [2, 0], b: [2, 1], c: [1, 2], d: [0, 2] }
type M = {
  i: number
  day: string
  time: string
  teams: [[Name, Name], [Name, Name]]
  sets: [number, number][]
  win: 0 | 1
  rest: Name[]
  away: Name[]
  calls: Partial<Record<Name, [number, number]>>
}
const unpack = (line: string, i: number): M => {
  const [d, tm, who, st, rest, away, calls] = line.split(' '),
    p = [...who].map((c) => KEY[c]),
    sets = st.split('.').map((s) => [+s[0], +s[1]] as [number, number])
  return {
    i,
    day: `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`,
    time: tm.slice(0, 2) + ':' + tm.slice(2),
    teams: [
      [p[0], p[1]],
      [p[2], p[3]],
    ],
    sets,
    win: sets.filter(([a, b]) => a > b).length > sets.length / 2 ? 0 : 1,
    rest: rest === '-' ? [] : [...rest].map((c) => KEY[c]),
    away: away === '-' ? [] : [...away].map((c) => KEY[c]),
    calls: Object.fromEntries([...calls].flatMap((c, k) => (CALL[c] ? [[SQUAD[k], CALL[c]]] : []))),
  }
}
const ALL: M[] = SEASON.split('\n').map(unpack)
/** Thursday's match, once it has been played. */
const THU: M = unpack('270107 1900 mfjz 64.36.75 l rnx ----b---', 96),
  AFTER = [...ALL, THU]
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  MONTH = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const date = (iso: string, long = true) => {
  const d = new Date(iso + 'T12:00Z')
  return (long ? DAY[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]
}
const side = (m: M, a: Name) => (m.teams[0].includes(a) ? 0 : m.teams[1].includes(a) ? 1 : -1)
const mateOf = (m: M, a: Name) => m.teams[side(m, a)].find((x) => x !== a)!
type Rec = {
  who: Name
  games: M[]
  p: number
  w: number
  l: number
  rate: number
  pct: number
  form: (0 | 1)[]
  run: number
  best: number
  worst: number
  sf: number
  sa: number
  gf: number
  ga: number
  back: number
  ties: [number, number]
  clean: number
  six: [number, number]
  open: [number, number]
  keep: [number, number]
  chase: [number, number]
  dec: [number, number]
}
/** One person's record, on their own, with somebody, against somebody or without them. */
function rec(gs: M[], a: Name, b?: Name, how: 'with' | 'against' | 'without' = 'with'): Rec {
  const games = gs.filter((m) => {
    const s = side(m, a)
    if (s < 0) return false
    if (!b) return true
    const o = side(m, b)
    return how === 'with' ? o === s : how === 'against' ? o === 1 - s : o !== s
  })
  const r: Rec = {
    who: a,
    games,
    p: games.length,
    w: 0,
    l: 0,
    rate: 0,
    pct: 0,
    form: [],
    run: 0,
    best: 0,
    worst: 0,
    sf: 0,
    sa: 0,
    gf: 0,
    ga: 0,
    back: 0,
    ties: [0, 0],
    clean: 0,
    six: [0, 0],
    open: [0, 0],
    keep: [0, 0],
    chase: [0, 0],
    dec: [0, 0],
  }
  for (const m of games) {
    const s = side(m, a) as 0 | 1,
      won = m.win === s,
      first = m.sets[0][s] > m.sets[0][1 - s]
    r.form.push(won ? 1 : 0)
    won ? r.w++ : r.l++
    r.run = won ? Math.max(1, r.run + 1) : Math.min(-1, r.run - 1)
    if (won && r.run < 1) r.run = 1
    if (!won && r.run > -1) r.run = -1
    r.best = Math.max(r.best, r.run)
    r.worst = Math.max(r.worst, -r.run)
    for (const x of m.sets) {
      r.gf += x[s]
      r.ga += x[1 - s]
      const y = x[s] > x[1 - s]
      y ? r.sf++ : r.sa++
      if (x[0] + x[1] === 13) {
        r.ties[1]++
        if (y) r.ties[0]++
      }
      if (Math.min(...x) === 0) r.six[y ? 0 : 1]++
    }
    r.open[1]++
    if (first) {
      r.open[0]++
      r.keep[1]++
      if (won) r.keep[0]++
    } else {
      r.chase[1]++
      if (won) {
        r.chase[0]++
        r.back++
      }
    }
    if (m.sets.length === 3) {
      r.dec[1]++
      if (won) r.dec[0]++
    } else if (won) r.clean++
  }
  r.rate = r.p ? (100 * r.w) / r.p : 0
  r.pct = Math.round(r.rate)
  return r
}
type Line = { who: Name; w: number; p: number; rate: number; sd: number; gd: number }
/** The table after every match. Nobody has a place until their first match. */
function frames(gs: M[]): Line[][] {
  const now = Object.fromEntries(
    SQUAD.map((w) => [w, { who: w, w: 0, p: 0, rate: 0, sd: 0, gd: 0 }]),
  ) as Record<Name, Line>
  return gs.map((m) => {
    m.teams.forEach((tm, s) =>
      tm.forEach((w) => {
        const q = { ...now[w] }
        q.p++
        if (m.win === s) q.w++
        for (const x of m.sets) {
          q.sd += x[s] > x[1 - s] ? 1 : -1
          q.gd += x[s] - x[1 - s]
        }
        q.rate = (100 * q.w) / q.p
        now[w] = q
      }),
    )
    return SQUAD.map((w) => now[w]).sort(
      (a, b) => +!!b.p - +!!a.p || b.rate - a.rate || b.w - a.w || b.sd - a.sd || b.gd - a.gd,
    )
  })
}
const WHOLE = frames(ALL),
  LATER = frames(AFTER)
const table = (gs: M[]) =>
  frames(gs).at(-1) ?? SQUAD.map((who) => ({ who, w: 0, p: 0, rate: 0, sd: 0, gd: 0 }))
type Period = 'all' | '2027' | '90' | '30' | '2026'
const PERIODS: [Period, string][] = [
  ['all', 'All time'],
  ['2027', 'This year'],
  ['90', 'Last 90 days'],
  ['30', 'Last 30 days'],
  ['2026', '2026'],
]
const within = (p: Period, gs: M[] = ALL) =>
  gs.filter(
    (m) =>
      p === 'all' ||
      (p === '90' ? m.day >= '2026-10-06' : p === '30' ? m.day >= '2026-12-05' : m.day.startsWith(p)),
  )
/* Who's carrying who. The thresholds are the product's: three together, three each apart, a lift of ten or more and ten or more between the two. */
type Carry = {
  a: Name
  b: Name
  pair: Rec
  apart: [Rec, Rec]
  lift: [number, number]
  enough: boolean
  by: Name | null
  lifted: Name | null
  most: number
}
function carry(gs: M[], a: Name, b: Name): Carry {
  const pair = rec(gs, a, b),
    x = rec(gs, a, b, 'without'),
    y = rec(gs, b, a, 'without'),
    lift: [number, number] = [pair.pct - x.pct, pair.pct - y.pct],
    enough = Math.min(pair.p, x.p, y.p) >= 3,
    call = enough && Math.max(...lift) >= 10 && Math.abs(lift[0] - lift[1]) >= 10
  return {
    a,
    b,
    pair,
    apart: [x, y],
    lift,
    enough,
    by: call ? (lift[0] > lift[1] ? b : a) : null,
    lifted: call ? (lift[0] > lift[1] ? a : b) : null,
    most: Math.max(...lift),
  }
}
const couples = SQUAD.flatMap((a, i) => SQUAD.slice(i + 1).map((b) => [a, b] as [Name, Name]))
const gdiff = (r: Rec) => r.gf - r.ga,
  topPairs = (gs: M[]) =>
    couples
      .map(([a, b]) => ({ a, b, r: rec(gs, a, b) }))
      .filter((x) => x.r.p)
      .sort((x, y) => y.r.w - x.r.w || y.r.pct - x.r.pct || gdiff(y.r) - gdiff(x.r))
/** Best partner and toughest rival, from three meetings up where there are any. */
const bestMate = (gs: M[], a: Name) =>
    pick3(
      SQUAD.filter((b) => b !== a).map((b) => ({ b, r: rec(gs, a, b) })),
      1,
    ),
  nemesis = (gs: M[], a: Name) =>
    pick3(
      SQUAD.filter((b) => b !== a).map((b) => ({ b, r: rec(gs, a, b, 'against') })),
      -1,
    )
const pick3 = (xs: { b: Name; r: Rec }[], s: 1 | -1) => {
  const any = xs.filter((x) => x.r.p),
    ok = any.filter((x) => x.r.p >= 3)
  return (ok.length ? ok : any).sort((x, y) => s * (y.r.pct - x.r.pct) || y.r.p - x.r.p)[0]
}
const points = (m: M, w: Name) => {
  const c = m.calls[w]
  if (!c) return null
  const a = m.sets.filter(([x, y]) => x > y).length,
    b = m.sets.length - a
  return (c[0] > c[1] ? 0 : 1) !== m.win ? 0 : c[0] === a && c[1] === b ? 5 : 3
}
const guesses = (gs: M[], bench: boolean) =>
  SQUAD.map((who) => {
    const v = gs
      .filter((m) => !bench || m.rest.includes(who))
      .map((m) => points(m, who))
      .filter((x): x is number => x !== null)
    return {
      who,
      calls: v.length,
      right: v.filter((x) => x > 0).length,
      exact: v.filter((x) => x === 5).length,
      pts: v.reduce((a, b) => a + b, 0),
    }
  }).sort((a, b) => b.pts - a.pts || b.exact - a.exact || a.calls - b.calls)
const nth = (i: number) =>
  i +
  (i % 10 === 1 && i !== 11
    ? 'st'
    : i % 10 === 2 && i !== 12
      ? 'nd'
      : i % 10 === 3 && i !== 13
        ? 'rd'
        : 'th')
const pc = (v: number) => v.toFixed(1),
  plus = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v),
  WORDS = [
    'No',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
  ]

/* ---------- small parts of our own */
const CSS = `
.nx-lanes{position:relative}.app .nx-lane{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:0 12px 0 10px;transition:transform .5s cubic-bezier(.3,1.2,.5,1);text-align:left;border-radius:16px}.app .nx-lane[aria-pressed=true]{background:var(--raise)}
.nx-trail{position:absolute;left:0;top:50%;translate:0 -50%;border-radius:99px;transition:width .4s cubic-bezier(.3,1,.5,1);color:#0c1240;display:flex;align-items:center;justify-content:flex-end}.nx-trail>b{flex:1;min-width:0;padding-left:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800;line-height:1.3}
.nx-early{background-image:repeating-linear-gradient(115deg,rgba(12,18,64,.26) 0 5px,transparent 5px 11px)}
.nx-scrub{position:relative;height:44px}.nx-scrub .bar{position:absolute;left:0;right:0;top:14px;height:16px;border-radius:8px;overflow:hidden;display:flex}.nx-scrub .bar i{height:100%}.nx-scrub .bar i+i{border-left:1.5px solid var(--panel)}.nx-scrub .hd{position:absolute;top:22px;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none}.nx-scrub .hd img{width:100%}.nx-scrub input{position:absolute;inset:0;width:100%;height:44px;opacity:0;cursor:pointer;margin:0}.nx-scrub:focus-within .hd{outline:3px solid var(--chalk);outline-offset:3px;border-radius:50%}
.nx-grid{display:grid;gap:3px}.app .nx-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:9px;min-width:0;text-align:center;font:400 18px/1 Anton}.app .nx-cell small{font:700 12px/1 'DM Sans'}.app .nx-cell[aria-pressed=true]{box-shadow:0 0 0 2.5px var(--panel),0 0 0 5px var(--chalk);z-index:2}
.nx-ball{position:absolute;transition:opacity .2s}@keyframes nxfall{0%{transform:translateY(-320px)}62%{transform:none}76%{transform:translateY(-14px)}100%{transform:none}}.nx-ball.in{animation:nxfall .7s cubic-bezier(.4,0,.8,.8) both;animation-delay:var(--dl)}
.nx-stand{position:absolute;transition:bottom .5s cubic-bezier(.3,1.4,.5,1);display:flex;flex-direction:column;align-items:center}
.app .nx-tile{position:relative;display:flex;flex-direction:column;gap:8px;padding:15px 16px 16px;border-radius:24px;text-align:left;min-width:0;overflow:hidden;transition:transform .35s var(--spring)}.app .nx-tile:not(.panel){background:var(--panel);color:var(--on)}.nx-tile .q{color:var(--on-2)}.app .nx-tile:active{transform:scale(.97)}
.app .nx-pick{flex:none;display:flex;flex-direction:column;align-items:center;gap:7px;min-width:56px;padding:6px 4px 2px;font-size:calc(14px*var(--ts));font-weight:700;text-align:center;border-radius:16px;opacity:.88}.app .nx-pick[aria-pressed=true]{opacity:1}.app .nx-pick>i{height:4px;width:22px;border-radius:2px}.app .nx-pick[aria-pressed=true]>i{background:currentcolor}
.nx-tab{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.nx-tab th{font-size:calc(13px*var(--ts));font-weight:700;color:var(--on-2);text-align:right;padding:4px 0 6px 6px}.nx-tab td{text-align:right;padding:7px 0 7px 6px;font-weight:700;border-top:1px solid var(--line);height:52px}.nx-tab :is(td,th):nth-child(-n+2){text-align:left;padding-left:0}
.nx-split{display:grid;gap:14px;align-items:start}.app[data-s=wide] .nx-split{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr)}
.nx-people{display:flex;flex-direction:column;gap:2px;border-radius:24px;background:var(--panel);color:var(--on);padding:8px}.app .nx-people button{display:flex;align-items:center;gap:12px;padding:7px 12px 7px 9px;min-height:54px;border-radius:17px;text-align:left}.app .nx-people button[aria-pressed=true]{background:var(--lime);color:var(--night);--on-2:#1f2555}
.nx-prog{display:flex;gap:4px}.nx-prog i{flex:1;height:5px;border-radius:3px;background:color-mix(in srgb,currentcolor 28%,transparent);overflow:hidden;position:relative}.nx-prog i.on::after{content:'';position:absolute;inset:0;background:currentcolor;border-radius:3px}.nx-prog i.now::after{content:'';position:absolute;inset:0;background:currentcolor;border-radius:3px;transform-origin:left;animation:nxgo var(--len) linear both}.nx-prog.held i.now::after{animation-play-state:paused}@keyframes nxgo{from{transform:scaleX(0)}}
@keyframes nxgrow{from{transform:scaleY(0)}}@keyframes nxrow{from{transform:scaleX(0)}}@keyframes nxpop{0%{transform:scale(0)}70%{transform:scale(1.14)}100%{transform:none}}@keyframes nxcoin{0%{transform:perspective(900px) rotateY(-900deg) scale(.3)}72%{transform:perspective(900px) rotateY(0) scale(1.14)}86%{transform:scale(.96) rotate(-5deg)}100%{transform:none}}@keyframes nxspin{from{transform:rotate(-360deg)}}@keyframes nxl{from{transform:translateX(-160%)}}@keyframes nxr{from{transform:translateX(160%)}}
.nx-grow{transform-origin:bottom;animation:nxgrow .7s cubic-bezier(.3,1.3,.5,1) both;animation-delay:var(--dl,0s)}.nx-pop{animation:nxpop .5s cubic-bezier(.3,1.2,.5,1) both;animation-delay:var(--dl,0s)}.nx-l{animation:nxl .7s cubic-bezier(.3,1.2,.5,1) both}.nx-r{animation:nxr .7s cubic-bezier(.3,1.2,.5,1) both}
.nx-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:14px 6px}.app .nx-badge{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;font-size:calc(13px*var(--ts));line-height:1.2;font-weight:700;min-width:0;border-radius:16px;padding:4px 0;overflow-wrap:anywhere;hyphens:auto}.app .nx-badge[aria-pressed=true]{background:var(--raise)}
.nx-kbd{position:absolute;inset:0;z-index:4;display:flex}.app .nx-kbd button{flex:1}.app .nx-kbd button:first-child{flex:.5}
.nx-mini{display:inline-flex;gap:3px}.nx-mini i{font:800 12px/1 'DM Sans';width:13px;text-align:center}
`
const Style = () => <style>{CSS}</style>
function useWidth(start = 340) {
  const box = useRef<HTMLDivElement>(null),
    [w, set] = useState(start)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const f = () => set(el.clientWidth || start)
    f()
    const o = new ResizeObserver(f)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [box, w] as const
}
/** Tap a face, not a menu. */
const Faces = ({
  value,
  set,
  all,
  who = SQUAD,
  size = 44,
}: {
  value?: Name | 'all'
  set: (v: any) => void
  all?: boolean
  who?: Name[]
  size?: number
}) => {
  const t = useT()
  return (
    <div className="chips" style={{ gap: 4 }} role="group" aria-label={t('Whose numbers?')}>
      {all && (
        <button
          type="button"
          className="nx-pick"
          aria-pressed={value === 'all'}
          onClick={() => set('all')}
        >
          <span style={{ height: size, display: 'grid', placeItems: 'center' }}>
            <Users size={26} strokeWidth={2.2} />
          </span>
          {t('All')}
          <i />
        </button>
      )}
      {who.map((w) => (
        <button
          type="button"
          className="nx-pick"
          key={w}
          aria-pressed={value === w}
          onClick={() => set(w)}
        >
          <Coin who={w} size={size} />
          {w === ME ? t('You') : n(w)}
          <i />
        </button>
      ))}
    </div>
  )
}
const Mini = ({ of }: { of: (0 | 1)[] }) => (
  <span
    className="nx-mini"
    role="img"
    aria-label={of
      .slice(-5)
      .map((x) => (x ? 'won' : 'lost'))
      .join(', ')}
  >
    {of.slice(-5).map((x, i) => (
      <i key={i} className={x ? 'good' : 'bad'}>
        {x ? 'W' : 'L'}
      </i>
    ))}
  </span>
)
/** A result in a list: who, what, when. The people you asked about come first. */
const Played = ({ m, a, note }: { m: M; a?: Name; note?: ReactNode }) => {
  const t = useT(),
    { go } = useApp(),
    s = a ? Math.max(0, side(m, a)) : 0,
    flip = s === 1
  return (
    <button
      type="button"
      onClick={() => go('match')}
      className="col g8"
      style={{ width: '100%', padding: '12px 0', textAlign: 'left' }}
    >
      <span className="row between">
        <b className="small q">{date(m.day)}</b>
        {note ??
          (a && <Tag tone={m.win === s ? 'lime' : 'orange'}>{m.win === s ? t('Won') : t('Lost')}</Tag>)}
      </span>
      <Sets
        sm
        size={28}
        teams={flip ? [m.teams[1], m.teams[0]] : m.teams}
        sets={flip ? m.sets.map(([x, y]) => [y, x] as [number, number]) : m.sets}
      />
    </button>
  )
}
const Games = ({ list, a, first = 3 }: { list: M[]; a?: Name; first?: number }) => {
  const t = useT(),
    [k, set] = useState(first),
    xs = [...list].reverse()
  return (
    <div className="col" style={{ gap: 0 }}>
      {xs.slice(0, k).map((m, i) => (
        <div key={m.i}>
          {i > 0 && <hr className="hr" />}
          <Played m={m} a={a} />
        </div>
      ))}
      {xs.length > k && (
        <Text onClick={() => set(k + 6)}>{t('Show {0} more', Math.min(6, xs.length - k))}</Text>
      )}
    </div>
  )
}
const Two = ({
  left,
  right,
  l,
  r,
  colour,
  colour2,
}: {
  left: number
  right: number
  l?: ReactNode
  r?: ReactNode
  colour?: string
  colour2?: string
}) => (
  <span className="row g8">
    <span className="num sm" style={{ minWidth: 38 }}>
      {l ?? left}
    </span>
    <span className="grow" style={{ display: 'flex', height: 14, gap: 3 }}>
      <i
        style={{
          flex: left || 0.001,
          background: colour ?? 'var(--lime)',
          borderRadius: '7px 2px 2px 7px',
        }}
      />
      <i
        style={{
          flex: right || 0.001,
          background: colour2 ?? 'var(--loss)',
          borderRadius: '2px 7px 7px 2px',
        }}
      />
    </span>
    <span className="num sm" style={{ minWidth: 38, textAlign: 'right' }}>
      {r ?? right}
    </span>
  </span>
)

/* ---------- the shell for every question: on a phone you come from Stats and go back to it; with room, all six are one press apart */
const ASKS: [string, string, string][] = [
  ['stats', 'Who’s top?', 'top'],
  ['stats/rivals', 'Who owns who?', 'rivals'],
  ['stats/pairs', 'Who’s better together?', 'pairs'],
  ['stats/carry', 'Who’s carrying who?', 'carry'],
  ['stats/records', 'What’s happened?', 'records'],
  ['stats/guess', 'Who’s the best guesser?', 'guess'],
]
const Asks = ({ on }: { on: string }) => {
  const t = useT(),
    { go } = useApp()
  return (
    <div className="chips" style={{ paddingBottom: 2 }} role="navigation" aria-label={t('Questions')}>
      {ASKS.map(([id, q]) => (
        <button
          type="button"
          className="chip"
          key={id}
          aria-pressed={on === id}
          aria-current={on === id ? 'page' : undefined}
          onClick={() => go(id)}
        >
          {t(q)}
        </button>
      ))}
    </div>
  )
}
const When = ({ p, open }: { p: Period; open: () => void }) => {
  const t = useT()
  return (
    <button type="button" className="chip" aria-haspopup="menu" onClick={open}>
      <CalendarDays size={17} strokeWidth={2.3} />
      {t(PERIODS.find(([k]) => k === p)![1])}
      <ChevronDown size={17} strokeWidth={2.6} />
    </button>
  )
}
/** iOS and web: a menu from the button. Android: a bottom sheet, as Material does it. */
function PeriodPick({ p, set, close }: { p: Period; set: (p: Period) => void; close: () => void }) {
  const t = useT(),
    { p: os, s } = useApp()
  if (os === 'android')
    return (
      <Shut on={close}>
        <Sheet title={t('Which matches count?')}>
          <Rows bare>
            {PERIODS.map(([k, l]) => (
              <Row
                key={k}
                title={t(l)}
                note={t('{0} results', within(k).length)}
                end={k === p ? <Check size={22} strokeWidth={3} /> : undefined}
                onClick={() => {
                  set(k)
                  close()
                }}
              />
            ))}
          </Rows>
        </Sheet>
      </Shut>
    )
  return (
    <Shut on={close}>
      <Menu
        style={{
          left: 'calc(var(--pad) + ' + (s === 'wide' && os === 'web' ? 236 : 0) + 'px)',
          top: s === 'phone' ? 262 : 230,
          transformOrigin: 'top left',
        }}
        items={PERIODS.map(([k, l]) => ({
          text: (
            <>
              {t(l)} <span style={{ color: 'var(--on-2)' }}>{within(k).length}</span>
            </>
          ),
          on: k === p,
          onClick: () => {
            set(k)
            close()
          },
        }))}
      />
    </Shut>
  )
}
/** Lets a sheet we opened ourselves close without leaving the page. */
const Shut = ({ on, children }: { on: () => void; children: ReactNode }) => {
  const app = useApp()
  return <AppContext.Provider value={{ ...app, back: on }}>{children}</AppContext.Provider>
}
function Q({
  id,
  on = id,
  title,
  h,
  sub,
  sky = 'lilac',
  p,
  setP,
  tools,
  share = 'stats/share',
  over,
  children,
  back = true,
  head = true,
}: {
  id: string
  on?: string
  title?: string
  h: ReactNode
  sub?: ReactNode
  sky?: Sky
  p?: Period
  setP?: (p: Period) => void
  tools?: ReactNode
  share?: string
  over?: ReactNode
  children: ReactNode
  back?: boolean
  head?: boolean
}) {
  const { s } = useApp(),
    t = useT(),
    [open, set] = useState(false),
    phone = s === 'phone',
    root = id === 'stats'
  return (
    <Page
      sky={sky}
      tab="stats"
      squad={root}
      back={!root && back && phone ? 'stats' : undefined}
      title={title ?? t(ASKS.find(([k]) => k === id)?.[1] ?? 'Stats')}
      actions={
        <>
          <IconBtn icon={Share2} label={t('Share')} to={share} />
          <IconBtn icon={Ellipsis} label={t('More')} to="stats/more" />
        </>
      }
      over={open && p && setP ? <PeriodPick p={p} set={setP} close={() => set(false)} /> : over}
    >
      <Style />
      {!phone && <Asks on={on} />}
      {head && (
        <div className="col g8">
          <h1 className="scene">{h}</h1>
          {sub && (
            <p className="lead" style={{ maxWidth: 620 }}>
              {sub}
            </p>
          )}
        </div>
      )}
      {(p || tools) && (
        <div className="row wrap g8">
          {p && setP && <When p={p} open={() => set(true)} />}
          {tools}
        </div>
      )}
      {children}
    </Page>
  )
}
const Nothing = ({ p, set, who }: { p: Period; set: (p: Period) => void; who?: string }) => {
  const t = useT()
  return (
    <Panel>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <img src={A + 'ball.webp'} alt="" width={44} style={{ marginTop: 2 }} />
        <div className="col g4">
          <b className="h">{p === '2027' ? t('The year is four days old.') : t('Nobody played.')}</b>
          <p className="q">
            {who
              ? t(
                  '{0} has no agreed results in this period. That isn’t a zero, there’s just nothing to count.',
                  who,
                )
              : t('No agreed results in this period. The other 96 are safe.')}
          </p>
        </div>
      </div>
      <Btn onClick={() => set('all')}>{t('Show all time')}</Btn>
    </Panel>
  )
}

/* ---------- MEDALS. Shape is the family, colour is how many of the squad have it, the dots underneath say the same thing without colour. */
const GL: Record<string, LucideIcon> = {
  Activity,
  Armchair,
  ArrowLeftRight,
  Brain,
  ChefHat,
  Copy,
  Croissant,
  Crown,
  Eye,
  Glasses,
  Heart,
  Luggage,
  MailX,
  Moon,
  Mountain,
  Orbit,
  Repeat,
  RotateCcw,
  Route,
  Ship,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  Timer,
  Trophy,
  Undo2,
  Users,
  VenetianMask,
  Volume2,
  Zap,
}
type Fam = 'c' | 'u' | 's' | 'p' | 'm' | 'g' | 'r'
const FAMS: [Fam, string, string][] = [
  [
    'c',
    'Court life',
    'M22 4h56a16 16 0 0 1 16 16v60a16 16 0 0 1-16 16H22A16 16 0 0 1 6 80V20A16 16 0 0 1 22 4z',
  ],
  [
    'u',
    'Under pressure',
    'M50 2l11 11 15-6 5 15 16 3-3 16 8 13-12 11 2 16-16 3-6 15-15-5-13 9-11-12-16 1-2-16-14-8 7-15-7-14 14-8 2-16 16 1z',
  ],
  [
    's',
    'Streaks',
    'M43.5 6.5a10 10 0 0 1 13 0L92 37a10 10 0 0 1 3 10L83.5 88a10 10 0 0 1-9.6 7.5H26.1A10 10 0 0 1 16.5 88L5 47a10 10 0 0 1 3-10z',
  ],
  ['p', 'Predictions', 'M50 3a47 47 0 1 1 0 94a47 47 0 1 1 0-94z'],
  [
    'm',
    'Partners',
    'M34 10a40 40 0 0 1 16 3.4A40 40 0 0 1 66 10a32 40 0 0 1 0 80a40 40 0 0 1-16-3.4A40 40 0 0 1 34 90a32 40 0 0 1 0-80z',
  ],
  [
    'g',
    'Scorelines',
    'M14 10h72a10 10 0 0 1 10 10v20a10 10 0 0 0 0 20v20a10 10 0 0 1-10 10H14A10 10 0 0 1 4 80V60a10 10 0 0 0 0-20V20a10 10 0 0 1 10-10z',
  ],
  ['r', 'Rivalries', 'M50 3 91 15v35c0 25-17 39-41 47C26 89 9 75 9 50V15z'],
]
type B = { id: string; fam: Fam; name: string; rule: string; goal: number; gl: string }
const LIST: B[] = BADGES.split('\n').map((x) => {
    const [id, fam, name, rule, goal, gl] = x.split('|')
    return { id, fam: fam as Fam, name, rule, goal: +goal, gl }
  }),
  byId = (id: string) => LIST.find((b) => b.id === id)!
type Got = { day?: string; now: number; best: number; goal: number }
const got: Record<string, Got[]> = Object.fromEntries(
  SQUAD.map((w) => [
    w,
    EARNED[w].split(' ').map((x, i) =>
      x.includes('/')
        ? { now: +x.split('/')[0], best: +x.split('/')[1], goal: +x.split('/')[2] }
        : {
            day: `20${x.slice(0, 2)}-${x.slice(2, 4)}-${x.slice(4)}`,
            now: LIST[i].goal,
            best: LIST[i].goal,
            goal: LIST[i].goal,
          },
    ),
  ]),
)
/* Last year's Cups: Jay won spring, Maya won summer, Jay and Max shared autumn. */
for (const [w, day] of [
  ['jay', '2026-05-30'],
  ['maya', '2026-08-31'],
  ['max', '2026-11-26'],
])
  got[w][LIST.indexOf(byId('cups-1'))] = { day, now: 1, best: 1, goal: 1 }
const have = (w: Name, b: B) => got[w][LIST.indexOf(b)],
  holders = (b: B) => SQUAD.filter((w) => have(w, b).day),
  count = (w: Name) => got[w].filter((x) => x.day).length
const RARE = [
    { k: 4, colour: COLOUR.pink, name: 'Nobody yet' },
    { k: 3, colour: COLOUR.medalGold, name: 'One or two of you' },
    { k: 2, colour: COLOUR.mint, name: 'A few of you' },
    { k: 1, colour: COLOUR.medalBlue, name: 'Most of you' },
  ],
  rare = (b: B) => {
    const h = holders(b).length
    return RARE[h === 0 ? 0 : h <= 2 ? 1 : h <= 5 ? 2 : 3]
  }
function Med({
  id,
  size = 72,
  off,
  style,
  className,
  pips,
}: {
  id: string
  size?: number
  off?: number
  style?: CSSProperties
  className?: string
  pips?: boolean
}) {
  const b = byId(id),
    path = FAMS.find((f) => f[0] === b.fam)![2],
    r = rare(b),
    I = b.gl[0] === '@' ? GL[b.gl.slice(1)] : null,
    on = off === undefined,
    sq = b.fam === 'g' || b.fam === 'm'
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        position: 'relative',
        flex: 'none',
        width: size,
        height: size,
        display: 'grid',
        placeItems: 'center',
        color: on ? '#0c1240' : 'var(--on-2)',
        ...style,
      }}
    >
      <svg
        viewBox="-3 -3 106 106"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
      >
        {on ? (
          <>
            <path d={path} fill={r.colour} stroke="#0c1240" strokeWidth="5" />
            <path
              d={path}
              fill="none"
              stroke="#0c1240"
              strokeWidth="3"
              transform="translate(11 11) scale(.78)"
            />
            <path d={path} fill="#fff" opacity=".3" transform="translate(12.5 12.5) scale(.75)" />
          </>
        ) : (
          <>
            <path d={path} fill="var(--raise)" />
            <path
              d={path}
              fill="none"
              stroke="var(--edge)"
              strokeWidth="3"
              strokeDasharray="1 7"
              strokeLinecap="round"
            />
            {off! > 0 && (
              <path
                d={path}
                fill="none"
                stroke="var(--lime)"
                strokeWidth="6"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${off! * 100} 100`}
              />
            )}
          </>
        )}
      </svg>
      {I ? (
        <I size={size * (sq ? 0.36 : 0.4)} strokeWidth={2.5} style={{ position: 'relative' }} />
      ) : (
        <b
          style={{
            position: 'relative',
            font: `400 ${size * (b.gl.length > 3 ? 0.25 : b.gl.length > 2 ? 0.3 : 0.4)}px/1 Anton`,
            marginTop: b.fam === 's' ? size * 0.05 : 0,
          }}
        >
          {b.gl}
        </b>
      )}
      {pips && on && (
        <span
          style={{
            position: 'absolute',
            bottom: -size * 0.045,
            display: 'flex',
            gap: 2,
            padding: '2.5px 4px',
            borderRadius: 9,
            background: '#0c1240',
          }}
        >
          {Array.from({ length: r.k }, (_, i) => (
            <i
              key={i}
              style={{
                width: size * 0.055,
                height: size * 0.055,
                minWidth: 4,
                minHeight: 4,
                borderRadius: '50%',
                background: r.colour,
              }}
            />
          ))}
        </span>
      )}
    </span>
  )
}

/* ---------- WHO'S TOP. The leaderboard is the race: a lane each, the coin sits at your win rate, and it can be run back to March. */
const spans = (fs: Line[][]) => {
  const out: { who: Name; from: number; n: number }[] = []
  fs.forEach((f, i) => {
    const w = f[0].who,
      l = out.at(-1)
    l && l.who === w ? l.n++ : out.push({ who: w, from: i, n: 1 })
  })
  return out
}
function placeStory(fs: Line[][], who: Name) {
  const at = fs.map((f) => {
      const k = f.findIndex((x) => x.who === who)
      return f[k].p ? k + 1 : 0
    }),
    now = at.at(-1)!
  let hold = 0
  for (let i = at.length - 1; i >= 0 && at[i] === now; i--) hold++
  return { now, best: Math.min(...at.filter(Boolean)), first: at.filter((x) => x === 1).length, hold }
}
function Lanes({
  line,
  sel,
  pick,
  h: h0 = 50,
  marked = [],
  ghost,
}: {
  line: Line[]
  sel?: Name
  pick?: (w: Name) => void
  h?: number
  marked?: Name[]
  ghost?: boolean
}) {
  const t = useT(),
    { ts, s } = useApp(),
    max = 78,
    h = Math.round(h0 * Math.min(1.3, ts))
  return (
    <div className="nx-lanes" style={{ height: h * line.length + 4 }}>
      {SQUAD.filter((w) => line.some((l) => l.who === w)).map((w) => {
        const k = line.findIndex((l) => l.who === w),
          q = line[k],
          early = q.p < 5,
          c = h - 14,
          wide = Math.max(9, Math.min(100, (100 * q.rate) / max)),
          inside =
            wide >
            40 *
              Math.max(1, ts * 0.9) *
              (s === 'phone' ? Math.max(1, letters(w === ME ? t('You') : n(w)).length / 7) : 1)
        return (
          <button
            type="button"
            key={w}
            className="nx-lane"
            aria-pressed={sel === w}
            aria-label={
              q.p
                ? `${k + 1}. ${n(w)}, ${pc(q.rate)}%, ${q.w} / ${q.p}`
                : `${n(w)}, ${t('no matches yet')}`
            }
            onClick={() => pick?.(w)}
            style={{ height: h, transform: `translateY(${k * h + 2}px)`, zIndex: sel === w ? 3 : 1 }}
          >
            <span
              className="num"
              style={{
                width: 22,
                fontSize: 21,
                textAlign: 'center',
                color: k === 0 && q.p >= 5 ? 'var(--lime)' : 'var(--on-2)',
              }}
            >
              {q.p ? k + 1 : '–'}
            </span>
            <span className="grow" style={{ position: 'relative', height: c }}>
              <span
                className={cx('nx-trail', early && 'nx-early')}
                style={{
                  width: q.p ? `max(${c}px, ${wide}%)` : c,
                  height: c,
                  backgroundColor: ghost ? 'var(--raise)' : PEOPLE[w].colour,
                }}
              >
                {inside && !ghost && <b>{w === ME ? t('You') : n(w)}</b>}
                <Coin who={w} size={c} ring={false} style={{ boxShadow: '0 0 0 2.5px var(--night)' }} />
                {(!inside || ghost) && (
                  <b style={{ position: 'absolute', left: '100%', color: 'var(--on)', paddingLeft: 9 }}>
                    {w === ME ? t('You') : short(n(w))}
                  </b>
                )}
              </span>
            </span>
            <span
              className="col"
              style={{ width: 66 * Math.min(1.4, ts), gap: 1, alignItems: 'flex-end' }}
            >
              {q.p ? (
                <>
                  <span className="num" style={{ fontSize: 21 }}>
                    {pc(q.rate)}
                    <span style={{ fontSize: 14 }}>%</span>
                  </span>
                  <span
                    style={{
                      font: "600 calc(13px*var(--ts))/1.1 'DM Sans'",
                      color: 'var(--on-2)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {marked.includes(w)
                      ? t('in review')
                      : early
                        ? t('{0} played', q.p)
                        : t('{0} of {1}', q.w, q.p)}
                  </span>
                </>
              ) : (
                <span className="tiny q">{t('Yet to play')}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
/** A strip of history with a ball to drag along it. It's a slider, so arrow keys and screen readers work. */
const Track = ({
  segs,
  i,
  n: N,
  set,
  label,
  text,
}: {
  segs: { n: number; c: string }[]
  i: number
  n: number
  set: (i: number) => void
  label: string
  text: string
}) => (
  <div className="nx-scrub grow" style={{ marginInline: 10 }}>
    <span className="bar" style={{ left: -8, right: -8 }}>
      {segs.map((x, k) => (
        <i key={k} style={{ flex: x.n, background: x.c }} />
      ))}
    </span>
    <span className="hd" style={{ left: `${N > 1 ? (100 * i) / (N - 1) : 50}%` }}>
      <img src={A + 'ball.webp'} alt="" />
    </span>
    <input
      type="range"
      min={0}
      max={Math.max(0, N - 1)}
      value={i}
      aria-label={label}
      aria-valuetext={text}
      onChange={(e) => set(+e.target.value)}
      style={{ left: -10, width: 'calc(100% + 20px)' }}
    />
  </div>
)
/** Who was top, all season, in one strip. The ball is the handle. */
function Scrub({ fs, i, set, gs }: { fs: Line[][]; i: number; set: (i: number) => void; gs: M[] }) {
  const t = useT(),
    { still } = useApp(),
    [run, go] = useState(false),
    S = useMemo(() => spans(fs), [fs]),
    N = fs.length,
    at = useRef(i)
  at.current = i
  useEffect(() => {
    if (!run) return
    const id = setInterval(
      () => {
        if (at.current >= N - 1) {
          go(false)
          return
        }
        set(at.current + 1)
      },
      still ? 400 : 110,
    )
    return () => clearInterval(id)
  }, [run, N])
  const led = SQUAD.map((w) => ({ w, k: S.filter((x) => x.who === w).reduce((a, x) => a + x.n, 0) }))
    .filter((x) => x.k)
    .sort((a, b) => b.k - a.k)
  return (
    <div className="col g8" style={{ padding: '10px 14px 14px' }}>
      <div className="row">
        <button
          type="button"
          className="ib"
          aria-label={run ? t('Pause') : t('Play the season')}
          style={{ background: 'var(--lime)', color: 'var(--night)' }}
          onClick={() => {
            if (!run && i >= N - 1) set(4)
            go(!run)
          }}
        >
          {run ? (
            <Pause size={20} fill="currentColor" />
          ) : (
            <Play size={20} fill="currentColor" style={{ marginLeft: 3 }} />
          )}
        </button>
        <Track
          segs={S.map((x) => ({ n: x.n, c: PEOPLE[x.who].colour }))}
          i={i}
          n={N}
          set={(v) => {
            go(false)
            set(v)
          }}
          label={t('Go back through the season')}
          text={`${date(gs[i].day)}, ${t('match {0} of {1}', i + 1, N)}, ${n(fs[i][0].who)}`}
        />
      </div>
      <div className="row between small">
        <b>{date(gs[i].day)}</b>
        <span className="q">{t('Match {0} of {1}', i + 1, N)}</span>
      </div>
      <div className="row wrap" style={{ gap: '6px 16px' }}>
        <span className="small q">{t('Matches spent top')}</span>
        {led.slice(0, 4).map(({ w, k }) => (
          <span className="row small" key={w} style={{ gap: 6 }}>
            <Coin who={w} size={20} ring={false} />
            <b>
              {n(w)} {k}
            </b>
          </span>
        ))}
      </div>
    </div>
  )
}
/** The last ten matches at every point of the season, in that person's own colour. Wins stand up from the line, losses hang below it. */
function Trend({ who, gs, h = 150 }: { who: Name; gs: M[]; h?: number }) {
  const t = useT(),
    [box, W] = useWidth(),
    r = useMemo(() => rec(gs, who), [gs, who]),
    L = r.games.length,
    [i, set] = useState(L - 1),
    k = Math.min(i, L - 1)
  useEffect(() => set(L - 1), [who, L])
  if (!L) return null
  const v = r.form.map((_, j) => {
      const x = r.form.slice(Math.max(0, j - 9), j + 1)
      return (100 * x.filter(Boolean).length) / x.length
    }),
    X = (j: number) => (L === 1 ? W / 2 : 7 + (j / (L - 1)) * (W - 50)),
    Y = (p: number) => 10 + (1 - p / 100) * (h - 52),
    c = PEOPLE[who].colour,
    m = r.games[k],
    base = h - 16
  return (
    <div className="col g8">
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <span className="row g8" style={{ alignItems: 'baseline' }}>
          <span className="num md">{Math.round(v[k])}%</span>
          <b>{k < 9 ? t('first {0}', k + 1) : t('last ten')}</b>
        </span>
        <span className="small q" style={{ textAlign: 'right' }}>
          {date(m.day)}
        </span>
      </div>
      <div ref={box} style={{ position: 'relative' }}>
        <svg width={W} height={h} style={{ display: 'block' }} aria-hidden="true">
          {[0, 50, 100].map((g) => (
            <g key={g}>
              <line
                x1={4}
                x2={W - 40}
                y1={Y(g)}
                y2={Y(g)}
                stroke="var(--line)"
                strokeWidth={g === 50 ? 2 : 1}
              />
              <text x={W - 34} y={Y(g) + 4.5} fontSize={13} fontWeight={600} fill="var(--on-2)">
                {g}%
              </text>
            </g>
          ))}
          <path
            d={v.map((p, j) => `${j ? 'L' : 'M'}${X(j).toFixed(1)} ${Y(p).toFixed(1)}`).join('')}
            fill="none"
            stroke={c}
            strokeWidth={3.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {r.form.map((f, j) => (
            <rect
              key={j}
              x={X(j) - Math.min(3, (W - 60) / L / 2.6)}
              width={Math.min(6, (W - 60) / L / 1.3)}
              y={f ? base - 12 : base + 2}
              height={12}
              rx={1.5}
              fill={f ? '#d8ff3e' : '#ff5b3d'}
              opacity={j === k ? 1 : 0.8}
            />
          ))}
          <line
            x1={X(k)}
            x2={X(k)}
            y1={6}
            y2={h}
            stroke="var(--on)"
            strokeWidth={1.5}
            strokeDasharray="3 4"
          />
          <circle cx={X(k)} cy={Y(v[k])} r={7} fill={c} stroke="var(--panel)" strokeWidth={3} />
        </svg>
        <input
          type="range"
          min={0}
          max={L - 1}
          value={k}
          aria-label={t('{0}’s form, match by match', n(who))}
          aria-valuetext={`${date(m.day)}, ${Math.round(v[k])}%`}
          onChange={(e) => set(+e.target.value)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            margin: 0,
            cursor: 'pointer',
          }}
        />
      </div>
      <span className="small q">
        {r.form[k]
          ? t('Beat {0} & {1} with {2}.', ...m.teams[1 - side(m, who)].map(n), n(mateOf(m, who)))
          : t('Lost to {0} & {1} with {2}.', ...m.teams[1 - side(m, who)].map(n), n(mateOf(m, who)))}
      </span>
    </div>
  )
}
/** The person you picked. Beside the race on a big screen, under it on a phone. */
function Dossier({ who, gs, fs }: { who: Name; gs: M[]; fs: Line[][] }) {
  const t = useT(),
    { go, s } = useApp(),
    me = who === ME,
    r = rec(gs, who),
    p = placeStory(fs, who),
    mate = bestMate(gs, who),
    foe = nemesis(gs, who),
    us = me ? null : rec(gs, ME, who, 'against')
  if (!r.p)
    return (
      <Panel>
        <div className="row">
          <Coin who={who} size={56} />
          <div className="grow">
            <b className="title">{n(who)}</b>
            <p className="q">{t('No agreed results in this period.')}</p>
          </div>
        </div>
      </Panel>
    )
  return (
    <div className="col">
      <Panel>
        <div className="row">
          <Coin who={who} size={64} />
          <div className="grow">
            <b className="title" style={{ display: 'block', fontSize: 34 }}>
              {n(who)}
            </b>
            <span className="q">
              {p.now === 1
                ? t('Top for {0} matches', p.hold)
                : p.hold > 1
                  ? t('{0} for the last {1} matches', nth(p.now), p.hold)
                  : t('{0} now', nth(p.now))}
            </span>
          </div>
          {s === 'wide' && <Form of={r.form} />}
        </div>
        {s !== 'wide' && <Form of={r.form} />}
        {us && us.p > 0 && (
          <div className="col g4">
            <b className="small q">{t('You against {0}', n(who))}</b>
            <Two left={us.w} right={us.l} />
          </div>
        )}
        <div className="grid3">
          <Stat size="sm" label={t('Best place')} value={nth(p.best)} />
          <Stat size="sm" label={t('Matches top')} value={p.first} />
          <Stat size="sm" label={t('Longest run')} value={r.best} />
        </div>
        <hr className="hr" />
        <Trend key={who} who={who} gs={gs} />
      </Panel>
      <div className="grid2">
        {mate && (
          <button
            type="button"
            className="nx-tile"
            onClick={() => go('stats/pair', { a: who, b: mate.b })}
          >
            <b className="small q">{t('Best with')}</b>
            <span className="row g8">
              <Coin who={mate.b} size={38} />
              <b>{n(mate.b)}</b>
            </span>
            <span className="small q">{t('{0} wins from {1}', mate.r.w, mate.r.p)}</span>
          </button>
        )}
        {foe && (
          <button
            type="button"
            className="nx-tile"
            onClick={() => go('stats/rivals', { a: who, b: foe.b })}
          >
            <b className="small q">{t('Hates seeing')}</b>
            <span className="row g8">
              <Coin who={foe.b} size={38} />
              <b>{n(foe.b)}</b>
            </span>
            <span className="small q">{t('{0} wins from {1}', foe.r.w, foe.r.p)}</span>
          </button>
        )}
      </div>
      <Btn soft to="player" params={{ who }}>
        {me ? t('Everything about you') : t('Everything about {0}', n(who))}
      </Btn>
    </div>
  )
}
type Unit = 'matches' | 'sets' | 'games'
function Table({ gs, form, unit: u0 = 'matches' }: { gs: M[]; form: (w: Name) => void; unit?: Unit }) {
  const t = useT(),
    { s, ts } = useApp(),
    big = ts > 1.25 && s === 'phone',
    [unit, set] = useState<Unit>(u0),
    rows = table(gs)
      .filter((l) => l.p)
      .map((l) => {
        const r = rec(gs, l.who),
          v = unit === 'matches' ? [r.w, r.l] : unit === 'sets' ? [r.sf, r.sa] : [r.gf, r.ga]
        return { r, w: v[0], l: v[1], p: v[0] + v[1], pct: (100 * v[0]) / (v[0] + v[1]) }
      }),
    order = unit === 'matches' ? rows : [...rows].sort((a, b) => b.pct - a.pct)
  return (
    <Panel>
      <Seg
        label={t('Count')}
        value={unit}
        set={(v) => set(v as Unit)}
        items={[
          ['matches', t('Matches')],
          ['sets', t('Sets')],
          ['games', t('Games')],
        ]}
      />
      <table className="nx-tab">
        <thead>
          <tr>
            <th aria-label={t('Place')} />
            <th>{t('Player')}</th>
            {!big && <th>{s === 'phone' ? t('P') : t('Played')}</th>}
            <th>{s === 'phone' ? t('W') : t('Won')}</th>
            <th>{s === 'phone' ? t('L') : t('Lost')}</th>
            {!big && <th>+/−</th>}
            <th>%</th>
          </tr>
        </thead>
        <tbody>
          {order.map(({ r, w, l, p, pct }, i) => (
            <tr key={r.who}>
              <td style={{ width: 22, color: 'var(--on-2)' }}>
                <span className="num" style={{ fontSize: 18 }}>
                  {i + 1}
                </span>
              </td>
              <td>
                <button
                  type="button"
                  onClick={() => form(r.who)}
                  aria-label={t('{0}’s last five', n(r.who))}
                  className="row g8"
                  style={{ minHeight: 44 }}
                >
                  <Coin who={r.who} size={30} />
                  <span className="col" style={{ gap: 3, alignItems: 'flex-start' }}>
                    <b
                      className="cut"
                      style={{
                        lineHeight: 1.1,
                        maxWidth: s === 'phone' ? 86 * ts : 200,
                        fontSize: s === 'phone' && letters(n(r.who)).length > 8 ? 13.5 * ts : undefined,
                      }}
                    >
                      {n(r.who)}
                    </b>
                    <Mini of={r.form} />
                  </span>
                </button>
              </td>
              {!big && <td>{p}</td>}
              <td>{w}</td>
              <td>{l}</td>
              {!big && <td className={w >= l ? 'good' : 'bad'}>{plus(w - l)}</td>}
              <td>
                <span className="num" style={{ fontSize: 18 }}>
                  {Math.round(pct)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small q">
        {unit === 'matches'
          ? t('Ranked by win rate, then wins, then set difference, then game difference.')
          : unit === 'sets'
            ? t('A match tie-break counts as a set.')
            : t('Match tie-break points aren’t games, so they’re left out.')}
      </p>
    </Panel>
  )
}
/* the other five questions, already answered */
function Answers({ gs }: { gs: M[] }) {
  const t = useT(),
    { s, go } = useApp(),
    own = SQUAD.flatMap((a) =>
      SQUAD.map((b) => ({ a, b, r: a === b ? null : rec(gs, a, b, 'against') })),
    )
      .filter((x) => x.r && x.r.p >= 5)
      .sort((x, y) => y.r!.pct - x.r!.pct || y.r!.p - x.r!.p)[0],
    pair = couples
      .map(([a, b]) => ({ a, b, r: rec(gs, a, b) }))
      .filter((x) => x.r.p >= 3)
      .sort((x, y) => y.r.pct - x.r.pct)[0],
    lift = couples
      .map(([a, b]) => carry(gs, a, b))
      .filter((c) => c.by)
      .sort((x, y) => y.most - x.most)[0],
    tip = guesses(gs, false)[0],
    run = SQUAD.map((w) => rec(gs, w)).sort((a, b) => b.best - a.best)[0]
  const Tile = ({
    id,
    tone,
    q,
    who,
    fig,
    note,
    unit,
  }: {
    unit?: string
    id: string
    tone?: string
    q: string
    who: Name[]
    fig: ReactNode
    note: ReactNode
  }) => (
    <button type="button" className={cx('nx-tile', tone && 'panel ' + tone)} onClick={() => go(id)}>
      <b className="small" style={{ minHeight: '2.6em' }}>
        {q}
      </b>
      <Coins who={who} size={40} on={tone ? `var(--${tone})` : undefined} />
      <span className="row wrap" style={{ marginTop: 4, gap: '0 7px', alignItems: 'baseline' }}>
        <span className="num md">{fig}</span>
        {unit && <b>{unit}</b>}
      </span>
      <span className="small q">{note}</span>
    </button>
  )
  return (
    <div
      style={{
        display: 'grid',
        gap: 10,
        gridTemplateColumns:
          s === 'phone' ? '1fr 1fr' : s === 'tablet' ? '1fr 1fr 1fr' : 'repeat(5,1fr)',
      }}
    >
      {own && (
        <Tile
          id="stats/rivals"
          tone="violet"
          q={t('Who owns who?')}
          who={[own.a, own.b]}
          fig={`${own.r!.w}–${own.r!.l}`}
          note={t('{0} over {1}', n(own.a), n(own.b))}
        />
      )}
      {pair && (
        <Tile
          id="stats/pairs"
          q={t('Who’s better together?')}
          who={[pair.a, pair.b]}
          fig={pair.r.w}
          unit={t('from {0}', pair.r.p)}
          note={`${n(pair.a)} & ${n(pair.b)}`}
        />
      )}
      {lift && (
        <Tile
          id="stats/carry"
          q={t('Who’s carrying who?')}
          who={[lift.by!, lift.lifted!]}
          fig={plus(lift.most)}
          unit={t('points')}
          note={t('{0} lifts {1}', n(lift.by!), n(lift.lifted!))}
        />
      )}
      {tip && (
        <Tile
          id="stats/guess"
          tone="pink"
          q={t('Who’s the best guesser?')}
          who={[tip.who]}
          fig={tip.pts}
          unit={t('points')}
          note={t('{0}, {1} exact', n(tip.who), tip.exact)}
        />
      )}
      {run && (
        <Tile
          id="stats/records"
          q={t('What’s happened?')}
          who={[run.who]}
          fig={run.best}
          unit={t('in a row')}
          note={t('{0}, the longest yet', n(run.who))}
        />
      )}
      {s !== 'wide' && (
        <button type="button" className="nx-tile" onClick={() => go('stats/months')}>
          <b className="small" style={{ minHeight: '2.6em' }}>
            {t('Whose month was it?')}
          </b>
          <Coins who={['jay', 'finn', 'maya']} size={40} />
          <span className="num md" style={{ marginTop: 4 }}>
            {t('Dec')}
          </span>
          <span className="small q">{t('You, five from five')}</span>
        </button>
      )}
    </div>
  )
}
const Banner = () => {
  const t = useT(),
    { go, s, ts } = useApp()
  return (
    <div className={s === 'phone' ? 'col' : 'grid2'} style={s === 'phone' ? { gap: 10 } : undefined}>
      <button
        type="button"
        className="nx-tile panel orange"
        onClick={() => go('wrapped')}
        style={{ minHeight: 132, paddingRight: ts > 1.3 ? 70 : 150 }}
      >
        <span className="title" style={{ fontSize: 34 }}>
          {t('Your 2026, Wrapped.')}
        </span>
        <b className="small">{t('Your year in facts. One of them’s flattering.')}</b>
        <span style={{ position: 'absolute', right: -12, bottom: -34, width: 150 }}>
          {[
            ['#6a3be8', -13],
            ['#ff9ccb', 1],
            ['#0c1240', 14],
          ].map(([c, r], i) => (
            <i
              key={i}
              style={{
                position: 'absolute',
                right: 26 - i * 4 + i * 16,
                bottom: 10,
                width: 84,
                height: 124,
                borderRadius: 14,
                background: c as string,
                transform: `rotate(${r}deg)`,
                display: 'grid',
                placeItems: 'center',
                font: '400 42px/1 Anton',
                color: '#d8ff3e',
              }}
            >
              {i === 2 ? '55' : ''}
            </i>
          ))}
        </span>
      </button>
      <button type="button" className="nx-tile" onClick={() => go('badges')} style={{ minHeight: 132 }}>
        <span className="row between" style={{ width: '100%' }}>
          <span className="col g4">
            <span className="num md">{t('{0} of 70', count(ME))}</span>
            <b className="small">{t('Your badges')}</b>
            <span className="small q">{t('Beat Liv once more for the next one')}</span>
          </span>
          {ts < 1.3 && (
            <span className="row" style={{ gap: 0 }}>
              <Med id="winsRun-6" size={64} style={{ marginRight: -14 }} />
              <Med id="nemesis-15" size={76} off={14 / 15} />
            </span>
          )}
        </span>
      </button>
    </div>
  )
}

type Hub = {
  is?: 'now' | 'back' | 'after' | 'review' | 'table' | 'empty' | 'few' | 'period' | 'form' | 'early'
  p?: Period
  who?: Name
  unit?: Unit
  over?: ReactNode
}
function Top({ is = 'now', ...q }: Hub) {
  return is === 'empty' || is === 'few' ? <Before few={is === 'few'} /> : <Race is={is} {...q} />
}
function Race({ is = 'now', p: p0 = 'all', who, unit, over: lid }: Hub) {
  const { s, still, go } = useApp(),
    t = useT(),
    [p, setP] = useState<Period>(p0),
    [view, setView] = useState(is === 'table' || is === 'form' ? 'table' : 'race'),
    [count, setCount] = useState(is === 'review'),
    [peek, setPeek] = useState<Name | null>(is === 'form' ? ME : null),
    [menu, setMenu] = useState(is === 'period')
  const base = is === 'after' || count ? AFTER : ALL,
    gs = useMemo(() => within(p, base), [p, base]),
    fs = useMemo(() => (p === 'all' ? (base === AFTER ? LATER : WHOLE) : frames(gs)), [gs, p, base]),
    N = fs.length
  const [i, setI] = useState(
      is === 'back' ? 33 : is === 'early' ? 3 : is === 'after' && !still ? N - 2 : N - 1,
    ),
    k = Math.max(0, Math.min(i, N - 1)),
    [sel, pick] = useState<Name>(who ?? ME),
    was = useRef(N)
  useEffect(() => {
    if (was.current !== N) {
      was.current = N
      setI(N - 1)
    }
  }, [N])
  useEffect(() => {
    if (is === 'after' && !still) {
      const id = setTimeout(() => setI(N - 1), 1100)
      return () => clearTimeout(id)
    }
  }, [])
  const end = k === N - 1,
    l = fs[k],
    top = l?.[0],
    gap = top ? top.rate - l[1].rate : 0,
    me = top?.who === ME,
    thin = top && top.p < 5
  const h = !N
    ? t('Nobody’s top. It’s January.')
    : thin
      ? t('Too early to call.')
      : count
        ? me
          ? t('You’re top. If it stands.')
          : t('{0}’s top, if it stands.', n(top.who))
        : !end
          ? me
            ? t('You were top.')
            : t('{0} was top.', n(top.who))
          : me
            ? t('You’re top. Tell Jay.')
            : gap < 1
              ? t('{0}’s top. Just.', n(top.who))
              : gap < 6
                ? t('{0}’s top.', n(top.who))
                : t('{0}’s miles clear.', n(top.who))
  const sub = !N
    ? t('Nothing’s been played this year yet. First match is Thursday.')
    : thin
      ? t('A place means nothing until you’ve played five. Match {0}, {1}.', k + 1, date(gs[k].day))
      : !end
        ? t(
            'After match {0}, on {1}. {2} {4} points ahead of {3}.',
            k + 1,
            date(gs[k].day),
            me ? t('You were') : t('{0} was', n(top.who)),
            l[1].who === ME ? t('you') : n(l[1].who),
            pc(gap),
          )
        : is === 'after'
          ? t('{0} points clear, after eight wins in a row.', pc(gap))
          : t(
              '{0} points clear of {1}. Win rate decides it.',
              pc(gap),
              l[1].who === ME ? t('you') : n(l[1].who),
            )
  const race = N > 0 && (
    <Panel flush>
      <div style={{ paddingTop: 8 }}>
        <Lanes
          line={l}
          sel={sel}
          pick={(w) => (s === 'phone' ? go('player', { who: w }) : pick(w))}
          h={s === 'phone' ? 50 : 54}
          marked={count && end ? ['maya', 'finn', 'jay', 'zoe'] : []}
        />
      </div>
      <Scrub fs={fs} i={k} set={setI} gs={gs} />
    </Panel>
  )
  const review = (is === 'review' || count) && (
    <Panel>
      <div className="row">
        <div className="grow">
          <b>{t('Count Thursday’s score too')}</b>
          <p className="small q">
            {t(
              'Two of four have agreed it. Official places, badges and prediction points wait until it’s final.',
            )}
          </p>
        </div>
        <Switch
          key={String(count)}
          on={count}
          label={t('Count results still in review')}
          set={setCount}
        />
      </div>
    </Panel>
  )
  const over = menu ? (
    <PeriodPick p={p} set={setP} close={() => setMenu(false)} />
  ) : peek ? (
    <Shut on={() => setPeek(null)}>
      <Last who={peek} gs={gs} />
    </Shut>
  ) : undefined
  return (
    <Q
      id="stats"
      h={h}
      sub={sub}
      p={p}
      setP={setP}
      over={lid ?? over}
      tools={
        N > 0 && (
          <Seg
            fit
            value={view}
            set={setView}
            label={t('Show as')}
            items={[
              ['race', t('Race')],
              ['table', t('Table')],
            ]}
          />
        )
      }
    >
      {!N ? (
        <Nothing p={p} set={setP} />
      ) : (
        <div
          className="nx-split"
          style={s === 'tablet' ? { gridTemplateColumns: 'minmax(0,1.25fr) minmax(0,1fr)' } : undefined}
        >
          <div className="col">
            {review}
            {view === 'race' ? race : <Table gs={gs} form={setPeek} unit={unit} />}
            {view === 'table' && (
              <Btn soft icon={FileSpreadsheet} to="stats/export">
                {t('Take it to a spreadsheet')}
              </Btn>
            )}
          </div>
          {s !== 'phone' && <Dossier who={sel} gs={gs} fs={fs} />}
        </div>
      )}
      {N > 0 && (
        <>
          <Group
            title={t('Settle something else')}
            more={s === 'phone' ? undefined : t('Month by month')}
            to="stats/months"
          >
            <Answers gs={gs} />
          </Group>
          <Banner />
        </>
      )}
    </Q>
  )
}
/** The last five, with the scores behind the letters. */
const Last = ({ who, gs }: { who: Name; gs: M[] }) => {
  const t = useT(),
    r = rec(gs, who)
  return (
    <Sheet
      title={who === ME ? t('Your last five') : t('{0}’s last five', n(who))}
      lead={<Coin who={who} size={36} />}
      foot={
        <Btn to="player" params={{ who }}>
          {who === ME ? t('Everything about you') : t('Everything about {0}', n(who))}
        </Btn>
      }
    >
      <div className="row between">
        <Form of={r.form} />
        <b>{r.run > 0 ? t('{0} wins in a row', r.run) : t('{0} losses in a row', -r.run)}</b>
      </div>
      <Games list={r.games} a={who} first={5} />
    </Sheet>
  )
}
/** Before the first result: everybody's on the start line. */
function Before({ few }: { few?: boolean }) {
  const t = useT(),
    { s } = useApp(),
    who: Name[] = few ? ['maya', 'finn'] : SQUAD,
    zero = who.map((w) => ({ who: w, w: 0, p: 0, rate: 0, sd: 0, gd: 0 }))
  return (
    <Q
      id="stats"
      h={few ? t('Two’s a warm-up.') : t('All square. For now.')}
      sub={
        few
          ? t('A match needs four of you. Get two more in and the numbers start.')
          : t('Nobody’s played, so nobody’s losing. The first result starts the race.')
      }
    >
      <div className="nx-split" style={s === 'tablet' ? { gridTemplateColumns: '1fr 1fr' } : undefined}>
        <Panel flush>
          <div style={{ padding: '8px 0', position: 'relative' }}>
            <Lanes line={zero} h={s === 'phone' ? 46 : 54} ghost />
            {few &&
              [0, 1].map((i) => (
                <div key={i} className="row" style={{ height: 50, padding: '0 14px 0 40px' }}>
                  <Coin ghost size={36} style={{ color: 'var(--on-2)' }} />
                  <span className="q">{t('Somebody new')}</span>
                </div>
              ))}
          </div>
        </Panel>
        <div className="col">
          <Btn size="lg" to={few ? 'invite' : 'match'} icon={few ? UserPlus : CalendarDays}>
            {few ? t('Get two more in') : t('See Thursday’s match')}
          </Btn>
          {!few && (
            <Btn soft icon={Plus} to="matches/results">
              {t('Add an old result')}
            </Btn>
          )}
          <Group title={t('What you’ll be arguing about')}>
            <Rows>
              {(
                [
                  ['Who’s top', 'After one result', Trophy],
                  ['Who owns who', 'After two people meet twice', ArrowLeftRight],
                  ['Who’s carrying who', 'After three together and three apart', Users],
                  ['Badges and Wrapped', 'From the first match', Sparkles],
                ] as [string, string, LucideIcon][]
              ).map(([a, b, I]) => (
                <Row key={a} icon={I} title={t(a)} note={t(b)} />
              ))}
            </Rows>
          </Group>
        </div>
      </div>
    </Q>
  )
}

/* ---------- WHO OWNS WHO. One ball for every match, piled up on the winner's side of the net. */
const You = (w: Name, t: (s: string, ...v: any[]) => string) => (w === ME ? t('You') : n(w))
function rivalry(a: Name, b: Name, r: Rec, t: (s: string, ...v: any[]) => string) {
  if (!r.p) return t('{0} and {1}. Never met.', You(a, t), n(b))
  if (r.w === r.l) return t('{0} and {1}. Dead level.', You(a, t), b === ME ? t('you') : n(b))
  const [x, y, k] = r.w > r.l ? [a, b, r.pct] : [b, a, 100 - r.pct],
    up = Math.abs(r.w - r.l),
    own = k >= 70 && r.p >= 5
  return x === ME
    ? own
      ? t('You own {0}.', n(y))
      : up === 1
        ? t('One up on {0}.', n(y))
        : t('You’re ahead of {0}.', n(y))
    : y === ME
      ? own
        ? t('{0} owns you. Sorry.', n(x))
        : up === 1
          ? t('{0}’s one up on you.', n(x))
          : t('{0}’s ahead of you.', n(x))
      : own
        ? t('{0} owns {1}.', n(x), n(y))
        : t('{0}’s ahead of {1}.', n(x), n(y))
}
const heap = (k: number) => {
  const base = Math.ceil((Math.sqrt(8 * k + 1) - 1) / 2),
    out: [number, number][] = []
  for (let row = 0, left = k; left > 0; row++) {
    const m = Math.min(base - row, left)
    for (let i = 0; i < m; i++) out.push([i - (m - 1) / 2, row])
    left -= m
  }
  return out
}
function Piles({
  sides,
  won,
  max,
  h = 1,
  quiet,
}: {
  quiet?: boolean
  sides: [Name[], Name[]]
  won: (0 | 1)[]
  max?: number
  h?: number
}) {
  const [box, W] = useWidth(361),
    { t } = useApp(),
    tr = useT(),
    N = [won.filter((x) => x === 0).length, won.filter((x) => x === 1).length],
    full = max ?? Math.max(...N, 1),
    rows = Math.ceil((Math.sqrt(8 * full + 1) - 1) / 2),
    B = Math.min(W * 0.064, (W * 0.41) / rows),
    coin = Math.round(Math.min(74, W * 0.155)) * h,
    floor = W * (t === 'night' ? 0.118 : 0.112),
    tall = rows * B * 0.84 + B * 0.16,
    order: number[] = []
  const seen = [0, 0]
  won.forEach((s) => order.push(seen[s]++))
  return (
    <div
      ref={box}
      style={{
        position: 'relative',
        height: Math.max(floor + tall + coin + 40, W * (t === 'night' ? 0.53 : 0.4)),
      }}
      role="img"
      aria-label={`${sides[0].map(n).join(' & ')} ${N[0]}, ${sides[1].map(n).join(' & ')} ${N[1]}`}
    >
      <Court view="low" turf="blue" style={{ position: 'absolute', left: 0, bottom: 0 }} />
      {[0, 1].map((s) => {
        const X = W * (s ? 0.727 : 0.263),
          hp = heap(N[s]),
          top = N[s] ? (hp.at(-1)![1] + 1) * B * 0.84 + B * 0.16 : 0
        return (
          <div key={s}>
            <i
              style={{
                position: 'absolute',
                left: X - (B * (hp.filter((q) => !q[1]).length + 1)) / 2,
                bottom: floor - B * 0.24,
                width: B * (hp.filter((q) => !q[1]).length + 1),
                height: B * 0.5,
                borderRadius: '50%',
                background: 'rgba(4,6,28,.4)',
              }}
            />
            {hp.map(([x, y], i) => (
              <img
                key={i}
                className="nx-ball in"
                src={A + 'ball.webp'}
                alt=""
                style={
                  {
                    width: B,
                    left: X + x * B - B / 2,
                    bottom: floor + y * B * 0.84,
                    '--dl': `${won.findIndex((q, j) => q === s && order[j] === i) * 0.06}s`,
                  } as any
                }
              />
            ))}
            <span
              className="nx-stand"
              style={{ left: X, translate: '-50% 0', bottom: floor + top + 3, gap: 7 }}
            >
              <span
                style={{
                  padding: '3px 10px 4px',
                  borderRadius: 9,
                  background: '#0c1240',
                  color: '#f5f6ff',
                  font: "700 14px/1.25 'DM Sans'",
                  whiteSpace: 'pre',
                  textAlign: 'center',
                }}
              >
                {sides[s]
                  .map((q) => (q === ME && sides[s].length === 1 ? tr('You') : n(q)))
                  .join(letters(sides[s].map(n).join('')).length > 13 ? ' &\n' : ' & ')}
              </span>
              {sides[s].length > 1 ? (
                <Coins who={sides[s]} size={coin * 0.82} on="#0c1240" />
              ) : (
                <Coin who={sides[s][0]} size={coin} />
              )}
            </span>
            {!quiet && (
              <span
                className="num"
                style={{
                  position: 'absolute',
                  [s ? 'right' : 'left']: 2,
                  top: 0,
                  fontSize: Math.min(110, W * 0.21),
                  color: 'var(--tone)',
                }}
              >
                {N[s]}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
function Grid({
  gs,
  how,
  sel,
  pick,
  size = 'm',
}: {
  gs: M[]
  how: 'with' | 'against'
  sel?: [Name, Name] | null
  pick: (a: Name, b: Name) => void
  size?: 'm' | 'l'
}) {
  const t = useT(),
    { s } = useApp(),
    L = size === 'l' && s !== 'phone',
    H = L ? 58 : 46,
    lean = !L && SQUAD.some((w) => letters(n(w)).length > 4)
  const move = (e: any, a: number, b: number) => {
    const d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as any)[
      e.key
    ]
    if (!d) return
    e.preventDefault()
    let [x, y] = [a + d[0], b + d[1]]
    if (x === y) ((x += d[0]), (y += d[1]))
    ;(
      e.currentTarget.closest('.nx-grid')?.querySelector(`[data-at="${x}-${y}"]`) as HTMLElement
    )?.focus()
  }
  return (
    <div className="col" style={{ gap: 10 }}>
      <div
        className="nx-grid"
        role="grid"
        aria-label={
          how === 'with' ? t('Win rate together') : t('Win rate of the row against the column')
        }
        style={{ gridTemplateColumns: `${L ? 58 : 34}px repeat(8,minmax(0,1fr))` }}
      >
        <span className="tiny q" style={{ alignSelf: 'end', paddingBottom: 6 }} />
        {SQUAD.map((w) => (
          <span
            key={w}
            className="col g4"
            style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 5, minWidth: 0 }}
          >
            {lean ? (
              <>
                <span style={{ height: 42, width: '100%', position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '34%',
                      bottom: 0,
                      font: "700 12px/1.2 'DM Sans'",
                      whiteSpace: 'nowrap',
                      transform: 'rotate(-58deg)',
                      transformOrigin: '0 100%',
                    }}
                  >
                    {short(n(w))}
                  </span>
                </span>
                <Coin who={w} size={27} />
              </>
            ) : (
              <>
                <Coin who={w} size={L ? 36 : 27} />
                <span
                  className="cut"
                  style={{ font: `700 ${L ? 14 : 12}px/1.2 'DM Sans'`, maxWidth: '100%' }}
                >
                  {n(w)}
                </span>
              </>
            )}
          </span>
        ))}
        {SQUAD.map((a, x) => [
          <span key={a} style={{ display: 'grid', placeItems: 'center' }}>
            <Coin who={a} size={L ? 36 : 27} />
          </span>,
          ...SQUAD.map((b, y) => {
            if (a === b)
              return (
                <span key={a + b} style={{ borderRadius: 9, background: 'var(--well)', height: H }} />
              )
            const r = rec(gs, a, b, how),
              on =
                !!sel &&
                ((sel[0] === a && sel[1] === b) || (how === 'with' && sel[0] === b && sel[1] === a))
            return (
              <button
                type="button"
                key={a + b}
                data-at={`${x}-${y}`}
                className="nx-cell"
                aria-pressed={on}
                aria-label={
                  r.p
                    ? how === 'with'
                      ? t('{0} with {1}: {2}% from {3}', n(a), n(b), r.pct, r.p)
                      : t('{0} against {1}: {2}% from {3}', n(a), n(b), r.pct, r.p)
                    : t('{0} and {1}: never', n(a), n(b))
                }
                onKeyDown={(e) => move(e, x, y)}
                onClick={() => pick(a, b)}
                style={{
                  height: H,
                  fontSize: L ? 23 : 18,
                  ...(r.p
                    ? heat([r.w, r.p])
                    : {
                        background: 'none',
                        color: 'var(--on-2)',
                        boxShadow: 'inset 0 0 0 1.5px var(--line)',
                      }),
                }}
              >
                {r.p ? (
                  <>
                    {r.pct}
                    <small>{r.p}</small>
                  </>
                ) : (
                  <small>–</small>
                )}
              </button>
            )
          }),
        ])}
      </div>
      <div className="row wrap small" style={{ gap: '4px 14px' }}>
        <span className="q">
          {how === 'with'
            ? t('Win %, and matches together')
            : t('Read across: the row’s win % against the column, and meetings')}
        </span>
        <span className="row" style={{ gap: 3 }} aria-hidden="true">
          {[
            [1, 9],
            [4, 11],
            [1, 2],
            [6, 10],
            [9, 10],
          ].map((q, i) => (
            <i
              key={i}
              style={{ width: 22, height: 12, borderRadius: 4, ...heat(q as [number, number]) }}
            />
          ))}
        </span>
        <span className="q">{t('losing to winning')}</span>
      </div>
    </div>
  )
}
/** Everyone, seen from one side of the net. Left of the middle you're losing, right of it you're winning. */
function Against({ a, gs, sel, pick }: { a: Name; gs: M[]; sel?: Name; pick: (b: Name) => void }) {
  const t = useT(),
    xs = SQUAD.filter((b) => b !== a)
      .map((b) => ({ b, r: rec(gs, a, b, 'against') }))
      .sort((x, y) => (y.r.p ? y.r.w - y.r.l : -99) - (x.r.p ? x.r.w - x.r.l : -99)),
    most = Math.max(4, ...xs.map((x) => Math.abs(x.r.w - x.r.l)))
  const say = (r: Rec) => {
    const d = r.w - r.l
    return !r.p
      ? t('Never met')
      : !d
        ? t('Level')
        : r.p < 5
          ? t('Early days')
          : d > 0
            ? r.pct >= 70
              ? t('Yours')
              : t('{0} up', d)
            : r.pct <= 30
              ? t('Not yours')
              : t('{0} down', -d)
  }
  return (
    <Rows>
      {xs.map(({ b, r }) => {
        const d = r.w - r.l
        return (
          <button
            type="button"
            className="r"
            key={b}
            aria-pressed={sel === b}
            onClick={() => pick(b)}
            style={sel === b ? { background: 'var(--raise)' } : undefined}
          >
            <Coin who={b} size={36} />
            <span className="t" style={{ flex: '0 0 106px' }}>
              <b className="cut">{You(b, t)}</b>
              <small style={{ whiteSpace: 'nowrap' }}>{say(r)}</small>
            </span>
            <span className="grow" aria-hidden="true" style={{ position: 'relative', height: 16 }}>
              <i
                style={{
                  position: 'absolute',
                  left: 'calc(50% - 1px)',
                  top: -8,
                  bottom: -8,
                  width: 2,
                  background: 'var(--edge)',
                }}
              />
              {d !== 0 && (
                <i
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    width: `${(46 * Math.abs(d)) / most}%`,
                    [d > 0 ? 'left' : 'right']: 'calc(50% + 1px)',
                    background: d > 0 ? 'var(--lime)' : 'var(--loss)',
                    borderRadius: d > 0 ? '0 8px 8px 0' : '8px 0 0 8px',
                  }}
                />
              )}
            </span>
            <span className="num sm" style={{ width: 58, textAlign: 'right' }}>
              {r.p ? `${r.w}–${r.l}` : '–'}
            </span>
          </button>
        )
      })}
    </Rows>
  )
}
/** The two of you, one meeting at a time. */
function Duel({ a, b, gs, at }: { a: Name; b: Name; gs: M[]; at?: number }) {
  const t = useT(),
    { still } = useApp(),
    r = rec(gs, a, b, 'against'),
    L = r.p,
    [i, set] = useState(at ?? L - 1),
    k = Math.min(i, L - 1),
    [run, go] = useState(false),
    ref = useRef(k)
  ref.current = k
  useEffect(() => {
    set(at ?? L - 1)
    go(false)
  }, [a, b, L])
  useEffect(() => {
    if (!run) return
    const id = setInterval(
      () => (ref.current >= L - 1 ? go(false) : set(ref.current + 1)),
      still ? 900 : 480,
    )
    return () => clearInterval(id)
  }, [run, L])
  if (!L)
    return (
      <div className="col">
        <Piles sides={[[a], [b]]} won={[]} />
        <Panel>
          <b className="h">{t('Nothing to argue about')}</b>
          <p className="q">
            {t(
              '{0} and {1} haven’t been on opposite sides in this period. Give it a Thursday.',
              You(a, t),
              b === ME ? t('you') : n(b),
            )}
          </p>
        </Panel>
      </div>
    )
  const won = r.form.map((x) => (x ? 0 : 1) as 0 | 1),
    m = r.games[k]
  return (
    <div className="col">
      <Piles key={a + b} sides={[[a], [b]]} won={won.slice(0, k + 1)} max={Math.max(r.w, r.l)} />
      <Panel>
        <div className="row">
          <button
            type="button"
            className="ib"
            aria-label={run ? t('Pause') : t('Play every meeting')}
            style={{ background: 'var(--lime)', color: 'var(--night)' }}
            onClick={() => {
              if (!run && k >= L - 1) set(0)
              go(!run)
            }}
          >
            {run ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" style={{ marginLeft: 3 }} />
            )}
          </button>
          <Track
            segs={won.map((w) => ({ n: 1, c: PEOPLE[w ? b : a].colour }))}
            i={k}
            n={L}
            set={(v) => {
              go(false)
              set(v)
            }}
            label={t('Go through the meetings')}
            text={`${t('meeting {0} of {1}', k + 1, L)}, ${date(m.day)}, ${n(won[k] ? b : a)}`}
          />
        </div>
        <div className="row between small">
          <b>{t('Meeting {0} of {1}', k + 1, L)}</b>
          <span className="q">{date(m.day)}</span>
        </div>
        <Played
          m={m}
          a={a}
          note={
            <Tag
              tone={
                won[k]
                  ? b === ME
                    ? 'lime'
                    : a === ME
                      ? 'orange'
                      : 'lilac'
                  : a === ME
                    ? 'lime'
                    : b === ME
                      ? 'orange'
                      : 'lilac'
              }
            >
              {t('{0} won', You(won[k] ? b : a, t))}
            </Tag>
          }
        />
      </Panel>
    </div>
  )
}
function Rivals({
  a: a0 = ME,
  b: b0,
  view: v0 = 'two',
  p: p0 = 'all',
  at,
}: {
  a?: Name
  b?: Name
  view?: 'two' | 'grid'
  p?: Period
  at?: number
}) {
  const { s } = useApp(),
    t = useT(),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    [a, A1] = useState<Name>(a0),
    [b, B1] = useState<Name>(b0 ?? (a0 === 'finn' ? 'jay' : 'finn')),
    [view, setV] = useState(v0),
    r = rec(gs, a, b, 'against'),
    phone = s === 'phone',
    setA = (w: Name) => {
      A1(w)
      if (w === b) B1(nemesis(gs, w)?.b ?? SQUAD.find((x) => x !== w)!)
    }
  const last = r.games.at(-1),
    sub = r.p ? t('{0} meetings. {1} took the last one.', r.p, You(r.form.at(-1) ? a : b, t)) : undefined
  const grid = (
    <Panel style={phone ? { padding: '14px 10px' } : undefined}>
      <Grid
        gs={gs}
        how="against"
        size="l"
        sel={[a, b]}
        pick={(x, y) => {
          A1(x)
          B1(y)
          if (phone) setV('two')
        }}
      />
    </Panel>
  )
  const list = (
    <Group
      title={a === ME ? t('You against everybody') : t('{0} against everybody', n(a))}
      more={t('Whole pairs')}
      to="stats/teams"
    >
      <Faces value={a} set={setA} size={40} />
      <Against
        a={a}
        gs={gs}
        sel={phone ? undefined : b}
        pick={(x) => {
          B1(x)
          if (phone) document.querySelector('.scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
    </Group>
  )
  return (
    <Q
      id="stats/rivals"
      sky="pink"
      h={rivalry(a, b, r, t)}
      sub={sub}
      p={p}
      setP={setP}
      share="stats/share#rivals"
      tools={
        phone && (
          <Seg
            fit
            value={view}
            set={(v) => setV(v as any)}
            label={t('Show')}
            items={[
              ['two', t('One on one')],
              ['grid', t('Everybody')],
            ]}
          />
        )
      }
    >
      {!gs.length ? (
        <Nothing p={p} set={setP} />
      ) : phone ? (
        view === 'grid' ? (
          <>
            {grid}
            {list}
          </>
        ) : (
          <>
            <Duel a={a} b={b} gs={gs} at={at} />
            {list}
          </>
        )
      ) : s === 'wide' ? (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1.1fr) minmax(0,1fr)' }}>
          <div className="col">{list}</div>
          <div className="col">
            <Duel a={a} b={b} gs={gs} at={at} />
            {grid}
          </div>
        </div>
      ) : (
        <>
          <Duel a={a} b={b} gs={gs} at={at} />
          {list}
          {grid}
        </>
      )}
    </Q>
  )
}

/* ---------- WHO'S BETTER TOGETHER */
const pairLine = (a: Name, b: Name, r: Rec, t: any) => {
  const who = [a === ME ? t('You') : n(a), n(b)]
  return !r.p
    ? t('{0} and {1}. Never tried it.', ...who)
    : r.p < 3
      ? t('{0} and {1}. Too soon.', ...who)
      : r.pct >= 75
        ? t('{0} and {1}. Unfair.', ...who)
        : r.pct >= 55
          ? t('{0} and {1}. It works.', ...who)
          : r.pct >= 45
            ? t('{0} and {1}. A coin toss.', ...who)
            : t('{0} and {1}. Stay friends.', ...who)
}
/** Apart to together, on one scale. The ring is without each other, the coin is with. */
function Lift({ c }: { c: Carry }) {
  const t = useT(),
    P = c.pair.pct
  return (
    <div className="col" style={{ gap: 18 }}>
      <div style={{ position: 'relative', height: 22 }}>
        <b
          className="small"
          style={{
            position: 'absolute',
            left: `clamp(36px, ${P * 0.86}%, calc(86% - 40px))`,
            translate: '-50% 0',
            whiteSpace: 'nowrap',
          }}
        >
          {t('Together {0}%', P)}
        </b>
      </div>
      {[0, 1].map((i) => {
        const w = i ? c.b : c.a,
          a = c.apart[i],
          d = c.lift[i],
          lo = Math.min(a.pct, P),
          hi = Math.max(a.pct, P)
        return (
          <div className="row g8" key={w}>
            <div className="grow" style={{ position: 'relative', height: 44 }} aria-hidden="true">
              <i
                style={{
                  position: 'absolute',
                  left: 0,
                  right: '14%',
                  top: 21,
                  height: 2,
                  background: 'var(--line)',
                }}
              />
              <i
                style={{
                  position: 'absolute',
                  left: `${lo * 0.86}%`,
                  width: `${(hi - lo) * 0.86}%`,
                  top: 17,
                  height: 10,
                  borderRadius: 5,
                  background: d >= 0 ? 'var(--lime)' : 'var(--loss)',
                }}
              />
              <i
                style={{
                  position: 'absolute',
                  left: `${P * 0.86}%`,
                  top: i ? -22 : -14,
                  bottom: i ? 0 : -18,
                  width: 2,
                  marginLeft: -1,
                  background: 'var(--edge)',
                }}
              />
              <i
                style={{
                  position: 'absolute',
                  left: `${a.pct * 0.86}%`,
                  top: 12,
                  width: 20,
                  height: 20,
                  marginLeft: -10,
                  borderRadius: '50%',
                  background: 'var(--panel)',
                  boxShadow: `inset 0 0 0 4px ${PEOPLE[w].colour}`,
                }}
              />
              <span style={{ position: 'absolute', left: `${P * 0.86}%`, top: 4, marginLeft: -18 }}>
                <Coin who={w} size={36} />
              </span>
            </div>
            <span className="col" style={{ width: 96, gap: 0, alignItems: 'flex-end' }}>
              <b className={cx('num sm', d > 0 ? 'good' : d < 0 ? 'bad' : undefined)}>{plus(d)}</b>
              <span className="small q" style={{ whiteSpace: 'nowrap' }}>
                {t('{0} {1}% apart', w === ME ? t('You') : n(w), a.pct)}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}
const verdict = (c: Carry, t: any) =>
  !c.enough
    ? t('Not enough to go on')
    : c.by
      ? c.by === ME
        ? t('You’re carrying {0}', n(c.lifted!))
        : c.lifted === ME
          ? t('{0}’s carrying you', n(c.by))
          : t('{0}’s carrying {1}', n(c.by), n(c.lifted!))
      : t('Too close to call')
const pairKey = (xs: readonly Name[]) =>
  [...xs].sort((a, b) => SQUAD.indexOf(a) - SQUAD.indexOf(b)).join('-')
function Report({
  a,
  b,
  gs,
  how: h0 = 'with',
  foe: f0,
}: {
  a: Name
  b: Name
  gs: M[]
  how?: 'with' | 'against'
  foe?: string
}) {
  const { s } = useApp(),
    t = useT(),
    r = rec(gs, a, b),
    c = carry(gs, a, b),
    [foe, setFoe] = useState<string | null>(f0 ?? null),
    [which, setW] = useState<'all' | 'with' | 'against'>('all')
  useEffect(() => {
    setFoe(f0 ?? null)
    setW('all')
  }, [a, b])
  const teams = new Map<string, { who: Name[]; w: number; l: number }>()
  r.games.forEach((m) => {
    const o = m.teams[1 - side(m, a)],
      k = pairKey(o),
      q = teams.get(k) ?? { who: k.split('-') as Name[], w: 0, l: 0 }
    m.win === side(m, a) ? q.w++ : q.l++
    teams.set(k, q)
  })
  const opp = [...teams.entries()].sort((x, y) => y[1].w + y[1].l - x[1].w - x[1].l),
    f = foe ? teams.get(foe) : null,
    W = f ? f.w : r.w,
    L = f ? f.l : r.l,
    both = gs.filter(
      (m) =>
        side(m, a) >= 0 &&
        side(m, b) >= 0 &&
        (which === 'all' || (which === 'with') === (side(m, a) === side(m, b))) &&
        (!foe || (side(m, a) === side(m, b) && pairKey(m.teams[1 - side(m, a)]) === foe)),
    )
  return (
    <div className="col">
      <Court
        view="side"
        turf="blue"
        people={seats([a, b, f?.who[0] ?? null, f?.who[1] ?? null], 'side', {}, true)}
        coin={2}
        paint={r.p ? { near: W, far: L } : undefined}
        motion="hop"
        style={{ maxWidth: 640, alignSelf: 'center' }}
      />
      {r.p > 0 && opp.length > 1 && (
        <div className="chips" role="group" aria-label={t('Against which pair?')}>
          <Chip on={!foe} onClick={() => setFoe(null)}>
            {t('Against anyone')}
          </Chip>
          {opp.map(([k, q]) => (
            <Chip key={k} on={foe === k} onClick={() => setFoe(k)}>
              {q.who.map(n).join(' & ')} {q.w}–{q.l}
            </Chip>
          ))}
        </div>
      )}
      {r.p > 0 ? (
        <>
          <Panel>
            <div className="row between">
              <b className="h">{verdict(c, t)}</b>
              {r.p < 5 && <Tag>{t('Early days')}</Tag>}
            </div>
            {c.enough ? (
              <Lift c={c} />
            ) : (
              <p className="q">
                {a === ME || b === ME
                  ? t(
                      'It takes three matches together and three each with somebody else. You’ve had {0} together.',
                      r.p,
                    )
                  : t(
                      'It takes three matches together and three each with somebody else. They’ve had {0} together.',
                      r.p,
                    )}
              </p>
            )}
          </Panel>
          <Panel>
            <div className="row between">
              <b>{t('Last five together')}</b>
              <Form of={r.form} />
            </div>
            <div className="grid3">
              <Stat size="sm" label={t('Sets')} value={`${r.sf}–${r.sa}`} />
              <Stat size="sm" label={t('Games')} value={`${r.gf}–${r.ga}`} />
              <Stat
                size="sm"
                label={t('Best run')}
                value={r.best}
                unit={r.best === 1 ? t('win') : t('wins')}
              />
            </div>
          </Panel>
        </>
      ) : (
        <Panel>
          <b className="h">{t('Fresh pairing')}</b>
          <p className="q">{t('They’ve never been drawn on the same side. One day.')}</p>
        </Panel>
      )}
      <Group
        title={
          a === ME || b === ME
            ? t('Every time you’ve shared a court')
            : t('Every time they’ve shared a court')
        }
      >
        <Seg
          value={which}
          set={(v) => {
            setW(v as any)
            setFoe(null)
          }}
          items={[
            ['all', t('All')],
            ['with', t('Same side')],
            ['against', t('Opposite')],
          ]}
        />
        <Panel>
          <Games key={which + foe} list={both} a={a} first={s === 'phone' ? 2 : 3} />
          {!both.length && <p className="q">{t('None. It’ll happen.')}</p>}
        </Panel>
      </Group>
    </div>
  )
}
function Duo({
  a = ME,
  b = 'finn',
  foe,
  p: p0 = 'all',
}: {
  a?: Name
  b?: Name
  foe?: string
  p?: Period
}) {
  const t = useT(),
    { s } = useApp(),
    [x, A1] = useState<Name>(a),
    [y, B1] = useState<Name>(b),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    r = rec(gs, x, y),
    other = rec(gs, x, y, 'against')
  const pick = (
    <Panel>
      <b className="small q">{t('Same person, different partner')}</b>
      <Faces value={y} set={B1} who={SQUAD.filter((w) => w !== x)} size={40} />
    </Panel>
  )
  return (
    <Q
      id="stats/pair"
      on="stats/pairs"
      title={t('The two of you')}
      sky="green"
      p={p}
      setP={setP}
      h={pairLine(x, y, r, t)}
      sub={r.p ? t('{0} wins from {1} on the same side.', r.w, r.p) : undefined}
      share="stats/share#pair"
      tools={
        <Btn soft size="sm" icon={ArrowLeftRight} to="stats/rivals" params={{ a: x, b: y }}>
          {other.p ? t('Against each other {0}', `${other.w}–${other.l}`) : t('Against each other')}
        </Btn>
      }
    >
      {s === 'phone' ? (
        <>
          {<Report a={x} b={y} gs={gs} foe={foe} />}
          {pick}
        </>
      ) : (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1.35fr) minmax(0,1fr)' }}>
          <Report a={x} b={y} gs={gs} foe={foe} />
          <div className="col">
            {pick}
            <Top5
              gs={gs}
              on={(q, w) => {
                A1(q)
                B1(w)
              }}
              sel={[x, y]}
              first={12}
            />
          </div>
        </div>
      )}
    </Q>
  )
}
const Top5 = ({
  gs,
  on,
  sel,
  first = 5,
}: {
  gs: M[]
  on?: (a: Name, b: Name) => void
  sel?: [Name, Name]
  first?: number
}) => {
  const t = useT(),
    { go } = useApp(),
    [k, set] = useState(first),
    xs = topPairs(gs)
  return (
    <Group title={t('Most wins together')}>
      <Rows>
        {xs.slice(0, k).map(({ a, b, r }, i) => (
          <button
            type="button"
            className="r"
            key={a + b}
            onClick={() => (on ? on(a, b) : go('stats/pair', { a, b }))}
            style={sel && pairKey(sel) === pairKey([a, b]) ? { background: 'var(--raise)' } : undefined}
          >
            <span className="num" style={{ fontSize: 19, width: 20, color: 'var(--on-2)' }}>
              {i + 1}
            </span>
            <Coins who={[a, b]} size={32} />
            <span className="t">
              <Both who={[a, b]} />
              <small>{r.p < 5 ? t('Only {0} matches', r.p) : <Mini of={r.form} />}</small>
            </span>
            <span className="col" style={{ gap: 0, alignItems: 'flex-end' }}>
              <span className="num sm">{r.w}</span>
              <span className="small q" style={{ whiteSpace: 'nowrap' }}>
                {t('from {0}', r.p)}
              </span>
            </span>
          </button>
        ))}
      </Rows>
      {xs.length > k && <Text onClick={() => set(99)}>{t('Show all {0} pairs', xs.length)}</Text>}
    </Group>
  )
}
function Pairs({ p: p0 = 'all', a: a0 = 'finn', b: b0 = 'jay' }: { p?: Period; a?: Name; b?: Name }) {
  const { s, go } = useApp(),
    t = useT(),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    [sel, set] = useState<[Name, Name]>([a0, b0]),
    best = couples
      .map(([a, b]) => ({ a, b, r: rec(gs, a, b) }))
      .filter((x) => x.r.p >= 5)
      .sort((x, y) => y.r.pct - x.r.pct)[0],
    phone = s === 'phone'
  const h = best ? t('{0} and {1}. Break them up.', n(best.a), n(best.b)) : t('Nobody’s settled yet.'),
    sub = best
      ? t('{0} wins from {1} together. The best rate of any pair with five matches.', best.r.w, best.r.p)
      : t('It takes five matches together to top this one.')
  const grid = (
    <Panel style={phone ? { padding: '14px 10px' } : undefined}>
      <Grid
        gs={gs}
        how="with"
        size="l"
        sel={phone ? null : sel}
        pick={(a, b) => (phone ? go('stats/pair', { a, b }) : set([a, b]))}
      />
    </Panel>
  )
  return (
    <Q id="stats/pairs" sky="green" h={h} sub={sub} p={p} setP={setP} share="stats/share#pair">
      {!gs.length ? (
        <Nothing p={p} set={setP} />
      ) : s === 'wide' ? (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,1fr)' }}>
          <div className="col">
            {grid}
            <Top5 gs={gs} on={(a, b) => set([a, b])} sel={sel} />
          </div>
          <div className="col g8">
            <h2 className="title" style={{ fontSize: 38, color: 'var(--tone)' }}>
              {pairLine(sel[0], sel[1], rec(gs, ...sel), t)}
            </h2>
            <Report a={sel[0]} b={sel[1]} gs={gs} />
          </div>
        </div>
      ) : phone ? (
        <>
          {grid}
          <Top5 gs={gs} />
        </>
      ) : (
        <>
          {grid}
          <div className="cols">
            <Top5 gs={gs} on={(a, b) => set([a, b])} sel={sel} first={8} />
            <div className="col g8">
              <h2 className="title" style={{ fontSize: 34, color: 'var(--tone)' }}>
                {pairLine(sel[0], sel[1], rec(gs, ...sel), t)}
              </h2>
              <Report a={sel[0]} b={sel[1]} gs={gs} />
            </div>
          </div>
        </>
      )}
    </Q>
  )
}

/* ---------- WHO'S CARRYING WHO. The same coin twice: how high it gets alone, and how high it gets on somebody's shoulders. */
function Carried({ c }: { c: Carry }) {
  const t = useT(),
    { s } = useApp(),
    i = c.lifted === c.a ? 0 : 1,
    who = c.lifted!,
    by = c.by!,
    alone = c.apart[i].pct,
    up = c.pair.pct,
    H = s === 'phone' ? 240 : 300,
    y = (v: number) => (v / 100) * H,
    cn = s === 'phone' ? 68 : 84,
    col = (v: number, on: boolean) => (
      <div style={{ position: 'relative', flex: 1, height: H + cn + 6 }}>
        <span
          className={on ? 'nx-grow' : undefined}
          style={{
            position: 'absolute',
            left: '10%',
            right: '10%',
            bottom: 0,
            height: y(v),
            borderRadius: '20px 20px 0 0',
            background: on ? PEOPLE[by].colour : 'color-mix(in srgb,var(--ink) 16%,transparent)',
            color: on ? '#0c1240' : 'var(--ink)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 6px 14px',
          }}
        >
          <span
            className="num"
            style={{ fontSize: Math.min(56, Math.max(24, y(v) * 0.34)), color: 'inherit' }}
          >
            {v}%
          </span>
          {on && y(v) > 130 && <Coin who={by} size={cn} />}
        </span>
        <span style={{ position: 'absolute', left: '50%', bottom: y(v), translate: '-50% 0' }}>
          <Coin who={who} size={cn} out={!on} />
        </span>
      </div>
    )
  return (
    <div>
      <div
        className="row"
        style={{ alignItems: 'flex-end', gap: 0, borderBottom: '4px solid var(--ink)', maxWidth: 560 }}
        role="img"
        aria-label={t('{0} wins {1}% without {2} and {3}% with', n(who), alone, n(by), up)}
      >
        {col(alone, false)}
        <span
          className="col g4"
          style={{ alignItems: 'center', alignSelf: 'center', color: 'var(--tone)' }}
        >
          <span className="num lg" style={{ fontSize: s === 'phone' ? 46 : 64 }}>
            {plus(c.most)}
          </span>
          <ArrowUp size={34} strokeWidth={3} />
        </span>
        {col(up, true)}
      </div>
      <div className="row small b" style={{ textAlign: 'center', padding: '8px 0 0', maxWidth: 560 }}>
        <span className="grow">{t('Without {0}', by === ME ? t('you') : n(by))}</span>
        <span style={{ width: s === 'phone' ? 60 : 80 }} />
        <span className="grow">{t('With {0}', by === ME ? t('you') : n(by))}</span>
      </div>
    </div>
  )
}
function Carrying({
  who: w0 = 'all',
  p: p0 = 'all',
  open: o0,
}: {
  who?: Name | 'all'
  p?: Period
  open?: boolean
}) {
  const { s } = useApp(),
    t = useT(),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    [who, setW] = useState<Name | 'all'>(w0),
    [open, setO] = useState(!!o0),
    [sel, pick] = useState<string | null>(null)
  const all = useMemo(() => couples.map(([a, b]) => carry(gs, a, b)).filter((c) => c.pair.p), [gs]),
    xs = all.filter((c) => who === 'all' || c.a === who || c.b === who),
    calls = xs.filter((c) => c.by).sort((a, b) => b.most - a.most),
    close = xs.filter((c) => c.enough && !c.by),
    few = xs.filter((c) => !c.enough),
    top = calls.find((c) => c.a + c.b === sel) ?? calls[0]
  const h = top ? verdict(top, t) + '.' : t('Nobody’s carrying anybody.'),
    i = top ? (top.lifted === top.a ? 0 : 1) : 0
  const line = (c: Carry) => {
    const j = c.lifted === c.a ? 0 : 1
    return (
      <button
        type="button"
        className="r"
        key={c.a + c.b}
        onClick={() => {
          pick(c.a + c.b)
          document.querySelector('.scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        style={top === c ? { background: 'var(--raise)' } : undefined}
      >
        <Coins who={[c.by!, c.lifted!]} size={34} />
        <span className="t">
          <b>{verdict(c, t)}</b>
          <small>{t('{0}% without, {1}% with', c.apart[j].pct, c.pair.pct)}</small>
        </span>
        <span className="num sm good">{plus(c.most)}</span>
      </button>
    )
  }
  const rest = (
    <>
      <Group title={t('Pick somebody')}>
        <Faces
          all
          value={who}
          set={(v) => {
            setW(v)
            pick(null)
          }}
          size={40}
        />
      </Group>
      {calls.length > 0 && <Rows>{calls.map(line)}</Rows>}
      {close.length > 0 && (
        <Rows>
          <Row
            title={t('Too close to call')}
            note={t('{0} pairs pulling their weight', close.length)}
            end={<ChevronDown size={20} style={{ rotate: open ? '180deg' : undefined }} />}
            onClick={() => setO(!open)}
          />
          {open &&
            close.map((c) => (
              <Row
                key={c.a + c.b}
                lead={<Coins who={[c.a, c.b]} size={30} />}
                title={`${n(c.a)} & ${n(c.b)}`}
                note={t('{0}% together', c.pair.pct)}
                end={
                  <b className="small tab q">
                    {plus(c.lift[0])}, {plus(c.lift[1])}
                  </b>
                }
                to="stats/pair"
                params={{ a: c.a, b: c.b }}
              />
            ))}
        </Rows>
      )}
      {few.length > 0 && (
        <Rows>
          {few.map((c) => (
            <Row
              key={c.a + c.b}
              lead={<Coins who={[c.a, c.b]} size={30} />}
              title={`${n(c.a)} & ${n(c.b)}`}
              note={t('Only {0} together. Ask again after three.', c.pair.p)}
            />
          ))}
        </Rows>
      )}
      <p className="small q" style={{ padding: '0 4px' }}>
        {t(
          'We compare how often each of you wins together and apart. If one gains at least ten points, and at least ten more than the other, their partner gets the credit. Three matches together and three apart, or no verdict.',
        )}
      </p>
    </>
  )
  const hero = top ? (
    <div className="col">
      <Carried key={top.a + top.b + p} c={top} />
      <Panel>
        <div className="row between">
          <b>{t('Both sides of it')}</b>
          <Text to="stats/pair" params={{ a: top.a, b: top.b }}>
            {t('Full report')}
          </Text>
        </div>
        <Lift c={top} />
      </Panel>
    </div>
  ) : (
    <Panel>
      <b className="h">{t('All square')}</b>
      <p className="q">{t('No partnership here lifts one of you ten points clear of the other.')}</p>
    </Panel>
  )
  return (
    <Q
      id="stats/carry"
      sky="orange"
      h={h}
      sub={
        top
          ? t(
              '{0} wins {1}% without {2}, and {3}% with. From {4} matches.',
              top.lifted === ME ? t('You') : n(top.lifted!),
              top.apart[i].pct,
              top.by === ME ? t('you') : n(top.by!),
              top.pair.pct,
              top.pair.p,
            ).replace('You wins', 'You win')
          : undefined
      }
      p={p}
      setP={setP}
      share="stats/share#carry"
    >
      {!gs.length ? (
        <Nothing p={p} set={setP} />
      ) : s === 'phone' ? (
        <>
          {hero}
          {rest}
        </>
      ) : (
        <div className="nx-split" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="col">{hero}</div>
          <div className="col">{rest}</div>
        </div>
      )}
    </Q>
  )
}

/* ---------- PAIR AGAINST PAIR */
type Battle = {
  a: [Name, Name]
  b: [Name, Name]
  won: (0 | 1)[]
  sets: [number, number]
  games: [number, number]
  list: M[]
}
const battles = (gs: M[]): Battle[] => {
  const map = new Map<string, Battle>()
  for (const m of gs) {
    const k = m.teams.map(pairKey),
      flip = k[0] > k[1],
      key = [...k].sort().join('|'),
      q = map.get(key) ?? {
        a: (flip ? k[1] : k[0]).split('-') as [Name, Name],
        b: (flip ? k[0] : k[1]).split('-') as [Name, Name],
        won: [],
        sets: [0, 0],
        games: [0, 0],
        list: [],
      }
    q.won.push((flip ? 1 - m.win : m.win) as 0 | 1)
    q.list.push(m)
    for (const x of m.sets) {
      const [u, v] = flip ? [x[1], x[0]] : x
      q.sets[u > v ? 0 : 1]++
      q.games[0] += u
      q.games[1] += v
    }
    map.set(key, q)
  }
  return [...map.values()]
}
function Teams({
  key0,
  sort: s0 = 'most',
  who: w0 = 'all',
  swap: sw0,
}: {
  key0?: string
  sort?: string
  who?: Name | 'all'
  swap?: boolean
}) {
  const { s } = useApp(),
    t = useT(),
    [sort, setS] = useState(s0),
    [who, setW] = useState<Name | 'all'>(w0),
    [swap, setX] = useState(!!sw0),
    xs = battles(ALL)
      .filter((x) => who === 'all' || x.a.includes(who) || x.b.includes(who))
      .sort((x, y) => {
        const d = (q: Battle) => Math.abs(q.won.filter((z) => !z).length * 2 - q.won.length)
        return sort === 'close'
          ? d(x) - d(y) || y.won.length - x.won.length
          : sort === 'late'
            ? y.list.at(-1)!.i - x.list.at(-1)!.i
            : y.won.length - x.won.length || y.list.at(-1)!.i - x.list.at(-1)!.i
      }),
    id = (q: Battle) => pairKey(q.a) + '|' + pairKey(q.b),
    [sel, pick] = useState(key0 ?? null),
    [k, more] = useState(s === 'phone' ? 6 : 9),
    q = xs.find((x) => id(x) === sel) ?? xs[0]
  if (!q) return null
  const ahead = q.won.filter((x) => x).length * 2 > q.won.length,
    turn = swap !== (q.b.includes(ME) || (!q.a.includes(ME) && ahead)),
    f = (v: [number, number]): [number, number] => (turn ? [v[1], v[0]] : v),
    [L, R] = turn ? [q.b, q.a] : [q.a, q.b],
    won = q.won.map((x) => (turn ? 1 - x : x) as 0 | 1),
    W = f([q.won.filter((x) => !x).length, q.won.filter((x) => x).length]),
    nm = (x: Name[]) => x.map(n).join(' & ')
  const h = W[0] === W[1] ? t('Nothing in it.') : t('{0} have the edge.', nm(W[0] > W[1] ? L : R)),
    detail = (
      <div className="col">
        <Piles key={id(q) + swap} sides={[L, R]} won={won} h={0.95} />
        <Panel>
          <div className="row between">
            <b>{t('Counted in full')}</b>
            <button type="button" className="text row g8" onClick={() => setX(!swap)}>
              <ArrowLeftRight size={18} />
              {t('Swap sides')}
            </button>
          </div>
          {(
            [
              [t('Sets'), f(q.sets)],
              [t('Games'), f(q.games)],
            ] as [string, [number, number]][]
          ).map(([l, v]) => (
            <div className="col g4" key={l}>
              <span className="small q b">{l}</span>
              <Two left={v[0]} right={v[1]} colour="var(--lilac)" colour2="var(--blue)" />
            </div>
          ))}
        </Panel>
        <Group title={t('The matches')}>
          <Panel>
            <Games key={id(q)} list={q.list} a={L[0]} first={2} />
          </Panel>
        </Group>
      </div>
    )
  const list = (
    <div className="col">
      <Seg
        value={sort}
        set={setS}
        label={t('Order')}
        items={[
          ['most', t('Most played')],
          ['close', t('Closest')],
          ['late', t('Latest')],
        ]}
      />
      <Faces
        all
        value={who}
        set={(v) => {
          setW(v)
          pick(null)
        }}
        size={40}
      />
      <Rows>
        {xs.slice(0, k).map((x) => {
          const y = x.won.filter((z) => z).length,
            tn = x.b.includes(ME) || (!x.a.includes(ME) && y * 2 > x.won.length),
            w = tn ? y : x.won.length - y
          return (
            <button
              type="button"
              className="r"
              key={id(x)}
              style={x === q && s !== 'phone' ? { background: 'var(--raise)' } : undefined}
              onClick={() => {
                pick(id(x))
                setX(false)
                document.querySelector('.scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <span className="col g8 grow">
                <Pair who={tn ? x.b : x.a} size={26} />
                <Pair who={tn ? x.a : x.b} size={26} />
              </span>
              <span className="col" style={{ gap: 0, alignItems: 'flex-end' }}>
                <span className="num sm">
                  {w}–{x.won.length - w}
                </span>
                <span className="small q" style={{ whiteSpace: 'nowrap' }}>
                  {x.won.length === 1 ? t('one match') : t('{0} matches', x.won.length)}
                </span>
              </span>
            </button>
          )
        })}
      </Rows>
      {xs.length > k && (
        <Text onClick={() => more(k + 10)}>{t('{0} more line-ups', xs.length - k)}</Text>
      )}
    </div>
  )
  return (
    <Q
      id="stats/teams"
      on="stats/rivals"
      title={t('Pair against pair')}
      sky="pink"
      h={h}
      sub={t(
        '{0} different line-ups have met. These two pairs, {1} times.',
        battles(ALL).length,
        q.won.length,
      )}
      share="stats/share#rivals"
    >
      {s === 'phone' ? (
        <>
          {detail}
          {list}
        </>
      ) : (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.15fr)' }}>
          {list}
          {detail}
        </div>
      )}
    </Q>
  )
}

/* ---------- WHAT'S HAPPENED. Runs first, because they're the only record that's still moving. */
const tall = (gs: M[], f: (r: Rec) => number) => {
  const xs = SQUAD.map((w) => rec(gs, w)),
    top = Math.max(0, ...xs.map(f))
  return { v: top, who: top ? xs.filter((r) => f(r) === top).map((r) => r.who) : [] }
}
const total = (m: M) => m.sets.reduce((a, [x, y]) => a + x + y, 0),
  gap = (m: M) => Math.abs(m.sets.reduce((a, [x, y]) => a + x - y, 0)),
  ties = (m: M) => m.sets.filter(([x, y]) => x + y === 13).length
/** Everybody's current run, hung either side of the net. */
function Runs({ gs, pick }: { gs: M[]; pick?: (w: Name) => void }) {
  const t = useT(),
    { s, still } = useApp(),
    xs = SQUAD.map((w) => rec(gs, w))
      .filter((r) => r.p)
      .sort((a, b) => b.run - a.run),
    up = Math.max(1, ...xs.map((r) => r.run)),
    dn = Math.max(1, ...xs.map((r) => -r.run)),
    size = s === 'phone' ? 36 : 46,
    u = s === 'phone' ? 19 : 22,
    top = up * u + size + 30,
    bot = dn * u + size + 30
  return (
    <div
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: `repeat(${xs.length},minmax(0,1fr))`,
        height: top + bot,
        gap: s === 'phone' ? 5 : 12,
      }}
    >
      <i
        style={{
          position: 'absolute',
          left: -4,
          right: -4,
          top: top - 3,
          height: 6,
          borderRadius: 3,
          background: 'var(--ink)',
        }}
      />
      {xs.map((r, i) => {
        const win = r.run > 0,
          k = Math.abs(r.run)
        return (
          <button
            type="button"
            key={r.who}
            onClick={() => pick?.(r.who)}
            aria-label={
              win ? t('{0}: {1} wins in a row', n(r.who), k) : t('{0}: {1} losses in a row', n(r.who), k)
            }
            style={{ position: 'relative' }}
          >
            <span
              className={still ? undefined : 'nx-grow'}
              style={
                {
                  position: 'absolute',
                  left: '12%',
                  right: '12%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  [win ? 'bottom' : 'top']: (win ? bot : top) + 6,
                  transformOrigin: win ? 'bottom' : 'top',
                  '--dl': i * 0.05 + 's',
                } as any
              }
            >
              {Array.from({ length: k }, (_, j) => (
                <i
                  key={j}
                  style={{
                    height: u - 3,
                    borderRadius: 5,
                    background: win ? '#d8ff3e' : '#ff5b3d',
                    border: '2px solid #0c1240',
                  }}
                />
              ))}
            </span>
            <span
              style={{
                position: 'absolute',
                left: '50%',
                translate: '-50% 0',
                display: 'flex',
                flexDirection: win ? 'column' : 'column-reverse',
                alignItems: 'center',
                gap: 3,
                [win ? 'bottom' : 'top']: (win ? bot : top) + 8 + k * u,
              }}
            >
              <span className="num" style={{ fontSize: 24 }}>
                {k}
              </span>
              <Coin who={r.who} size={size} />
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Records({ p: p0 = 'all', open: o0 }: { p?: Period; open?: string }) {
  const t = useT(),
    { s, go } = useApp(),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    [open, set] = useState<string | null>(o0 ?? null),
    here = useRef<HTMLDivElement>(null),
    run = tall(gs, (r) => r.best),
    phone = s === 'phone'
  useEffect(() => {
    if (o0) here.current?.scrollIntoView({ block: 'start' })
  }, [])
  const recs: [string, { v: number; who: Name[] }, string?][] = [
    [t('Longest winning run'), run],
    [t('Longest losing run'), tall(gs, (r) => r.worst)],
    [t('Comebacks from a set down'), tall(gs, (r) => r.back)],
    [t('Deciding sets won'), tall(gs, (r) => r.dec[0])],
    [t('Straight-set wins'), tall(gs, (r) => r.clean)],
    [t('Tie-breaks won'), tall(gs, (r) => r.ties[0])],
    [t('Sets won 6–0'), tall(gs, (r) => r.six[0])],
    [
      t('Hours booked'),
      (() => {
        const x = tall(gs, (r) => r.p)
        return { ...x, v: x.v * 1.5 }
      })(),
    ],
  ]
  const sets = new Map<string, number>()
  gs.forEach((m) =>
    m.sets.forEach(([x, y]) => {
      const k = `${Math.max(x, y)}–${Math.min(x, y)}`
      sets.set(k, (sets.get(k) ?? 0) + 1)
    }),
  )
  const dist = [...sets.entries()].sort((a, b) => b[1] - a[1]),
    n6 = dist.reduce((a, [, v]) => a + v, 0)
  const at = (f: (m: M) => number) => {
      const v = Math.max(...gs.map(f))
      return { v, list: gs.filter((m) => f(m) === v) }
    },
    long = gs.length ? at(total) : null,
    big = gs.length ? at(gap) : null,
    tb = gs.length ? at(ties) : null,
    split = gs.filter((m) => m.sets.length === 3),
    back = gs.filter((m) => m.sets.length === 3 && (m.sets[0][0] > m.sets[0][1] ? 0 : 1) !== m.win)
  const matches: [string, string, string, M[]][] =
    long && big && tb
      ? [
          ['long', t('Most games in a match'), String(long.v), long.list],
          ['big', t('Biggest win, in games'), '+' + big.v, big.list],
          ...(tb.v
            ? [
                ['tb', t('Most tie-breaks in a match'), String(tb.v), tb.list] as [
                  string,
                  string,
                  string,
                  M[],
                ],
              ]
            : []),
          ['split', t('One set all'), String(split.length), split],
          ['back', t('Won from a set down'), String(back.length), back],
        ]
      : []
  const runs = (
    <Group title={t('Right now')} note={t('Each block is a match. Up is winning, down isn’t.')}>
      <Runs gs={gs} pick={(w) => go('player', { who: w })} />
    </Group>
  )
  const book = (
    <Group title={t('The record book')}>
      <Rows>
        {recs
          .filter(([, r]) => r.v)
          .map(([l, r]) => (
            <Row
              key={l}
              title={l}
              note={r.who.map((w) => (w === ME ? t('You') : n(w))).join(', ')}
              end={
                <span className="row g8">
                  <Coins who={r.who.slice(0, 3)} size={30} />
                  <span className="num sm" style={{ minWidth: 40, textAlign: 'right' }}>
                    {r.v}
                  </span>
                </span>
              }
            />
          ))}
      </Rows>
    </Group>
  )
  const set6 = (
    <Group
      title={t('How sets finish')}
      note={t('{0} sets. Match tie-breaks aren’t sets, so they’re not here.', n6)}
    >
      <Panel gap={7}>
        {dist.map(([k, v], i) => (
          <div className="row" key={k}>
            <span className="num sm" style={{ width: 44 }}>
              {k}
            </span>
            <span className="grow" style={{ height: 24 }}>
              <i
                style={{
                  display: 'block',
                  height: '100%',
                  borderRadius: 6,
                  width: `${(100 * v) / dist[0][1]}%`,
                  background: i ? 'var(--raise)' : 'var(--lime)',
                }}
              />
            </span>
            <b className="tab" style={{ minWidth: 28, textAlign: 'right' }}>
              {v}
            </b>
          </div>
        ))}
      </Panel>
    </Group>
  )
  const list = (
    <div ref={here} style={{ scrollMarginTop: 70 }}>
      <Group title={t('Matches worth reopening')}>
        <Rows>
          {matches.map(([id, l, v, ms]) => (
            <div key={id}>
              <Row
                title={l}
                note={
                  ms.length === 1
                    ? date(ms[0].day)
                    : id === 'split' || id === 'back'
                      ? t('{0} of {1} matches', ms.length, gs.length)
                      : t('{0} matches tie for it', ms.length)
                }
                end={
                  <span className="row g8">
                    <span className="num sm">{v}</span>
                    <ChevronDown
                      size={20}
                      style={{ rotate: open === id ? '180deg' : undefined, transition: 'rotate .2s' }}
                    />
                  </span>
                }
                onClick={() => set(open === id ? null : id)}
              />
              {open === id && (
                <div style={{ padding: '0 16px 10px' }}>
                  <Games list={ms} first={2} />
                </div>
              )}
            </div>
          ))}
        </Rows>
      </Group>
    </div>
  )
  return (
    <Q
      id="stats/records"
      share="stats/share#record"
      sky="violet"
      h={
        run.v
          ? run.who[0] === ME && run.who.length === 1
            ? t('You won {0} in a row.', WORDS[run.v]?.toLowerCase() ?? run.v)
            : run.who.length > 1
              ? t('{0} in a row. Twice over.', WORDS[run.v] ?? run.v)
              : t('{0} won {1} in a row.', n(run.who[0]), WORDS[run.v]?.toLowerCase() ?? run.v)
          : t('What’s happened?')
      }
      sub={run.v ? t('Nobody’s beaten it. You’re on {0} now.', rec(gs, ME).run) : undefined}
      p={p}
      setP={setP}
    >
      {!gs.length ? (
        <Nothing p={p} set={setP} />
      ) : phone ? (
        <>
          {runs}
          {book}
          {list}
          {set6}
        </>
      ) : (
        <div className="nx-split" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="col">
            {runs}
            {list}
          </div>
          <div className="col">
            {book}
            {set6}
          </div>
        </div>
      )}
    </Q>
  )
}

/* ---------- WHO'S THE BEST GUESSER. Points are drawn as they were earned: five for the exact score, three for the winner. */
function Guess({ bench: b0, who: w0 = ME, p: p0 = 'all' }: { bench?: boolean; who?: Name; p?: Period }) {
  const t = useT(),
    { s } = useApp(),
    [p, setP] = useState<Period>(p0),
    gs = useMemo(() => within(p), [p]),
    [bench, setB] = useState(!!b0),
    [who, pick] = useState<Name>(w0),
    xs = guesses(gs, bench).filter((x) => x.calls),
    top = xs[0],
    most = top?.pts || 1,
    phone = s === 'phone'
  const mine = gs
      .filter((m) => m.calls[who] && (!bench || m.rest.includes(who)))
      .map((m) => ({ m, c: m.calls[who]!, v: points(m, who)! })),
    q = xs.find((x) => x.who === who)
  let run = 0,
    best = 0
  mine.forEach((x) => {
    run = x.v ? run + 1 : 0
    best = Math.max(best, run)
  })
  const [k, more] = useState(phone ? 4 : 6),
    board = (
      <Panel gap={4} style={{ padding: '10px 6px' }}>
        {xs.map((x, i) => (
          <button
            type="button"
            key={x.who}
            aria-pressed={who === x.who}
            onClick={() => pick(x.who)}
            className="row"
            style={{
              padding: '7px 10px',
              borderRadius: 16,
              width: '100%',
              textAlign: 'left',
              background: who === x.who ? 'var(--raise)' : undefined,
            }}
          >
            <span
              className="num"
              style={{ width: 20, fontSize: 20, color: i ? 'var(--on-2)' : 'var(--lime)' }}
            >
              {i + 1}
            </span>
            <Coin who={x.who} size={38} />
            <span className="grow col" style={{ gap: 5 }}>
              <span className="row wrap between" style={{ gap: '0 10px' }}>
                <b>{You(x.who, t)}</b>
                <span className="small q">{t('{0} right, {1} exact', x.right, x.exact)}</span>
              </span>
              <span style={{ display: 'flex', gap: 2, height: 13 }} aria-hidden="true">
                <i
                  style={{
                    width: `${(100 * x.exact * 5) / most}%`,
                    borderRadius: '6px 2px 2px 6px',
                    background: PEOPLE[x.who].colour,
                  }}
                />
                <i
                  className="nx-early"
                  style={{
                    width: `${(100 * (x.right - x.exact) * 3) / most}%`,
                    borderRadius: '2px 6px 6px 2px',
                    backgroundColor: PEOPLE[x.who].colour,
                  }}
                />
              </span>
            </span>
            <span className="num sm" style={{ width: 42, textAlign: 'right' }}>
              {x.pts}
            </span>
          </button>
        ))}
        <p className="small q" style={{ padding: '6px 10px 4px' }}>
          {t('Solid is exact scores, five points each. Striped is the right winner, three.')}
        </p>
      </Panel>
    )
  const hist = (
    <Group title={who === ME ? t('Your calls') : t('{0}’s calls', n(who))}>
      <Panel>
        <div className="grid3">
          <Stat size="sm" label={t('Right in a row')} value={run} />
          <Stat size="sm" label={t('Best run')} value={best} />
          <Stat
            size="sm"
            label={t('Got right')}
            value={`${q ? Math.round((100 * q.right) / q.calls) : 0}%`}
          />
        </div>
        <span
          style={{ display: 'flex', gap: 2, height: 34, alignItems: 'flex-end' }}
          role="img"
          aria-label={t('{0} calls, {1} right, {2} exact', q?.calls ?? 0, q?.right ?? 0, q?.exact ?? 0)}
        >
          {mine.slice(-40).map(({ m, v }) => (
            <i
              key={m.i}
              style={{
                flex: 1,
                height: v === 5 ? '100%' : v ? '58%' : 5,
                borderRadius: 3,
                background: v ? PEOPLE[who].colour : 'var(--edge)',
              }}
            />
          ))}
        </span>
        <p className="small q">
          {t(
            'The last {0}. Tall is exact, half is the winner, flat is wrong.',
            Math.min(40, mine.length),
          )}
        </p>
      </Panel>
      <Rows>
        {[...mine]
          .reverse()
          .slice(0, k)
          .map(({ m, c, v }) => {
            const a = c[0] > c[1] ? 0 : 1,
              w = m.sets.filter(([x, y]) => x > y).length,
              l = m.sets.length - w
            return (
              <Row
                key={m.i}
                to="match"
                lead={<Coins who={[...m.teams[a]]} size={30} />}
                title={t(
                  '{0} to win {1}',
                  m.teams[a].map(n).join(' & '),
                  `${Math.max(...c)}–${Math.min(...c)}`,
                )}
                note={`${date(m.day)}. ${t('{0} won {1}', m.teams[m.win].map(n).join(' & '), `${Math.max(w, l)}–${Math.min(w, l)}`)}`}
                end={v ? <Tag tone={v === 5 ? 'lime' : 'lilac'}>+{v}</Tag> : <Tag>0</Tag>}
              />
            )
          })}
      </Rows>
      {mine.length > k && (
        <Text onClick={() => more(k + 10)}>{t('Show {0} more', Math.min(10, mine.length - k))}</Text>
      )}
    </Group>
  )
  const h = !top
    ? t('Nobody’s guessed a thing.')
    : bench
      ? top.who === ME
        ? t('You’re best from the bench.')
        : t('{0}’s best from the bench.', n(top.who))
      : top.who === ME
        ? t('You saw it coming.')
        : t('{0} saw it coming.', n(top.who))
  return (
    <Q
      id="stats/guess"
      share="stats/share#guess"
      sky="lime"
      h={h}
      sub={
        !top
          ? bench
            ? t('Nobody sitting out has made a call in this period.')
            : t('No calls in this period. Thursday’s is open until 19:00.')
          : bench
            ? t('Only the calls you made while sitting out. {0} points from {1}.', top.pts, top.calls)
            : t(
                '{0} points from {1} calls. Three for the winner, two more for the exact sets.',
                top.pts,
                top.calls,
              )
      }
      p={p}
      setP={setP}
      tools={
        <Seg
          fit
          value={bench ? 'bench' : 'all'}
          set={(v) => setB(v === 'bench')}
          label={t('Whose calls count')}
          items={[
            ['all', t('Everybody')],
            ['bench', t('Sitting out')],
          ]}
        />
      }
    >
      {!top ? (
        <div className={phone ? 'col g16' : 'nx-split'}>
          <Panel>
            <div className="row">
              <Coin who="liv" size={48} />
              <div className="grow">
                <b className="h">{t('Thursday’s still open')}</b>
                <p className="q">
                  {t('Pick a winner before 19:00. Nobody sees your call until kick-off.')}
                </p>
              </div>
            </div>
            <Btn to="match">{t('Call Thursday’s match')}</Btn>
          </Panel>
          <Group title={t('Until then, all time')}>
            <Rows>
              {guesses(ALL, bench)
                .filter((x) => x.calls)
                .slice(0, 5)
                .map((x, i) => (
                  <button
                    type="button"
                    className="r"
                    key={x.who}
                    onClick={() => {
                      pick(x.who)
                      setP('all')
                    }}
                  >
                    <span
                      className="num"
                      style={{ width: 20, fontSize: 20, color: i ? 'var(--on-2)' : 'var(--lime)' }}
                    >
                      {i + 1}
                    </span>
                    <Coin who={x.who} size={38} />
                    <span className="t">
                      <b>{You(x.who, t)}</b>
                      <small>{t('{0} right, {1} exact', x.right, x.exact)}</small>
                    </span>
                    <span className="num sm">{x.pts}</span>
                  </button>
                ))}
            </Rows>
          </Group>
        </div>
      ) : phone ? (
        <>
          {board}
          {hist}
        </>
      ) : (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1.1fr) minmax(0,1fr)' }}>
          {board}
          {hist}
        </div>
      )}
    </Q>
  )
}

/* ---------- WHOSE MONTH. Ten little leagues, side by side. Follow somebody through them. */
function Months({ who: w0 = ME, at: a0 = '2026-12' }: { who?: Name; at?: string }) {
  const t = useT(),
    { s } = useApp(),
    [who, pick] = useState<Name>(w0),
    [at, set] = useState(a0),
    [box, W] = useWidth(330),
    keys = [...new Set(ALL.map((m) => m.day.slice(0, 7)))],
    tables = keys.map((k) => ({
      k,
      gs: ALL.filter((m) => m.day.startsWith(k)),
      line: table(ALL.filter((m) => m.day.startsWith(k))).filter((x) => x.p),
    })),
    wide = s !== 'phone'
  const lab = wide ? 20 : 9,
    cw = (W - lab) / keys.length,
    rh = wide ? 52 : 42,
    c = Math.min(wide ? 42 : 29, cw - 3),
    now = tables.find((x) => x.k === at)!,
    wins = tables.filter((x) => x.line[0].who === who).length,
    X = (i: number) => lab + cw * (i + 0.5),
    Y = (r: number) => 30 + rh * (r + 0.5),
    pts = tables
      .map((x, i) => ({ i, r: x.line.findIndex((l) => l.who === who) }))
      .filter((q) => q.r >= 0),
    mon = (k: string) => +k.slice(5) - 1
  const chart = (
    <Panel style={{ padding: wide ? 18 : '12px 3px' }}>
      <div ref={box} style={{ position: 'relative', height: 34 + rh * 8 }}>
        <i
          style={{
            position: 'absolute',
            left: lab + cw * keys.indexOf(at),
            width: cw,
            top: 0,
            bottom: 0,
            borderRadius: 12,
            background: 'var(--raise)',
            transition: 'left .3s cubic-bezier(.3,1.2,.5,1)',
          }}
        />
        <svg
          width={W}
          height={34 + rh * 8}
          style={{ position: 'absolute', inset: 0 }}
          aria-hidden="true"
        >
          {pts.length > 1 && (
            <path
              d={pts.map((q, j) => `${j ? 'L' : 'M'}${X(q.i)} ${Y(q.r)}`).join('')}
              fill="none"
              stroke={PEOPLE[who].colour}
              strokeWidth={wide ? 7 : 5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {SQUAD.map((_, r) => (
            <text key={r} x={0} y={Y(r) + 5} fontSize={13} fontWeight={700} fill="var(--on-2)">
              {r + 1}
            </text>
          ))}
        </svg>
        {tables.map((x, i) => (
          <button
            type="button"
            key={x.k}
            aria-pressed={x.k === at}
            aria-label={`${MONTH[mon(x.k)]}. ${x.line.map((l, r) => `${r + 1} ${n(l.who)}`).join(', ')}`}
            onClick={() => set(x.k)}
            style={{ position: 'absolute', left: lab + cw * i, width: cw, top: 0, bottom: 0 }}
          >
            <b
              style={{
                position: 'absolute',
                top: 7,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: wide ? 15 : 12,
                lineHeight: 1.2,
                color: 'var(--on)',
              }}
            >
              {MON[mon(x.k)]}
            </b>
            {x.line.map((l, r) => (
              <span
                key={l.who}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: Y(r),
                  translate: '-50% -50%',
                  opacity: l.who === who || r === 0 ? 1 : 0.62,
                  transition: 'opacity .2s',
                }}
              >
                <Coin who={l.who} size={l.who === who ? c + 3 : c} ring={l.who === who} />
              </span>
            ))}
          </button>
        ))}
      </div>
    </Panel>
  )
  const detail = (
    <Group title={t('{0}, {1} matches', MONTH[mon(at)], now.gs.length)}>
      <Rows>
        {now.line.map((l, i) => (
          <button
            type="button"
            className="r"
            key={l.who}
            onClick={() => pick(l.who)}
            style={l.who === who ? { background: 'var(--raise)' } : undefined}
          >
            <span
              className="num"
              style={{ width: 20, fontSize: 19, color: i ? 'var(--on-2)' : 'var(--lime)' }}
            >
              {i + 1}
            </span>
            <Coin who={l.who} size={34} />
            <span className="t">
              <b>{You(l.who, t)}</b>
              <small>{t('{0} of {1}', l.w, l.p)}</small>
            </span>
            <span className="num sm">{Math.round(l.rate)}%</span>
          </button>
        ))}
      </Rows>
      <Panel>
        <Games key={at} list={now.gs} first={2} />
      </Panel>
    </Group>
  )
  const lead = SQUAD.map((w) => ({ w, k: tables.filter((x) => x.line[0].who === w).length })).sort(
    (a, b) => b.k - a.k,
  )[0]
  return (
    <Q
      id="stats/months"
      on="stats"
      title={t('Month by month')}
      h={
        who === ME
          ? wins === 1
            ? t('One month was yours.')
            : t('{0} months were yours.', WORDS[wins])
          : wins === 1
            ? t('One month was {0}’s.', n(who))
            : t('{0} months were {1}’s.', WORDS[wins], n(who))
      }
      sub={t(
        'Ten months, ten tables. Win rate that month, whoever played. {0} topped the most, with {1}.',
        You(lead.w, t),
        lead.k,
      )}
    >
      <Faces value={who} set={pick} size={40} />
      {wide ? (
        <div className="nx-split" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
          {chart}
          {detail}
        </div>
      ) : (
        <>
          {chart}
          {detail}
        </>
      )}
    </Q>
  )
}

/* ---------- small sheets off Stats */
function More() {
  const t = useT(),
    { s, p } = useApp(),
    items: [LucideIcon, string, string, string][] = [
      [CalendarDays, t('Month by month'), t('Ten tables, one for each month'), 'stats/months'],
      [Users, t('Pair against pair'), t('Every line-up that’s met'), 'stats/teams'],
      [FileSpreadsheet, t('Export results'), t('A spreadsheet of all 96'), 'stats/export'],
      [Eye, t('How the numbers work'), t('Win rate, ties and small samples'), 'help'],
    ]
  return (
    <Top
      over={
        s === 'phone' && p === 'android' ? (
          <Sheet title={t('More in Stats')}>
            <Rows bare>
              {items.map(([I, a, b, to]) => (
                <Row key={to} icon={I} title={a} note={b} to={to} />
              ))}
            </Rows>
          </Sheet>
        ) : (
          <Menu
            style={{ right: 'var(--pad)', top: s === 'phone' ? 112 : 66, transformOrigin: 'top right' }}
            items={items.map(([I, a, , to]) => ({ icon: I, text: a, to }))}
          />
        )
      }
    />
  )
}
function Export({
  is = 'ready',
  p: p0 = 'all',
}: {
  is?: 'ready' | 'saved' | 'failed' | 'none'
  p?: Period
}) {
  const t = useT(),
    { p: os } = useApp(),
    [p, setP] = useState<Period>(is === 'none' ? '2027' : p0),
    k = within(p).length,
    [st, go] = useState(is),
    heads = ['date', 'team_1', 'team_2', 'set_1'],
    rows = ALL.slice(-2).map((m) => [
      m.day,
      m.teams[0].map(n).join(' & '),
      m.teams[1].map(n).join(' & '),
      m.sets[0].join('–'),
    ])
  const act =
    os === 'web'
      ? t('Download the file')
      : os === 'android'
        ? t('Choose where to save it')
        : t('Save or send it')
  if (st === 'saved')
    return (
      <Top
        over={
          <Sheet title={t('Export results')} foot={<Btn to="stats">{t('Back to Stats')}</Btn>}>
            <div className="col g8">
              <div className="row">
                <FolderDown size={34} />
                <b className="title" style={{ fontSize: 30 }}>
                  {t('All 96, saved.')}
                </b>
              </div>
              <p className="q">
                {os === 'web'
                  ? t('thursday-club-results.csv is in your downloads.')
                  : t('thursday-club-results.csv is where you put it.')}
              </p>
            </div>
          </Sheet>
        }
      />
    )
  return (
    <Top
      over={
        <Sheet
          title={t('Export results')}
          foot={
            <>
              {st === 'failed' && (
                <Note tone="err" icon={WifiOff}>
                  {t('The file didn’t save. Nothing’s lost. Check there’s space, then try again.')}
                </Note>
              )}
              <Btn icon={Download} notReady={!k} onClick={() => k && go('saved')}>
                {st === 'failed' ? t('Try again') : act}
              </Btn>
            </>
          }
        >
          <p className="q">
            {t(
              'One row for each agreed result: date, both teams, every set. It opens in any spreadsheet. It’s a copy, not a backup, so it can’t be loaded back in.',
            )}
          </p>
          <div
            data-wide-ok
            style={{
              overflowX: 'auto',
              borderRadius: 14,
              background: 'var(--well)',
              padding: '4px 12px',
            }}
          >
            <table className="nx-tab" style={{ fontSize: 14 }}>
              <thead>
                <tr>
                  {heads.map((h) => (
                    <th key={h} style={{ textAlign: 'left', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, i) => (
                      <td
                        key={i}
                        style={{ textAlign: 'left', whiteSpace: 'nowrap', height: 38, paddingRight: 14 }}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Group title={t('Which results?')}>
            <Rows bare>
              {PERIODS.map(([q, l]) => (
                <Row
                  key={q}
                  title={t(l)}
                  note={within(q).length ? t('{0} results', within(q).length) : t('Nothing played yet')}
                  end={p === q ? <Check size={22} strokeWidth={3} /> : undefined}
                  onClick={() => setP(q)}
                />
              ))}
            </Rows>
          </Group>
        </Sheet>
      }
    />
  )
}

/* ---------- A PERSON. Their colour, their coin, their phrase. If it isn't you, it opens with the only number you came for. */
const CourtLines = ({ o = 0.16 }: { o?: number }) => (
  <svg
    viewBox="0 0 360 240"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      color: '#0c1240',
      opacity: o,
    }}
  >
    <g fill="none" stroke="currentColor" strokeWidth="5">
      <path d="M-30 268 96 -20M396 262 244 -20M-20 168H380M24 66H336M174 -20 190 270" />
    </g>
  </svg>
)
function Card({ who, gs, fs, children }: { who: Name; gs: M[]; fs: Line[][]; children?: ReactNode }) {
  const t = useT(),
    { s, ts } = useApp(),
    r = rec(gs, who),
    line = fs.at(-1),
    k = line ? line.findIndex((x) => x.who === who) + 1 : 0,
    big = s === 'phone' ? 124 : 150,
    len = n(who).length,
    few = r.p > 0 && r.p < 5,
    f: [string, string][] = r.p
      ? [
          [few ? '–' : nth(k), few ? t('needs five') : t('in the league')],
          [pc(r.rate) + '%', t('won')],
          [`${r.w}–${r.l}`, t('won and lost')],
        ]
      : []
  return (
    <section
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 30,
        background: PEOPLE[who].colour,
        color: '#0c1240',
        padding: '18px 18px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <CourtLines />
      <div className="row" style={{ position: 'relative', alignItems: 'flex-end', gap: 12 }}>
        <div className="grow col" style={{ gap: 12, alignItems: 'flex-start' }}>
          <h1
            className="num"
            style={{
              fontSize: Math.min(big * 0.92, (s === 'phone' ? 330 : 370) / Math.max(3, len)),
              lineHeight: 0.98,
              color: 'inherit',
            }}
          >
            {n(who)}
          </h1>
          <b className="small" style={{ marginTop: -6 }}>
            {FULL[who]}
          </b>
          <span
            style={{
              background: '#0c1240',
              color: PEOPLE[who].colour,
              borderRadius: '14px 14px 14px 4px',
              padding: '7px 13px 8px',
              font: `700 ${17 * Math.min(1.3, ts)}px/1.2 'DM Sans'`,
              rotate: '-2deg',
            }}
          >
            {PEOPLE[who].phrase}
          </span>
        </div>
        <Coin who={who} size={big} style={{ boxShadow: '0 0 0 5px #0c1240' }} ring={false} />
      </div>
      {f.length > 0 && (
        <div className="grid3" style={{ position: 'relative' }}>
          {f.map(([v, l]) => (
            <div key={l} className="col" style={{ gap: 2 }}>
              <span className="num" style={{ fontSize: s === 'phone' ? 34 : 40, color: 'inherit' }}>
                {v}
              </span>
              <b style={{ fontSize: 14 * Math.min(1.3, ts) }}>{l}</b>
            </div>
          ))}
        </div>
      )}
      {children && <div style={{ position: 'relative' }}>{children}</div>}
    </section>
  )
}
/** Form on a coloured card sits on its own dark strip, so a lime W never disappears into a lime card. */
const Strip = ({ of }: { of: (0 | 1)[] }) => (
  <span style={{ display: 'inline-flex', background: '#0c1240', padding: 6, borderRadius: 12 }}>
    <Form of={of} />
  </span>
)
/** A square for every match since March. Shape says it as well as colour. */
function Turnout({ who, gs }: { who: Name; gs: M[] }) {
  const t = useT(),
    me = who === ME,
    kind = (m: M) => {
      const s = side(m, who)
      return s >= 0 ? (m.win === s ? 'w' : 'l') : m.rest.includes(who) ? 'r' : 'a'
    },
    ks = gs.map(kind),
    c = (k: string) => ks.filter((x) => x === k).length,
    last = [...gs].reverse().find((m) => m.rest.includes(who)),
    mark: Record<string, CSSProperties> = {
      w: { background: 'var(--lime)' },
      l: { background: 'var(--loss)', transform: 'scaleY(.5)', transformOrigin: 'bottom' },
      r: { boxShadow: 'inset 0 0 0 2.5px var(--on-2)', borderRadius: '50%' },
      a: { background: 'var(--line)', transform: 'scale(.3)', borderRadius: '50%' },
    }
  const key: [string, string][] = [
    ['w', t('{0} won', c('w'))],
    ['l', t('{0} lost', c('l'))],
    ['r', t('{0} sat out, by the rota', c('r'))],
    ['a', t('{0} couldn’t make it', c('a'))],
  ]
  return (
    <Panel>
      <div className="row between">
        <b>{t('Every match in this period')}</b>
        <span className="small q">{t('{0} in all', gs.length)}</span>
      </div>
      <div
        role="img"
        aria-label={key.map((x) => x[1]).join(', ')}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(16,1fr)', gap: 4 }}
      >
        {ks.map((k, i) => (
          <i key={i} style={{ aspectRatio: '1', borderRadius: 4, ...mark[k] }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '7px 12px' }}>
        {key.map(([k, l]) => (
          <span key={k} className="row g8 small">
            <i style={{ width: 15, height: 15, flex: 'none', borderRadius: 4, ...mark[k] }} />
            {l}
          </span>
        ))}
      </div>
      {last && (
        <p className="small q">
          {t('Last sat out on {0}. {1} hours booked on court.', date(last.day), (c('w') + c('l')) * 1.5)}
        </p>
      )}
    </Panel>
  )
}
/** What sort of win, what sort of loss. Every row opens the scorecards behind it. */
function Scorelines({ who, gs, open: o0 }: { who: Name; gs: M[]; open?: string }) {
  const t = useT(),
    r = rec(gs, who),
    [open, set] = useState<string | null>(o0 ?? null),
    sd = (m: M) => side(m, who) as 0 | 1,
    first = (m: M) => m.sets[0][sd(m)] > m.sets[0][1 - sd(m)],
    won = (m: M) => m.win === sd(m),
    six = (m: M, y: boolean) => m.sets.some((x) => (y ? x[1 - sd(m)] : x[sd(m)]) === 0),
    xs: [string, string, string, M[]][] = [
      [
        'clean',
        t('Won in straight sets'),
        String(r.clean),
        r.games.filter((m) => won(m) && m.sets.length === 2),
      ],
      [
        'keep',
        t('Won the first set, won the match'),
        t('{0} of {1}', ...r.keep),
        r.games.filter((m) => first(m) && won(m)),
      ],
      [
        'back',
        t('Lost the first set, won anyway'),
        t('{0} of {1}', ...r.chase),
        r.games.filter((m) => !first(m) && won(m)),
      ],
      [
        'dec',
        t('Deciding sets won'),
        t('{0} of {1}', ...r.dec),
        r.games.filter((m) => m.sets.length === 3),
      ],
      ['tie', t('Tie-breaks won'), t('{0} of {1}', ...r.ties), r.games.filter((m) => ties(m) > 0)],
      ['bake', t('6–0 sets handed out'), String(r.six[0]), r.games.filter((m) => six(m, true))],
      ['toast', t('6–0 sets received'), String(r.six[1]), r.games.filter((m) => six(m, false))],
    ]
  return (
    <>
      <Panel>
        <div className="grid3">
          <Stat size="sm" label={t('Sets')} value={`${r.sf}–${r.sa}`} />
          <Stat size="sm" label={t('Games')} value={`${r.gf}–${r.ga}`} />
          <Stat
            size="sm"
            label={t('Worst run')}
            value={r.worst}
            unit={r.worst === 1 ? t('loss') : t('losses')}
          />
        </div>
      </Panel>
      <Rows>
        {xs.map(([id, l, v, ms]) => (
          <div key={id}>
            <Row
              title={l}
              end={
                <span className="row g8">
                  <span className="num sm" style={{ whiteSpace: 'nowrap' }}>
                    {v}
                  </span>
                  {ms.length > 0 && (
                    <ChevronDown size={20} style={{ rotate: open === id ? '180deg' : undefined }} />
                  )}
                </span>
              }
              onClick={ms.length ? () => set(open === id ? null : id) : undefined}
            />
            {open === id && (
              <div style={{ padding: '0 16px 10px' }}>
                <Games list={ms} a={who} first={2} />
              </div>
            )}
          </div>
        ))}
      </Rows>
    </>
  )
}
function Circle({ who, gs, how: h0 = 'with' }: { who: Name; gs: M[]; how?: 'with' | 'against' }) {
  const t = useT(),
    { s, go } = useApp(),
    [how, set] = useState(h0),
    xs = SQUAD.filter((b) => b !== who)
      .map((b) => ({ b, r: rec(gs, who, b, how) }))
      .filter((x) => x.r.p)
      .sort(
        (x, y) =>
          +(y.r.p >= 3) - +(x.r.p >= 3) ||
          (how === 'with' ? y.r.pct - x.r.pct : x.r.pct - y.r.pct) ||
          y.r.p - x.r.p,
      ),
    top = xs[0]
  if (!top) return null
  return (
    <div className="col">
      <Seg
        value={how}
        set={(v) => set(v as any)}
        label={t('Partners or rivals')}
        items={[
          ['with', t('Same side')],
          ['against', t('Other side')],
        ]}
      />
      <button
        type="button"
        className="nx-tile"
        onClick={() => go(how === 'with' ? 'stats/pair' : 'stats/rivals', { a: who, b: top.b })}
      >
        <span className="row" style={{ gap: 14 }}>
          <Coin who={top.b} size={76} />
          <span className="grow col g4">
            <b className="small q">{how === 'with' ? t('Best with') : t('Hates seeing')}</b>
            <span className="title" style={{ fontSize: 32 }}>
              {You(top.b, t)}
            </span>
            <span>{t('{0} wins from {1}', top.r.w, top.r.p)}</span>
          </span>
          <span className="num md">{top.r.pct}%</span>
        </span>
      </button>
      <Rows>
        {xs.slice(1, s === 'phone' ? 7 : 5).map(({ b, r }) => (
          <Row
            key={b}
            to={how === 'with' ? 'stats/pair' : 'stats/rivals'}
            params={{ a: who, b }}
            lead={<Coin who={b} size={34} />}
            title={You(b, t)}
            note={r.p < 3 ? t('Only {0} matches', r.p) : t('{0} wins from {1}', r.w, r.p)}
            end={<span className="num sm">{r.pct}%</span>}
          />
        ))}
      </Rows>
    </div>
  )
}
const Shelf = ({ who }: { who: Name }) => {
  const t = useT(),
    { go } = useApp(),
    got3 = LIST.filter((b) => have(who, b).day)
      .sort((a, b) => have(who, b).day!.localeCompare(have(who, a).day!))
      .slice(0, 4),
    next = LIST.filter((b) => !have(who, b).day && have(who, b).now).sort(
      (a, b) => have(who, b).now / b.goal - have(who, a).now / a.goal,
    )[0]
  return (
    <button type="button" className="nx-tile" onClick={() => go('badges', { who })}>
      <span className="row between" style={{ width: '100%' }}>
        <b className="h">{t('{0} of 70 badges', count(who))}</b>
        <ChevronRight size={20} />
      </span>
      <span
        className="row"
        style={{ gap: 8, justifyContent: 'space-between', width: '100%', padding: '4px 0' }}
      >
        {got3.map((b) => (
          <Med key={b.id} id={b.id} size={58} />
        ))}
        {next && <Med id={next.id} size={58} off={have(who, next).now / next.goal} />}
      </span>
      <span className="small q">
        {t(
          'Latest: {0}. Closest: {1}, {2} of {3}.',
          got3[0].name,
          next.name,
          have(who, next).now,
          next.goal,
        )}
      </span>
    </button>
  )
}
/** You and them, before anything else. */
function Versus({ who, gs }: { who: Name; gs: M[] }) {
  const t = useT(),
    v = rec(gs, ME, who, 'against'),
    w = rec(gs, ME, who),
    last = v.games.at(-1)
  return (
    <Panel>
      <h2 className="title" style={{ fontSize: 32 }}>
        {!v.p
          ? t('You’ve never faced {0}.', n(who))
          : v.w > v.l
            ? t('You lead {0}–{1}.', v.w, v.l)
            : v.w < v.l
              ? t('{0} leads {1}–{2}.', n(who), v.l, v.w)
              : t('{0}–{1}. Dead level.', v.w, v.l)}
      </h2>
      {v.p > 0 && (
        <span className="row g8">
          <Coin who={ME} size={34} />
          <span className="grow" style={{ display: 'flex', gap: 3, height: 16 }} aria-hidden="true">
            {v.form.map((x, i) => (
              <i key={i} style={{ flex: 1, borderRadius: 4, background: PEOPLE[x ? ME : who].colour }} />
            ))}
          </span>
          <Coin who={who} size={34} />
        </span>
      )}
      <p className="small q">
        {last
          ? t(
              '{0} meetings, oldest first. {1} the last, on {2}. Together you’ve won {3} of {4}.',
              v.p,
              v.form.at(-1) ? t('You won') : t('{0} won', n(who)),
              date(last.day),
              w.w,
              w.p,
            )
          : t('Together you’ve won {0} of {1}.', w.w, w.p)}
      </p>
      <div className="row g8">
        <Btn soft size="sm" style={{ flex: 1 }} to="stats/rivals" params={{ a: ME, b: who }}>
          {t('Against {0}', n(who))}
        </Btn>
        <Btn soft size="sm" style={{ flex: 1 }} to="stats/pair" params={{ a: ME, b: who }}>
          {t('With {0}', n(who))}
        </Btn>
      </div>
    </Panel>
  )
}
const Next = ({ who }: { who: Name }) => {
  const t = useT(),
    { go } = useApp(),
    play = NIGHT.four.includes(who),
    out = NIGHT.rest === who,
    tm = NIGHT.teams.find((x) => x.includes(who))
  return (
    <button type="button" className={cx('nx-tile', play && 'panel lime')} onClick={() => go('match')}>
      <b className="small">{t('Thu 7 Jan, 19:00')}</b>
      <span className="title" style={{ fontSize: 26 }}>
        {play
          ? t('With {0}', n(tm!.find((x) => x !== who)!))
          : out
            ? t('Sitting out')
            : t('Not in on Thursday')}
      </span>
      <span className="small">
        {play
          ? t('Riverside Padel, Court 2')
          : out
            ? t('It was {0} turn.', who === ME ? t('your') : t('their'))
            : t('Nothing booked for them yet')}
      </span>
    </button>
  )
}
type Tab = 'form' | 'people' | 'scores' | 'badges'
function Player({
  who: w0 = 'jay',
  tab: t0 = 'form',
  p: p0 = 'all',
  open,
  how,
  menu,
}: {
  who?: Name
  tab?: Tab
  p?: Period
  open?: string
  how?: 'with' | 'against'
  menu?: boolean
}) {
  const t = useT(),
    { s, p: os } = useApp(),
    [who, pick] = useState<Name>(w0),
    [tab, set] = useState<Tab>(t0),
    [p, setP] = useState<Period>(p0),
    [pp, openP] = useState(false),
    gs = useMemo(() => within(p), [p]),
    fs = useMemo(() => (p === 'all' ? WHOLE : frames(gs)), [gs, p]),
    me = who === ME,
    isNew = !SQUAD.includes(who),
    r = rec(gs, who),
    phone = s === 'phone',
    head = r.best ? (
      <Panel>
        <div className="grid3">
          <Stat
            size="sm"
            label={t('Best run')}
            value={r.best}
            unit={r.best === 1 ? t('win') : t('wins')}
          />
          <Stat size="sm" label={t('Matches top')} value={placeStory(fs, who).first} />
          <Stat size="sm" label={t('Hours booked')} value={r.p * 1.5} />
        </div>
        <hr className="hr" />
        <Trend key={who + p} who={who} gs={gs} />
      </Panel>
    ) : null
  const recent = (
      <Group title={t('Lately')}>
        <Panel>
          <Games key={who + p} list={r.games} a={who} first={phone ? 2 : 3} />
        </Panel>
      </Group>
    ),
    foot = me ? (
      <Text to="account/profile">{t('Edit your photo, name and phrases')}</Text>
    ) : (
      <Text to="squad/safety" params={{ who }}>
        {t('Block or report {0}', n(who))}
      </Text>
    )
  const items = [
    {
      icon: Share2,
      text: me ? t('Share your card') : t('Share {0}’s card', n(who)),
      to: 'stats/share#player',
    },
    me
      ? { icon: Pencil, text: t('Edit your card'), to: 'account/profile' }
      : { icon: Shield, text: t('Block or report'), to: 'squad/safety' },
  ]
  const over = menu ? (
    os === 'android' && phone ? (
      <Sheet title={n(who)} lead={<Coin who={who} size={36} />}>
        <Rows bare>
          {items.map((x) => (
            <Row key={x.to} icon={x.icon} title={x.text} to={x.to} />
          ))}
        </Rows>
      </Sheet>
    ) : (
      <Menu
        style={{ right: 'var(--pad)', top: phone ? 112 : 66, transformOrigin: 'top right' }}
        items={items}
      />
    )
  ) : pp ? (
    <PeriodPick p={p} set={setP} close={() => openP(false)} />
  ) : undefined
  const firsts = (
    <Group title={t('First ones up')}>
      <Rows>
        {[
          ['played-1', t('First serve'), t('Play your first match')],
          ['won-1', t('Off the mark'), t('Win a match')],
          ['played-10', t('The regular'), t('Play ten matches')],
        ].map(([id, a, b]) => (
          <Row key={id} lead={<Med id={id} size={48} off={0} />} title={a} note={b} />
        ))}
      </Rows>
    </Group>
  )
  const none = !isNew && !r.p && <Nothing p={p} set={setP} who={me ? t('You') : n(who)} />,
    fresh = isNew && (
      <>
        <Panel>
          <h2 className="title" style={{ fontSize: 32 }}>
            {t('No history. No excuses.')}
          </h2>
          <p className="q">
            {t(
              '{0} joined this week. Form, partners and badges start with the first agreed result, and a league place after five.',
              n(who),
            )}
          </p>
          <Btn to="poll/new">{t('Find a night for {0}', n(who))}</Btn>
        </Panel>
        {s !== 'wide' && firsts}
        {foot}
      </>
    )
  const bar = (
    <>
      <IconBtn icon={Share2} label={t('Share')} to="stats/share#player" />
      <IconBtn icon={Ellipsis} label={t('More')} to="player#menu" />
    </>
  )
  if (phone)
    return (
      <Page sky="violet" tab="stats" back title={me ? t('You') : n(who)} actions={bar} over={over}>
        <Style />
        <Card who={who} gs={gs} fs={fs}>
          {!isNew && r.p > 0 && (
            <div className="row between">
              <Strip of={r.form} />
              <button
                type="button"
                onClick={() => openP(true)}
                className="row g4"
                style={{ fontWeight: 700, minHeight: 40 }}
              >
                {t(PERIODS.find(([k]) => k === p)![1])}
                <ChevronDown size={18} strokeWidth={2.6} />
              </button>
            </div>
          )}
        </Card>
        {fresh || none || (
          <>
            {!me && <Versus who={who} gs={gs} />}
            <Seg
              value={tab}
              set={(v) => set(v as Tab)}
              label={t('Show')}
              items={[
                ['form', t('Form')],
                ['people', t('People')],
                ['scores', t('Scores')],
                ['badges', t('Badges')],
              ]}
            />
            {tab === 'form' ? (
              <>
                {head}
                <Next who={who} />
                <Turnout who={who} gs={gs} />
                {recent}
              </>
            ) : tab === 'people' ? (
              <Circle who={who} gs={gs} how={how} />
            ) : tab === 'scores' ? (
              <Scorelines who={who} gs={gs} open={open} />
            ) : (
              <>
                <Shelf who={who} />
                <Btn soft to="badges" params={{ who }}>
                  {me ? t('See your whole wall') : t('See {0}’s whole wall', n(who))}
                </Btn>
              </>
            )}
            {foot}
          </>
        )}
      </Page>
    )
  const people = (
    <div className="nx-people" role="group" aria-label={t('Pick somebody')}>
      {WHOLE.at(-1)!.map((l, i) => (
        <button
          type="button"
          key={l.who}
          aria-pressed={who === l.who}
          onClick={() => pick(l.who)}
          style={who === l.who ? { background: PEOPLE[l.who].colour } : undefined}
        >
          <span className="num" style={{ width: 16, fontSize: 18 }}>
            {i + 1}
          </span>
          <Coin who={l.who} size={38} />
          <b className="grow cut">{You(l.who, t)}</b>
          {s === 'wide' && (
            <span className="num" style={{ fontSize: 18 }}>
              {Math.round(l.rate)}%
            </span>
          )}
        </button>
      ))}
    </div>
  )
  const cols = s === 'wide' ? '244px minmax(0,1.12fr) minmax(0,1fr)' : '168px minmax(0,1fr)'
  const left = (
    <div className="col">
      <Card who={who} gs={gs} fs={fs}>
        {r.p > 0 && <Strip of={r.form} />}
      </Card>
      {fresh || none || (
        <>
          {!me && <Versus who={who} gs={gs} />}
          {head}
          <div className="grid2">
            <Next who={who} />
            <button type="button" className="nx-tile" onClick={() => openP(true)}>
              <b className="small q">{t('Counting')}</b>
              <span className="title" style={{ fontSize: 26 }}>
                {t(PERIODS.find(([k]) => k === p)![1])}
              </span>
              <span className="small q">{t('{0} matches. Change it', r.p)}</span>
            </button>
          </div>
        </>
      )}
    </div>
  )
  const right = fresh ? (
      s === 'wide' && <div className="col">{firsts}</div>
    ) : none ? (
      <div className="col">
        <Shelf who={who} />
      </div>
    ) : (
      <div className="col">
        <Circle key={who} who={who} gs={gs} how={how} />
        <Turnout who={who} gs={gs} />
        <Shelf who={who} />
      </div>
    ),
    low = !fresh && !none
  return (
    <Page sky="violet" tab="stats" back title={t('Players')} actions={bar} over={over}>
      <Style />
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: cols, alignItems: 'start' }}>
        {people}
        {s === 'wide' ? (
          <>
            {left}
            {right || <span />}
          </>
        ) : (
          <div className="col">
            {left}
            {right}
          </div>
        )}
      </div>
      {low && (
        <div className="cols">
          <div className="col">
            <Group title={me ? t('How you finish') : t('How they finish')}>
              <Scorelines who={who} gs={gs} open={open} />
            </Group>
          </div>
          <div className="col">
            {recent}
            {foot}
          </div>
        </div>
      )}
    </Page>
  )
}

/* ---------- THE WALL. Every medal, by family. The ones you haven't got are outlines filling up, never gold. */
const PIN = 'nemesis-15'
const near = (w: Name) =>
  LIST.filter((b) => !have(w, b).day).sort(
    (a, b) => have(w, b).now / b.goal - have(w, a).now / a.goal || a.goal - b.goal,
  )
const Pip = ({ b }: { b: B }) => {
  const t = useT(),
    r = rare(b)
  return (
    <span className="row g8">
      <span className="row" style={{ gap: 3 }} aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <i
            key={i}
            style={{
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: i <= r.k ? r.colour : 'var(--line)',
            }}
          />
        ))}
      </span>
      <b className="small">{t(r.name)}</b>
    </span>
  )
}
const todo = (b: B, w: Name, t: any) => {
  const g = have(w, b),
    k = b.goal - g.now
  if (b.id === PIN && w === ME) return t('Beat Liv once more.')
  if (b.id === 'decidersRun-4' && w === ME)
    return t('Win one more deciding set, without losing one first.')
  return b.goal === 1 ? t('Just the once will do.') : t('{0} to go.', k)
}
function Detail({
  b,
  who,
  pin,
  setPin,
}: {
  b: B
  who: Name
  pin: string | null
  setPin: (id: string | null) => void
}) {
  const t = useT(),
    { go } = useApp(),
    g = have(who, b),
    h = holders(b).sort((x, y) => have(x, b).day!.localeCompare(have(y, b).day!)),
    me = who === ME,
    fam = FAMS.find((f) => f[0] === b.fam)![1],
    m = g.day && ALL.find((x) => x.day === g.day && side(x, who) >= 0)
  return (
    <div className="col g16">
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 12 }}>
        <Med
          key={b.id}
          id={b.id}
          size={168}
          off={g.day ? undefined : g.now / g.goal}
          className="nx-pop"
        />
        <div className="col g4">
          <h2 className="title" style={{ fontSize: 42 }}>
            {b.name}
          </h2>
          <p>{b.rule}</p>
        </div>
      </div>
      {g.day ? (
        <div className="row between">
          <b>{me ? t('Yours since {0}', date(g.day)) : t('{0}’s since {1}', n(who), date(g.day))}</b>
          <span className="small q">{t(fam)}</span>
        </div>
      ) : (
        <div className="col g8">
          <div className="row between">
            <span className="row g8" style={{ alignItems: 'baseline' }}>
              <span className="num md">{g.now.toLocaleString('en-GB')}</span>
              <b>{t('of {0}', g.goal.toLocaleString('en-GB'))}</b>
            </span>
            <span className="small q">{t(fam)}</span>
          </div>
          <Meter value={(100 * g.now) / g.goal} h={12} />
          <p className="q">
            {todo(b, who, t)}
            {g.best > g.now && ` ${t('Best so far, {0}.', g.best)}`}
          </p>
        </div>
      )}
      <hr className="hr" />
      <div className="row between">
        <Pip b={b} />
        {h.length > 0 && <Coins who={h.slice(0, 5)} size={30} />}
      </div>
      {h.length > 0 ? (
        <p className="small q">
          {t('{0} first, on {1}.', You(h[0], t), date(have(h[0], b).day!))}
          {h.length > 1 &&
            ` ${t(
              'Then {0}.',
              h
                .slice(1)
                .map((x) => (x === ME ? t('you') : n(x)))
                .join(', '),
            )}`}
        </p>
      ) : (
        <p className="small q">{t('Nobody’s earned this one. Somebody will be unbearable.')}</p>
      )}
      {g.day ? (
        <div className="col g8">
          {m && (
            <Panel tint style={{ padding: '2px 14px' }}>
              <Played m={m} a={who} />
            </Panel>
          )}
          {me && (
            <Btn icon={Share2} to="stats/share#badge">
              {t('Show it off')}
            </Btn>
          )}
        </div>
      ) : me ? (
        pin === b.id ? (
          <Btn soft icon={PinOff} onClick={() => setPin(null)}>
            {t('Stop chasing it')}
          </Btn>
        ) : (
          <Btn icon={Pin} onClick={() => setPin(b.id)}>
            {t('Chase this one')}
          </Btn>
        )
      ) : (
        <Text onClick={() => go('badge', { id: b.id, who: ME })}>{t('See how close you are')}</Text>
      )}
    </div>
  )
}
type Wall = {
  who?: Name
  show?: 'all' | 'got' | 'want'
  fam?: Fam | 'all'
  id?: string
  sheet?: boolean
  pinned?: string | null
  toast?: boolean
}
function Badges({
  who: w0 = ME,
  show: s0 = 'all',
  fam: f0 = 'all',
  id: i0,
  sheet,
  pinned = PIN,
  toast,
}: Wall) {
  const t = useT(),
    { s, go } = useApp(),
    [who, pick] = useState<Name>(w0),
    [show, setS] = useState(s0),
    [fam, setF] = useState<Fam | 'all'>(f0),
    [pin, setPin] = useState<string | null>(pinned),
    [sel, setSel] = useState<string | null>(sheet ? (i0 ?? PIN) : null),
    me = who === ME,
    c = count(who),
    phone = s === 'phone',
    want = near(who),
    hero = byId(me && pin ? pin : want[0].id),
    hg = have(who, hero),
    cur = byId(sel ?? i0 ?? hero.id)
  const fams = FAMS.filter(([f]) => fam === 'all' || f === fam).map(([f, name]) => ({
      f,
      name,
      all: LIST.filter((b) => b.fam === f),
      xs: LIST.filter(
        (b) => b.fam === f && (show === 'all' || (show === 'got') === !!have(who, b).day),
      ).sort(
        (a, b) =>
          +!!have(who, b).day - +!!have(who, a).day ||
          (have(who, a).day
            ? holders(a).length - holders(b).length
            : have(who, b).now / b.goal - have(who, a).now / a.goal),
      ),
    })),
    none = fams.every((f) => !f.xs.length)
  const press = (b: B) => setSel(b.id),
    kind = [...LIST].reduce(
      (a, b) => {
        if (have(who, b).day) a[rare(b).name] = (a[rare(b).name] ?? 0) + 1
        return a
      },
      {} as Record<string, number>,
    )
  const target = (
    <button type="button" className="nx-tile" onClick={() => press(hero)} style={{ width: '100%' }}>
      <span className="row" style={{ gap: 16 }}>
        <Med id={hero.id} size={phone ? 92 : 108} off={hg.now / hg.goal} />
        <span className="grow col g4">
          <b className="small q">
            {me && pin ? t('You’re chasing') : me ? t('Closest to you') : t('Closest for {0}', n(who))}
          </b>
          <span className="title" style={{ fontSize: 30 }}>
            {hero.name}
          </span>
          <span>{todo(hero, who, t)}</span>
          <b className="small tab">{t('{0} of {1}', hg.now, hg.goal)}</b>
        </span>
      </span>
    </button>
  )
  const wall = (
    <>
      {none && (
        <Panel>
          <b className="h">
            {show === 'want' ? t('Nothing left in this family') : t('None of these yet')}
          </b>
          <p className="q">
            {show === 'want'
              ? t('All of them earned. Pick another family.')
              : t('Everybody starts with an empty wall.')}
          </p>
          <Btn
            soft
            onClick={() => {
              setS('all')
              setF('all')
            }}
          >
            {t('Show all 70')}
          </Btn>
        </Panel>
      )}
      {fams
        .filter((f) => f.xs.length)
        .map(({ f, name, all, xs }) => (
          <section key={f} className="col" style={{ gap: 14 }}>
            <div className="row between" style={{ padding: '0 4px' }}>
              <h2 className="title" style={{ fontSize: 27 }}>
                {t(name)}
              </h2>
              <b className="small">
                {t('{0} of {1}', all.filter((b) => have(who, b).day).length, all.length)}
              </b>
            </div>
            <Panel style={{ padding: '18px 10px 14px' }}>
              <div
                className="nx-shelf"
                style={{ gridTemplateColumns: `repeat(auto-fill,minmax(${phone ? 96 : 92}px,1fr))` }}
              >
                {xs.map((b) => {
                  const g = have(who, b)
                  return (
                    <button
                      type="button"
                      key={b.id}
                      className="nx-badge"
                      aria-pressed={!phone && cur.id === b.id}
                      onClick={() => press(b)}
                      aria-label={
                        g.day
                          ? t('{0}. Earned {1}. {2}', b.name, date(g.day), t(rare(b).name))
                          : t('{0}. {1} of {2}', b.name, g.now, g.goal)
                      }
                    >
                      <Med
                        id={b.id}
                        size={phone ? 68 : 66}
                        off={g.day ? undefined : g.now / g.goal}
                        pips
                      />
                      <span style={{ color: g.day ? 'var(--on)' : 'var(--on-2)' }}>
                        {b.name}
                        {!g.day && (
                          <span className="tab" style={{ display: 'block', fontWeight: 600 }}>
                            {g.now} / {g.goal.toLocaleString('en-GB')}
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Panel>
          </section>
        ))}
    </>
  )
  const legend = (
    <Panel>
      <b>{t('How rare')}</b>
      <div className="col g8">
        {RARE.map((r) => (
          <div className="row between" key={r.name}>
            <span className="row g8">
              <span className="row" style={{ gap: 3 }} aria-hidden="true">
                {[1, 2, 3, 4].map((i) => (
                  <i
                    key={i}
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      background: i <= r.k ? r.colour : 'var(--line)',
                    }}
                  />
                ))}
              </span>
              {t(r.name)}
            </span>
            <b className="small q">
              {r.k === 4
                ? t('{0} left to be first', LIST.filter((b) => !holders(b).length).length)
                : me
                  ? t('you have {0}', kind[r.name] ?? 0)
                  : t('{0} earned', kind[r.name] ?? 0)}
            </b>
          </div>
        ))}
      </div>
      <p className="small q">{t('Badges count agreed results from every season.')}</p>
    </Panel>
  )
  const over =
    toast && !sel ? (
      <Toast act={t('Undo')} onClick={() => setPin(PIN)}>
        {t('{0} is on your Home now', byId(pin!).name)}
      </Toast>
    ) : sel && phone ? (
      <Shut on={() => setSel(null)}>
        <Sheet>{<Detail b={byId(sel)} who={who} pin={pin} setPin={setPin} />}</Sheet>
      </Shut>
    ) : undefined
  return (
    <Page
      sky="violet"
      tab="stats"
      back
      title={me ? t('Badges') : t('{0}’s badges', n(who))}
      actions={<IconBtn icon={Share2} label={t('Share')} to="stats/share#badge" />}
      over={over}
    >
      <Style />
      <div className="col g8">
        <h1 className="scene">
          {me ? t('{0} down. {1} to go.', c, 70 - c) : t('{0} has {1} of 70.', n(who), c)}
        </h1>
        <Faces
          value={who}
          set={(w) => {
            pick(w)
            setSel(null)
          }}
          size={40}
        />
      </div>
      {phone ? (
        <>
          {target}
          <div className="col g8">
            <Seg
              value={show}
              set={(v) => setS(v as any)}
              label={t('Show')}
              items={[
                ['all', t('All')],
                ['got', t('Earned')],
                ['want', t('To get')],
              ]}
            />
            <div className="chips" role="group" aria-label={t('Family')}>
              <Chip on={fam === 'all'} onClick={() => setF('all')}>
                {t('Every family')}
              </Chip>
              {FAMS.map(([f, name]) => (
                <Chip key={f} on={fam === f} onClick={() => setF(f)}>
                  {t(name)}
                </Chip>
              ))}
            </div>
          </div>
          {wall}
          {legend}
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gap: 16,
            gridTemplateColumns: s === 'wide' ? 'minmax(0,1fr) 380px' : 'minmax(0,1fr) 330px',
            alignItems: 'start',
          }}
        >
          <div className="col g16">
            <div className="col g8">
              <Seg
                fit
                value={show}
                set={(v) => setS(v as any)}
                label={t('Show')}
                items={[
                  ['all', t('All')],
                  ['got', t('Earned')],
                  ['want', t('To get')],
                ]}
              />
              <div className="chips" role="group" aria-label={t('Family')}>
                <Chip on={fam === 'all'} onClick={() => setF('all')}>
                  {t('Every family')}
                </Chip>
                {FAMS.map(([f, name]) => (
                  <Chip key={f} on={fam === f} onClick={() => setF(f)}>
                    {t(name)}
                  </Chip>
                ))}
              </div>
            </div>
            {wall}
          </div>
          <div className="col" style={{ position: 'sticky', top: 0 }}>
            <Panel style={{ padding: 20 }}>
              <Detail b={cur} who={who} pin={pin} setPin={setPin} />
            </Panel>
            {legend}
          </div>
        </div>
      )}
    </Page>
  )
}
/** The moment. It comes after the score has had its own screen, and it goes by itself after six seconds unless you touch it. */
function Earned({ more }: { more?: number }) {
  const t = useT(),
    { s, still } = useApp(),
    b = byId('decidersRun-4'),
    size = s === 'phone' ? 236 : s === 'wide' ? 380 : 340,
    others = holders(b),
    acts = (
      <div className="col g8" style={{ width: '100%', maxWidth: s === 'phone' ? undefined : 420 }}>
        <Btn size="lg" to="badges">
          {more ? t('See the other {0}', more) : t('Put it on the wall')}
        </Btn>
        <Btn soft icon={Share2} to="stats/share#badge">
          {t('Show it off')}
        </Btn>
      </div>
    )
  return (
    <Page
      sky="violet"
      keep
      nav={false}
      close
      title=""
      actions={<IconBtn icon={VolumeX} label={t('Sound off')} />}
      dock={s === 'phone' ? acts : undefined}
    >
      <Style />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: s === 'wide' ? '1fr 1fr' : '1fr',
          gap: 20,
          alignItems: 'center',
          justifyItems: 'center',
          textAlign: s === 'wide' ? 'left' : 'center',
          minHeight: s === 'phone' ? undefined : '78%',
          alignContent: 'center',
          marginBlock: s === 'phone' ? undefined : 'auto',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: size * 1.5,
            height: size * (s === 'phone' ? 1.42 : 1.5),
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <svg
            viewBox="-100 -100 200 200"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              animation: still ? undefined : 'nxspin 60s linear infinite reverse',
            }}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <path
                key={i}
                d="M0 0 -9 -99 9 -99z"
                transform={`rotate(${i * 22.5})`}
                fill="#0c1240"
                opacity={i % 2 ? 0.14 : 0.26}
              />
            ))}
          </svg>
          <Med
            id={b.id}
            size={size}
            style={{ animation: 'nxcoin .9s cubic-bezier(.3,1.2,.4,1) both' }}
          />
        </div>
        <div className="col" style={{ alignItems: s === 'wide' ? 'flex-start' : 'center', gap: 12 }}>
          <h1 className="shout" style={{ fontSize: s === 'phone' ? 84 : 128, color: 'var(--lime)' }}>
            {b.name}
          </h1>
          <p className="lead">
            {t('Four deciding sets, four wins, nothing in between. Thursday’s 7–5 finished it.')}
          </p>
          <p className="row g8" style={{ textAlign: 'left' }}>
            {others.length ? (
              <>
                <Coins who={others.slice(0, 4)} size={30} on="#6a3be8" />
                <b>
                  {others.length === 1
                    ? t('{0} has it too.', n(others[0]))
                    : t('{0} of the others have it.', others.length)}
                </b>
              </>
            ) : (
              <b>{t('Nobody else has it. Do with that what you will.')}</b>
            )}
          </p>
          {more && <p className="small">{t('And {0} more from Thursday.', more)}</p>}
          {s !== 'phone' && acts}
        </div>
      </div>
    </Page>
  )
}

/* ---------- WRAPPED. One fact, one sky, one picture made of the real matches. It behaves like every story you've ever tapped through. */
const NIGHTC = '#0c1240',
  CHALKC = '#f5f6ff',
  LIMEC = '#d8ff3e'
type Frame = {
  id: string
  bg: string
  dark?: boolean
  big?: string
  h: string
  sub: string
  art: ReactNode
  low?: boolean
  grow?: boolean
  say: string
}
type Scope = 'club' | 'you'
/** Every ball, tipped on to the floor. */
const Tip = ({ k }: { k: number }) => {
  const [box, W] = useWidth(361),
    across = k > 40 ? 11 : k > 12 ? 8 : 5,
    s = W / (across + 0.5),
    at: [number, number][] = []
  for (let row = 0; at.length < k; row++)
    for (let c = 0; c < (row % 2 ? across - 1 : across) && at.length < k; c++)
      at.push([(c + (row % 2 ? 0.75 : 0.25)) * s, row])
  return (
    <div
      ref={box}
      style={{ position: 'relative', width: '100%', height: ((at.at(-1)?.[1] ?? 0) + 1.2) * s * 0.87 }}
    >
      {at.map(([x, row], i) => (
        <img
          key={i}
          className="nx-ball in"
          src={A + 'ball.webp'}
          alt=""
          style={
            {
              width: s * 1.02,
              left: x,
              bottom: row * s * 0.87,
              '--dl': `${row * 0.07 + (i % 5) * 0.03}s`,
            } as any
          }
        />
      ))}
    </div>
  )
}
const Dome = ({ who, size }: { who: Name; size: number }) => (
  <Coin who={who} size={size} ring={false} style={{ boxShadow: `0 0 0 ${size * 0.035}px ${NIGHTC}` }} />
)
/** A tower of wins, coin on top. */
const Tower = ({ k, who, size: z }: { k: number; who: Name; size: number }) => {
  const { s } = useApp(),
    big = s !== 'phone',
    size = big ? z * 1.6 : z,
    h = Math.min(big ? 56 : 38, (big ? 400 : 206) / k - 5)
  return (
    <div className="col" style={{ alignItems: 'center', gap: 5 }}>
      <span className="nx-pop" style={{ '--dl': k * 0.09 + 's', marginBottom: 4 } as any}>
        <Dome who={who} size={size} />
      </span>
      {Array.from({ length: k }, (_, i) => (
        <i
          key={i}
          className="nx-pop"
          style={
            {
              '--dl': (k - i) * 0.09 + 's',
              width: size * 1.9,
              height: big ? h : `clamp(9px,calc((100cqh - 470px)/${k} - 5px),${h}px)`,
              borderRadius: 9,
              background: LIMEC,
              border: `3px solid ${NIGHTC}`,
              display: 'grid',
              placeItems: 'center',
              font: `400 ${h * 0.58}px/1 Anton`,
              color: NIGHTC,
              marginLeft: ((i % 3) - 1) * 12,
            } as any
          }
        >
          {h > 26 ? 'W' : ''}
        </i>
      ))}
    </div>
  )
}
/** Every comeback starts level, drops a set, and gets up again. */
const Swoops = ({ who }: { who: Name[] }) => (
  <svg viewBox="0 0 360 300" style={{ width: '100%', display: 'block' }} aria-hidden="true">
    {who.map((w, i) => {
      const f = who.length > 1 ? i / (who.length - 1) : 0.5,
        d = 205 + f * 80,
        u = 22 + f * 130,
        a = 105 + f * 50
      return (
        <g key={i}>
          <path
            d={`M-10 ${a} C 60 ${a}, 80 ${d}, 140 ${d} S 230 ${u}, 330 ${u}`}
            fill="none"
            stroke={PEOPLE[w].colour}
            strokeWidth={who.length > 12 ? 3.2 : 6}
            strokeLinecap="round"
            pathLength={1}
            style={{
              strokeDasharray: 1,
              animation: `nxdraw 1.1s ${0.1 + i * 0.04}s cubic-bezier(.5,0,.2,1) both`,
            }}
          />
          <circle cx={334} cy={u} r={who.length > 12 ? 4.5 : 10} fill={PEOPLE[w].colour} />
        </g>
      )
    })}
  </svg>
)
/** Exact in the middle, right around it, wrong off the edge. */
const Bull = ({ q }: { q: { exact: number; right: number; calls: number } }) => {
  const put = (k: number, r0: number, r1: number, seed: number) =>
    Array.from({ length: k }, (_, i) => {
      const a = i * 2.39996 + seed,
        r = r0 + (r1 - r0) * Math.sqrt((i + 0.5) / k)
      return [180 + r * Math.cos(a), 180 + r * Math.sin(a)]
    })
  return (
    <svg
      viewBox="0 0 360 360"
      style={{ width: '100%', maxHeight: '100%', maxWidth: 430, display: 'block' }}
      aria-hidden="true"
    >
      <circle cx="180" cy="180" r="172" fill={NIGHTC} opacity=".12" />
      <circle cx="180" cy="180" r="128" fill={NIGHTC} opacity=".2" />
      <circle cx="180" cy="180" r="84" fill={NIGHTC} />
      {put(q.exact, 2, 72, 0).map(([x, y], i) => (
        <image key={'e' + i} href={A + 'ball.webp'} x={x - 9} y={y - 9} width="18" height="18" />
      ))}
      {put(q.right - q.exact, 95, 118, 1).map(([x, y], i) => (
        <circle key={'r' + i} cx={x} cy={y} r="7" fill={NIGHTC} />
      ))}
      {put(q.calls - q.right, 139, 162, 2).map(([x, y], i) => (
        <circle key={'w' + i} cx={x} cy={y} r="6" fill="none" stroke={NIGHTC} strokeWidth="2.5" />
      ))}
    </svg>
  )
}
/** Each square is an hour. Six full rows is six days. */
const Hours = ({ k }: { k: number }) => {
  const c = k > 30 ? 24 : 6
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${c},1fr)`,
        gap: k > 30 ? 3 : 7,
        width: '100%',
        maxWidth: 560,
      }}
    >
      {Array.from({ length: Math.ceil(k) }, (_, i) => {
        const hr = i % c,
          dark = k > 30 ? hr < 7 || hr > 18 : i % 2 === 0
        return (
          <i
            key={i}
            className="nx-pop"
            style={
              {
                '--dl': (i % 24) * 0.02 + Math.floor(i / 24) * 0.06 + 's',
                aspectRatio: k > 30 ? '1/2.6' : '1',
                borderRadius: k > 30 ? 4 : 10,
                background: dark ? NIGHTC : CHALKC,
                clipPath: i + 1 > k ? 'inset(0 50% 0 0)' : undefined,
              } as any
            }
          />
        )
      })}
    </div>
  )
}
const Board = ({ m }: { m: M }) => {
  const w = m.win,
    ts = [m.teams[w], m.teams[1 - w]],
    ss = m.sets.map((x) => [x[w], x[1 - w]])
  return (
    <div className="col" style={{ gap: 14, width: '100%', maxWidth: 520 }}>
      {ts.map((tm, i) => (
        <div key={i} className="row" style={{ gap: 10 }}>
          <Coins who={[...tm]} size={50} on="#6a3be8" />
          <span
            style={{ display: 'grid', gridTemplateColumns: `repeat(${ss.length},1fr)`, gap: 7, flex: 1 }}
          >
            {ss.map((x, j) => {
              const y = x[i] > x[1 - i]
              return (
                <i
                  key={j}
                  className="nx-pop"
                  style={
                    {
                      '--dl': j * 0.18 + 's',
                      aspectRatio: '.86',
                      borderRadius: 16,
                      display: 'grid',
                      placeItems: 'center',
                      font: '400 68px/1 Anton',
                      background: y ? LIMEC : NIGHTC,
                      color: y ? NIGHTC : CHALKC,
                    } as any
                  }
                >
                  {x[i]}
                </i>
              )
            })}
          </span>
        </div>
      ))}
    </div>
  )
}
const Blocks = ({ of }: { of: (0 | 1)[] }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${of.length > 30 ? 10 : of.length > 8 ? 6 : 5},1fr)`,
      gap: 6,
      width: '100%',
      maxWidth: 480,
    }}
  >
    {of.map((x, i) => (
      <i
        key={i}
        className="nx-pop"
        style={
          {
            '--dl': i * 0.02 + 's',
            aspectRatio: '1',
            borderRadius: 8,
            display: 'grid',
            placeItems: 'center',
            font: `400 ${of.length > 30 ? 17 : 34}px/1 Anton`,
            background: x ? NIGHTC : 'transparent',
            color: x ? LIMEC : NIGHTC,
            boxShadow: x ? undefined : `inset 0 0 0 3px ${NIGHTC}`,
          } as any
        }
      >
        {x ? 'W' : 'L'}
      </i>
    ))}
  </div>
)
const CUPS: [string, Name[], string][] = [
  ['2026-05', ['jay'], 'Spring Cup'],
  ['2026-08', ['maya'], 'Summer Cup'],
  ['2026-11', ['jay', 'max'], 'Autumn Cup'],
]
/** The product's own list, order and conditions. A frame that isn't earned isn't made. */
function recap(scope: Scope, at: string, t: (s: string, ...v: any[]) => string): Frame[] {
  const all = ALL.filter((m) => m.day.startsWith(at)),
    me = scope === 'you',
    gs = me ? all.filter((m) => side(m, ME) >= 0) : all,
    out: Frame[] = []
  if (!gs.length) return out
  const add = (f: Frame | false | null | undefined | 0) => {
      if (f) out.push(f)
    },
    sets = gs.reduce((a, m) => a + m.sets.length, 0),
    games = gs.reduce((a, m) => a + total(m), 0),
    mine = rec(gs, ME),
    year = at.length === 4,
    N = (k: number) => k.toLocaleString('en-GB'),
    S = (k: number) => WORDS[k] ?? String(k)
  add({
    id: 'matches',
    bg: '#2148f5',
    dark: true,
    big: N(gs.length),
    h: gs.length === 1 ? t('match.') : t('matches.'),
    sub: t('{0} sets and {1} games. Everybody remembers them differently.', N(sets), N(games)),
    art: <Tip k={gs.length} />,
    low: true,
    say: t('{0} matches', gs.length),
  })
  if (me)
    add({
      id: 'rate',
      bg: PEOPLE[ME].colour,
      big: mine.pct + '%',
      h:
        mine.pct === 100
          ? t('Every single one.')
          : mine.pct > 50
            ? t('You won most of them.')
            : t('You won some of them.'),
      sub: t('{0} won, {1} lost, in order.', mine.w, mine.l),
      art: <Blocks of={mine.form} />,
      say: t('Won {0}%', mine.pct),
    })
  else {
    const w = tall(gs, (r) => r.w)
    add(
      w.v && {
        id: 'wins',
        bg: PEOPLE[w.who[0]].colour,
        big: String(w.v),
        h: t('wins for {0}.', w.who.map(n).join(' & ')),
        sub:
          w.who.length > 1
            ? t('Level at the top. Neither will let it go.')
            : t('More than anybody, from {0} matches. They know.', rec(gs, w.who[0]).p),
        art: (
          <span className="row" style={{ justifyContent: 'center', width: '100%' }}>
            {w.who.slice(0, 2).map((x) => (
              <span key={x} className="nx-pop">
                <Dome who={x} size={w.who.length > 1 ? 160 : 290} />
              </span>
            ))}
          </span>
        ),
        say: t('{0}, {1} wins', w.who.map(n).join(' & '), w.v),
      },
    )
  }
  const run = me ? { v: mine.best, who: [ME] } : tall(gs, (r) => r.best)
  add(
    run.v >= 2 && {
      id: 'streak',
      bg: '#ff7a45',
      big: String(run.v),
      h: t('in a row.'),
      sub: me
        ? mine.run === mine.best
          ? t('Your longest run, and it isn’t over.')
          : t('Your longest run. It felt longer.')
        : t('{0}’s run. Nobody mentioned it until it ended.', run.who.map(n).join(' & ')),
      art: <Tower k={run.v} who={run.who[0]} size={84} />,
      say: t('{0} wins in a row', run.v),
    },
  )
  const pr = topPairs(gs).filter((x) => !me || x.a === ME || x.b === ME)[0]
  add(
    pr?.r.w && {
      id: 'pair',
      bg: COLOUR.pairGreen,
      big: String(pr.r.w),
      h: t('wins as a pair.'),
      sub: me
        ? t(
            'You and {0}, from {1} together. Don’t tell the others.',
            n(pr.a === ME ? pr.b : pr.a),
            pr.r.p,
          )
        : t('{0} and {1}, from {2} together. The most of any pair.', n(pr.a), n(pr.b), pr.r.p),
      art: (
        <Court
          view="side"
          people={seats([pr.a, pr.b, null, null], 'side', {}, true).slice(0, 2)}
          coin={2.5}
          paint={{ near: pr.r.w, far: pr.r.l }}
          motion="hop"
          style={{ width: '112%', marginInline: '-6%' }}
        />
      ),
      say: t('{0} & {1}, {2} wins', n(pr.a), n(pr.b), pr.r.w),
    },
  )
  const cb = gs.filter(
    (m) =>
      m.sets.length === 3 &&
      (m.sets[0][0] > m.sets[0][1] ? 0 : 1) !== m.win &&
      (!me || m.win === side(m, ME)),
  )
  if (cb.length) {
    const k = tall(gs, (r) => r.back)
    add({
      id: 'back',
      bg: NIGHTC,
      dark: true,
      big: String(cb.length),
      h: cb.length === 1 ? t('comeback.') : t('comebacks.'),
      sub: me
        ? t('A set down, and you won anyway.')
        : k.who.length === 1
          ? t('A set down, and won. {0} was in {1} of them.', n(k.who[0]), k.v)
          : t('A set down, and won anyway.'),
      art: <Swoops who={cb.map((m) => (me ? ME : m.teams[m.win][m.i % 2]))} />,
      say: t('{0} comebacks', cb.length),
    })
  }
  const riv = (me ? SQUAD.filter((b) => b !== ME).map((b) => [ME, b] as [Name, Name]) : couples)
    .map(([a, b]) => ({ a, b, r: rec(gs, a, b, 'against') }))
    .filter((x) => x.r.p >= 2)
    .sort((x, y) => y.r.p - x.r.p || Math.abs(y.r.w - y.r.l) - Math.abs(x.r.w - x.r.l))[0]
  if (riv) {
    const f = riv.r.w >= riv.r.l || me,
      [a, b] = f ? [riv.a, riv.b] : [riv.b, riv.a],
      w = f ? riv.r.w : riv.r.l,
      l = riv.r.p - w
    add({
      id: 'rivals',
      bg: '#ff9ccb',
      big: `${w}–${l}`,
      h: me ? t('You and {0}.', n(b)) : t('{0} v {1}.', n(a), n(b)),
      sub: me
        ? t('Nobody was across the net more. {0} times.', riv.r.p)
        : t('They met {0} times. More than anybody.', riv.r.p),
      art: (
        <div style={{ width: '100%', paddingBottom: 26 }}>
          <Piles
            quiet
            sides={[[a], [b]]}
            won={riv.r.form.map((x) => ((x ? 0 : 1) ^ (f ? 0 : 1)) as 0 | 1)}
          />
        </div>
      ),
      low: true,
      say: `${n(a)} ${w}–${l} ${n(b)}`,
    })
  }
  const v = Math.max(...gs.map(total)),
    lm = gs.filter((m) => total(m) === v)
  add({
    id: 'long',
    bg: '#6a3be8',
    dark: true,
    big: String(v),
    h: t('games. One match.'),
    sub:
      lm.length > 1
        ? t('{0} of them went that long. This was the last, on {1}.', S(lm.length), date(lm.at(-1)!.day))
        : t('{0}. Nobody left early.', date(lm[0].day)),
    art: <Board m={lm.at(-1)!} />,
    say: t('{0} games in a match', v),
  })
  const g = me ? guesses(all, false).find((x) => x.who === ME)! : guesses(all, false)[0]
  add(
    g?.pts && {
      id: 'guess',
      bg: LIMEC,
      big: String(g.pts),
      h: me ? t('points for guessing.') : t('points. {0} knew.', n(g.who)),
      sub: t('{0} right from {1} calls, and {2} of them exact.', g.right, g.calls, g.exact),
      art: <Bull q={g} />,
      say: t('{0}, {1} prediction points', n(g.who), g.pts),
    },
  )
  const hrs = gs.length * 1.5
  add({
    id: 'hours',
    bg: COLOUR.bookedAmber,
    big: Number.isInteger(hrs) ? N(hrs) : Math.floor(hrs) + '½',
    h: t('hours booked.'),
    sub:
      hrs === 144
        ? t('Six whole days. You could have learnt the piano.')
        : t('Booked, not measured. Nobody timed the chatting.'),
    art: <Hours k={hrs} />,
    say: t('{0} hours booked', hrs),
  })
  if (me) {
    const bs = LIST.filter((b) => have(ME, b).day?.startsWith(at)).sort(
      (a, b) => holders(a).length - holders(b).length,
    )
    add(
      bs.length > 0 && {
        id: 'badges',
        grow: true,
        bg: '#cabaff',
        big: String(bs.length),
        h: bs.length === 1 ? t('new badge.') : t('new badges.'),
        sub:
          bs.length > 3
            ? t('{0}, {1}, {2} and the rest.', ...bs.slice(0, 3).map((b) => b.name))
            : bs.map((b) => b.name).join(', ') + '.',
        art: (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${bs.length > 20 ? 8 : 3},1fr)`,
              gap: bs.length > 20 ? 5 : 16,
              width: '100%',
              maxWidth: 470,
              justifyItems: 'center',
            }}
          >
            {bs.map((b, i) => (
              <span key={b.id} className="nx-pop" style={{ '--dl': i * 0.025 + 's' } as any}>
                <Med id={b.id} size={bs.length > 20 ? 39 : 98} />
              </span>
            ))}
          </div>
        ),
        say: t('{0} new badges', bs.length),
      },
    )
  }
  const cups = CUPS.filter(([d, w]) => d.startsWith(at) && (!me || w.includes(ME)))
  add(
    cups.length > 0 && {
      id: 'cup',
      bg: NIGHTC,
      dark: true,
      big: String(cups.length),
      h: cups.length === 1 ? (me ? t('Cup. Yours.') : t('Cup finished.')) : t('Cups finished.'),
      sub: cups
        .map(([, w, c]) =>
          me ? t('The {0}. Nobody can take it back.', t(c)) : t('{0}: {1}.', t(c), w.map(n).join(' & ')),
        )
        .join(' '),
      art: (
        <span style={{ position: 'relative', width: '100%', display: 'grid', placeItems: 'center' }}>
          <img
            className="nx-pop"
            src={A + 'cup.webp'}
            alt=""
            style={{ height: 'clamp(280px,46cqh,440px)', objectFit: 'contain' }}
          />
          <span className="row" style={{ position: 'absolute', bottom: -8, gap: 14 }}>
            {[...new Set(cups.flatMap(([, w]) => w))]
              .filter((w) => !me || w === ME)
              .map((w) => (
                <Coin key={w} who={w} size={74} />
              ))}
          </span>
        </span>
      ),
      say: cups.length === 1 ? t('One Cup') : t('{0} Cups', cups.length),
    },
  )
  add({
    id: 'end',
    bg: year ? CHALKC : '#cabaff',
    h: year ? t('That was {0}.', at) : t('That was {0}.', t(MONTH[+at.slice(5) - 1])),
    sub: '',
    art: null,
    say: '',
  })
  return out
}
/** How wide a figure runs, in digits. A percent sign is nearly two. */
const wideOf = (x = '') =>
  [...x].reduce((a, c) => a + (c === '%' ? 2.5 : c === '–' || c === ',' ? 0.75 : 1), 0)
/** The figure counts up once, quickly, then holds still. */
const CountUp = ({ x }: { x: string }) => {
  const { still } = useApp(),
    n1 = /^[\d,]+%?$/.test(x) ? +x.replace(/[^\d]/g, '') : 0,
    [v, set] = useState(still || !n1 ? n1 : 0)
  useEffect(() => {
    if (still || !n1) return
    const t0 = performance.now()
    let id = 0
    const f = (now: number) => {
      const k = Math.min(1, (now - t0) / 550)
      set(Math.round(n1 * (1 - (1 - k) ** 3)))
      if (k < 1) id = requestAnimationFrame(f)
    }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [x])
  return <>{n1 ? v.toLocaleString('en-GB') + (x.endsWith('%') ? '%' : '') : x}</>
}
const inkOf = (f: Frame) => ({ ink: f.dark ? CHALKC : NIGHTC, tone: f.dark ? LIMEC : NIGHTC })
function Story({
  scope = 'club',
  at = '2026',
  i: i0 = 0,
  held: h0,
  plain,
}: {
  scope?: Scope
  at?: string
  i?: number | string
  held?: boolean
  plain?: boolean
}) {
  const { s, still, go, back, p } = useApp(),
    t = useT(),
    fs = useMemo(() => recap(scope, at, t), [scope, at]),
    start =
      typeof i0 === 'string'
        ? Math.max(
            0,
            fs.findIndex((f) => f.id === i0),
          )
        : i0,
    [i, set] = useState(start),
    [stop, pause] = useState(!!h0),
    [touch, hold] = useState(false),
    [pull, setPull] = useState(0),
    down = useRef<{ x: number; y: number; t: number } | null>(null),
    calm = plain || still,
    f = fs[i],
    end = i === fs.length - 1,
    held = stop || touch,
    LEN = TIME.story,
    left = useRef(LEN),
    was = useRef(''),
    on1 = useRef(start),
    step = (d: number) => {
      const k = i + d
      if (k >= fs.length) return
      left.current = LEN
      set(Math.max(0, k))
    }
  useEffect(() => {
    if (on1.current !== i) {
      on1.current = i
      left.current = LEN
    }
    if (calm || held || end) return
    const t0 = Date.now(),
      id = setTimeout(() => step(1), left.current)
    return () => {
      clearTimeout(id)
      left.current = Math.max(300, left.current - (Date.now() - t0))
    }
  }, [i, held, calm, end])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === ' ' && !(e.target as HTMLElement).closest?.('button')) {
        e.preventDefault()
        pause((x) => !x)
      } else if (e.key === 'Escape') back()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [i])
  useEffect(() => {
    was.current = f?.bg ?? ''
  }, [i])
  if (!f) return null
  const from = was.current || f.bg
  const { ink, tone } = inkOf(f),
    phone = s === 'phone',
    wide = s === 'wide',
    when = at.length === 4 ? at : t(MONTH[+at.slice(5) - 1]),
    who = scope === 'you' ? t('Your {0}', when) : t('The Thursday Club, {0}', when),
    size = f.big
      ? Math.min(
          phone ? 206 : wide ? 330 : 300,
          (phone ? 660 : wide ? 1050 : 1240) / Math.max(2.6, wideOf(f.big)),
        )
      : 0
  const on = (e: any) => {
      if ((e.target as HTMLElement).closest('button,a')) return
      down.current = { x: e.clientX, y: e.clientY, t: Date.now() }
      hold(true)
    },
    mv = (e: any) => {
      if (down.current) {
        const dy = e.clientY - down.current.y
        if (dy > 12 && Math.abs(e.clientX - down.current.x) < dy) setPull(dy)
      }
    },
    up = (e: any) => {
      const d = down.current
      down.current = null
      hold(false)
      if (!d) return
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y,
        dt = Date.now() - d.t
      setPull(0)
      if (dy > 110 && dy > Math.abs(dx)) return back()
      if (Math.abs(dx) > 44) return step(dx < 0 ? 1 : -1)
      if (dt < 260) {
        const r = e.currentTarget.getBoundingClientRect()
        step((e.clientX - r.left) / r.width < 0.32 ? -1 : 1)
      }
    }
  const ib = (label: string, I: LucideIcon, act: () => void) => (
    <button
      type="button"
      className="ib"
      aria-label={label}
      onClick={act}
      style={{ color: ink, background: `color-mix(in srgb,${ink} 14%,transparent)` }}
    >
      <I size={21} strokeWidth={2.4} />
    </button>
  )
  const words = (
    <div className="col" style={{ gap: phone ? 10 : 18 }}>
      <h1 style={{ margin: 0 }}>
        {f.big && (
          <span
            className="num"
            style={{ display: 'block', fontSize: size, lineHeight: 1, color: tone, marginLeft: -4 }}
          >
            <CountUp key={f.id} x={f.big} />
          </span>
        )}
        <span
          className="shout"
          style={{
            display: 'block',
            fontSize: end ? (phone ? 74 : 132) : phone ? 52 : wide ? 84 : 78,
            color: end ? NIGHTC : ink,
          }}
        >
          {f.h}
        </span>
      </h1>
      {f.sub && (
        <p className="lead" style={{ maxWidth: 520, color: ink, fontSize: phone ? undefined : 23 }}>
          {f.sub}
        </p>
      )}
    </div>
  )
  const list = (
    <div className="col" style={{ gap: 0, width: '100%', maxWidth: 620 }}>
      {fs.slice(0, -1).map((x, k) => (
        <button
          type="button"
          key={x.id}
          onClick={() => {
            left.current = LEN
            set(k)
          }}
          className="row"
          style={{
            minHeight: phone ? 40 : 46,
            borderTop: k ? '1.5px solid rgba(12,18,64,.16)' : undefined,
            textAlign: 'left',
            width: '100%',
            gap: 12,
          }}
        >
          <i style={{ width: 22, height: 22, borderRadius: 7, background: x.bg, flex: 'none' }} />
          <b className="grow">{x.say}</b>
          <ChevronRight size={18} />
        </button>
      ))}
    </div>
  )
  const acts = (
    <div className="row g8" style={{ width: '100%', maxWidth: 520 }}>
      <Btn
        icon={Share2}
        to="wrapped/share"
        params={{ scope, at }}
        style={{ flex: 1, background: NIGHTC, color: LIMEC }}
      >
        {t('Share it')}
      </Btn>
      <Btn
        soft
        icon={RotateCcw}
        onClick={() => {
          left.current = LEN
          set(0)
          pause(false)
        }}
        style={{ flex: 1, background: 'rgba(12,18,64,.12)', color: NIGHTC }}
      >
        {t('Again')}
      </Btn>
    </div>
  )
  return (
    <Page
      sky={f.dark ? 'night' : 'chalk'}
      keep
      nav={false}
      bar={false}
      pad={false}
      bodyStyle={{ height: '100%', gap: 0 }}
    >
      <Style />
      <style>{`@keyframes nxsplash{from{clip-path:circle(0 at 50% 78%)}to{clip-path:circle(130% at 50% 78%)}}@keyframes nxdraw{from{stroke-dashoffset:1}}.app[data-sky][data-t]:has([data-nxsky="${f.bg}"]){--sky:${f.bg};--ink:${ink}}`}</style>
      <div
        data-nxsky={f.bg}
        onPointerDown={on}
        onPointerMove={mv}
        onPointerUp={up}
        onPointerCancel={() => {
          down.current = null
          hold(false)
          setPull(0)
        }}
        role="group"
        aria-roledescription={t('story')}
        aria-label={who}
        style={
          {
            position: 'absolute',
            inset: 0,
            background: calm ? f.bg : from,
            color: ink,
            '--ink': ink,
            '--tone': tone,
            '--ink-2': ink,
            display: 'flex',
            flexDirection: 'column',
            touchAction: 'none',
            userSelect: 'none',
            transform: pull ? `translateY(${pull * 0.6}px) scale(${1 - pull / 2400})` : undefined,
            borderRadius: pull ? 40 : undefined,
            overflow: 'hidden',
            paddingTop: phone ? 10 : p === 'web' ? 22 : 14,
          } as any
        }
      >
        {!calm && (
          <i
            key={f.id}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: f.bg,
              animation: 'nxsplash .65s cubic-bezier(.3,.8,.3,1) both',
            }}
          />
        )}
        <div style={{ padding: '0 16px', position: 'relative', zIndex: 3 }}>
          <div
            className={cx('nx-prog', held && 'held')}
            style={{ '--len': LEN + 'ms', color: ink } as any}
            role="img"
            aria-label={t('{0} of {1}', i + 1, fs.length)}
          >
            {fs.map((x, k) => (
              <i
                key={x.id}
                className={k < i || (k === i && (calm || end)) ? 'on' : k === i ? 'now' : undefined}
              />
            ))}
          </div>
          <div className="row" style={{ gap: 8, paddingTop: 10 }}>
            <b className="grow cut" style={{ fontSize: 16 }}>
              {who}
            </b>
            {!calm &&
              !end &&
              ib(stop ? t('Carry on') : t('Pause'), stop ? Play : Pause, () => pause(!stop))}
            {!end && ib(t('Share this one'), Share2, () => go('wrapped/share', { scope, at, i: f.id }))}
            {ib(t('Close'), X, back)}
          </div>
        </div>
        <div
          aria-live="polite"
          key={f.id}
          style={{
            containerType: 'size',
            flex: 1,
            minHeight: 0,
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: wide ? 'minmax(0,1fr) minmax(0,1.05fr)' : 'minmax(0,1fr)',
            gridTemplateRows: wide ? 'minmax(0,1fr)' : end ? 'auto auto' : 'auto minmax(0,1fr)',
            gap: wide ? 60 : 18,
            padding: phone ? '14px 20px 0' : wide ? '10px 90px 0' : '40px 56px 0',
            alignItems: wide ? 'center' : undefined,
            alignContent: 'start',
          }}
        >
          {words}
          {end ? (
            <div className="col" style={{ gap: 18 }}>
              {list}
              {!phone && acts}
            </div>
          ) : (
            <div
              style={
                {
                  alignSelf: f.low ? 'end' : 'center',
                  justifySelf: 'center',
                  width: '100%',
                  maxWidth: wide ? 600 : 640,
                  display: 'grid',
                  justifyItems: 'center',
                  paddingBottom: f.low ? 0 : phone ? 20 : 40,
                  zoom: f.grow && !phone ? 1.32 : undefined,
                } as any
              }
            >
              {f.art}
            </div>
          )}
        </div>
        {(!phone || end || plain) && (
          <div
            style={{
              position: 'relative',
              zIndex: 3,
              padding: phone ? '10px 20px 38px' : '0 40px 40px',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              color: ink,
            }}
          >
            {end ? (
              phone && acts
            ) : (
              <>
                {i > 0 ? ib(t('Back one'), ChevronLeft, () => step(-1)) : <span />}
                {ib(t('Next'), ChevronRight, () => step(1))}
              </>
            )}
          </div>
        )}
        {stop && !end && (
          <span
            style={{
              position: 'absolute',
              left: '50%',
              bottom: phone ? 46 : 52,
              translate: '-50% 0',
              padding: '9px 16px 10px',
              borderRadius: 14,
              background: f.bg === NIGHTC ? CHALKC : NIGHTC,
              color: f.bg === NIGHTC ? NIGHTC : CHALKC,
              fontWeight: 700,
              zIndex: 4,
              whiteSpace: 'nowrap',
            }}
          >
            {t('Paused')}
          </span>
        )}
      </div>
    </Page>
  )
}
/** Small covers, so a month looks like itself before you open it. */
const Cover = ({
  f,
  w,
  h,
  tilt = 0,
  style,
}: {
  f: Frame
  w: number
  h: number
  tilt?: number
  style?: CSSProperties
}) => {
  const { ink, tone } = inkOf(f)
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        width: w,
        height: h,
        borderRadius: w * 0.12,
        background: f.bg,
        rotate: tilt + 'deg',
        padding: w * 0.09,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        ...style,
      }}
    >
      <span
        className="num"
        style={{
          fontSize: Math.min(w * 0.52, (w * 1.7) / Math.max(2, wideOf(f.big))),
          color: tone,
          lineHeight: 1,
        }}
      >
        {f.big}
      </span>
      <span
        className="num"
        style={{
          fontSize: w * 0.12,
          color: ink,
          lineHeight: 1.1,
          whiteSpace: 'normal',
          maxWidth: '62%',
        }}
      >
        {f.h}
      </span>
    </span>
  )
}
const EXCUSES: [Name, string, number, string][] = [
    ['nico', 'The sun was in it.', 11, 'Wed 6 May'],
    ['finn', 'Thought it was first to five.', 9, 'Fri 11 Dec'],
    ['zoe', 'I was playing the long game.', 7, 'Mon 14 Dec'],
  ],
  TWELVE = [
    '2026-12',
    '2026-11',
    '2026-10',
    '2026-09',
    '2026-08',
    '2026-07',
    '2026-06',
    '2026-05',
    '2026-04',
    '2026-03',
  ],
  COVERS = [
    '#d8ff3e',
    '#ff9ccb',
    '#6a3be8',
    COLOUR.bookedAmber,
    '#2148f5',
    '#0c1240',
    '#cabaff',
    COLOUR.pairGreen,
    '#ff6798',
    '#72d6ff',
  ]
function Wrapped({ scope: s0 = 'you', at: a0, over }: { scope?: Scope; at?: string; over?: ReactNode }) {
  const t = useT(),
    { s, go } = useApp(),
    [scope, set] = useState<Scope>(s0),
    phone = s === 'phone',
    year = useMemo(() => recap(scope, '2026', t), [scope]),
    played = (k: string) =>
      ALL.filter((m) => m.day.startsWith(k) && (scope === 'club' || side(m, ME) >= 0)).length,
    pick = [year[0], year[3], year[1]],
    W = phone ? 152 : 236,
    H = W * 1.5,
    facts = WORDS[year.length - 1] ?? year.length - 1
  const fan = (
    <button
      type="button"
      onClick={() => go('wrapped/play', { scope, at: '2026' })}
      aria-label={t('Play 2026')}
      style={{ position: 'relative', height: H + (phone ? 40 : 70), width: '100%', display: 'block' }}
    >
      {pick.map((f, i) => (
        <Cover
          key={f.id}
          f={f}
          w={W}
          h={H}
          tilt={[-9, 0, 9][i]}
          style={{
            left: `calc(50% - ${W / 2}px + ${(i - 1) * (phone ? 88 : 128)}px)`,
            top: [22, 6, 22][i] * (phone ? 1 : 1.4),
            zIndex: i,
          }}
        />
      ))}
      <span
        style={{
          position: 'absolute',
          left: '50%',
          bottom: phone ? 26 : 40,
          translate: '-50% 0',
          width: phone ? 84 : 108,
          height: phone ? 84 : 108,
          borderRadius: '50%',
          background: LIMEC,
          color: NIGHTC,
          display: 'grid',
          placeItems: 'center',
          zIndex: 9,
          border: `6px solid ${NIGHTC}`,
        }}
      >
        <Play size={phone ? 36 : 48} fill="currentColor" style={{ marginLeft: 5 }} />
      </span>
    </button>
  )
  const grid = (
    <Group title={t('A month at a time')}>
      <div
        style={{
          display: 'grid',
          gap: 10,
          gridTemplateColumns: `repeat(${phone ? 3 : 4},minmax(0,1fr))`,
        }}
      >
        <button
          type="button"
          onClick={() => go('wrapped#empty')}
          style={{
            borderRadius: 20,
            minHeight: phone ? 132 : 156,
            padding: 14,
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'color-mix(in srgb,var(--ink) 13%,transparent)',
            color: 'var(--ink)',
          }}
        >
          <b>{t('January')}</b>
          <span className="small">{t('Nothing yet')}</span>
        </button>
        {TWELVE.map((k, i) => {
          const dk = [2, 4, 5].includes(i),
            c = played(k)
          return (
            <button
              type="button"
              key={k}
              onClick={() => go('wrapped/play', { scope, at: k })}
              style={{
                borderRadius: 20,
                minHeight: phone ? 132 : 156,
                padding: 14,
                textAlign: 'left',
                background: COVERS[i] === NIGHTC ? 'var(--panel)' : COVERS[i],
                color: dk ? CHALKC : NIGHTC,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
              }}
            >
              <b>{t(MONTH[+k.slice(5) - 1])}</b>
              <span className="col" style={{ gap: 0 }}>
                <span className="num" style={{ fontSize: 46, color: dk ? LIMEC : NIGHTC }}>
                  {c}
                </span>
                <span className="small b">{c === 1 ? t('match') : t('matches')}</span>
              </span>
            </button>
          )
        })}
      </div>
    </Group>
  )
  const excuses = (
    <Group title={t('Best excuses of 2026')} more={t('Share')} to="stats/share#excuses">
      <Panel gap={0} style={{ paddingBlock: 6 }}>
        {EXCUSES.map(([w, x, k, d], i) => (
          <div key={w}>
            {i > 0 && <hr className="hr" />}
            <button
              type="button"
              className="row"
              onClick={() => go('match')}
              style={{ width: '100%', padding: '13px 0', textAlign: 'left', gap: 13 }}
            >
              <Coin who={w} size={46} />
              <span className="grow col g4">
                <b style={{ fontSize: 'calc(19px*var(--ts))', lineHeight: 1.2 }}>{t('“{0}”', t(x))}</b>
                <span className="small q">{t('{0}, {1}', n(w), d)}</span>
              </span>
              <span className="col" style={{ alignItems: 'flex-end', gap: 0 }}>
                <span className="num sm">{k}</span>
                <span className="small q">{t('reactions')}</span>
              </span>
            </button>
          </div>
        ))}
      </Panel>
    </Group>
  )
  const who = (
      <Seg
        fit={!phone}
        value={scope}
        set={(v) => set(v as Scope)}
        label={t('Whose Wrapped?')}
        items={[
          ['you', t('Yours')],
          ['club', t('Everybody’s')],
        ]}
      />
    ),
    h = scope === 'you' ? t('Your 2026. Sit down.') : t('Our 2026. All of it.'),
    sub =
      scope === 'you'
        ? t('{0} facts, about a minute. One of them’s flattering.', facts)
        : t('{0} facts, about a minute. Best on the big telly.', facts),
    play = (
      <Btn size="lg" icon={Play} to="wrapped/play" params={{ scope, at: '2026' }}>
        {t('Play 2026')}
      </Btn>
    )
  if (a0 === '2027-01')
    return (
      <Page sky="orange" tab="stats" back title={t('Wrapped')}>
        <Style />
        <div className={phone ? 'col g16' : 'cols'} style={{ alignItems: 'center' }}>
          <div className="col g16">
            <h1 className={phone ? 'scene' : 'shout'}>{t('January’s still empty.')}</h1>
            <p className="lead">
              {t('Wrapped needs one agreed result. Thursday’s at 19:00, so give it until Friday.')}
            </p>
          </div>
          <div style={{ position: 'relative', height: 270 }}>
            <span
              style={{
                position: 'absolute',
                left: 'calc(50% - 82px)',
                top: 16,
                width: 164,
                height: 230,
                borderRadius: 24,
                rotate: '-5deg',
                background: 'color-mix(in srgb,var(--ink) 14%,transparent)',
              }}
            />
            <img
              src={A + 'ball.webp'}
              alt=""
              width={64}
              style={{ position: 'absolute', left: 'calc(50% - 32px)', top: 98 }}
            />
          </div>
        </div>
        <Btn to="match">{t('See Thursday’s match')}</Btn>
        <Btn soft icon={Play} to="wrapped/play" params={{ scope: 'you', at: '2026' }}>
          {t('Play 2026 instead')}
        </Btn>
      </Page>
    )
  return (
    <Page
      sky="orange"
      tab="stats"
      back
      title={t('Wrapped')}
      actions={<IconBtn icon={Share2} label={t('Share')} to="wrapped/share" />}
      over={over}
    >
      <Style />
      {phone ? (
        <>
          {who}
          <div className="col g8">
            <h1 className="scene">{h}</h1>
            <p className="lead">{sub}</p>
          </div>
          {fan}
          {play}
          {grid}
          {excuses}
        </>
      ) : (
        <>
          <div className={s === 'wide' ? 'nx-split' : 'col'} style={{ alignItems: 'center', gap: 28 }}>
            <div className="col g16" style={{ alignItems: 'flex-start' }}>
              {who}
              <h1 className="shout" style={{ fontSize: s === 'wide' ? 104 : 92 }}>
                {h}
              </h1>
              <p className="lead">{sub}</p>
              {play}
            </div>
            {fan}
          </div>
          <div className={s === 'wide' ? 'nx-split' : 'col'}>
            {grid}
            {excuses}
          </div>
        </>
      )}
    </Page>
  )
}

/* ---------- SHARE. A poster in the club's colours. What you see is the picture that goes, with nothing else attached. */
type Kind =
  | 'table'
  | 'rivals'
  | 'pair'
  | 'carry'
  | 'player'
  | 'badge'
  | 'record'
  | 'guess'
  | 'wrapped'
  | 'excuses'
const SKIN = {
    club: { bg: '#cabaff', ink: NIGHTC, tone: NIGHTC },
    night: { bg: NIGHTC, ink: CHALKC, tone: LIMEC },
    loud: { bg: LIMEC, ink: NIGHTC, tone: NIGHTC },
  },
  SKINS: [keyof typeof SKIN, string][] = [
    ['club', 'Lilac'],
    ['night', 'Night'],
    ['loud', 'Lime'],
  ]
function Poster({
  kind,
  skin,
  names,
  faces,
  frame,
}: {
  kind: Kind
  skin: keyof typeof SKIN
  names: boolean
  faces: boolean
  frame?: Frame
}) {
  const t = useT(),
    [box, W] = useWidth(300),
    k = W / 320,
    one = frame && frame.id !== 'end',
    q = one
      ? { bg: frame.bg, ...inkOf(frame) }
      : kind === 'player' && skin === 'club'
        ? { bg: PEOPLE[ME].colour, ink: NIGHTC, tone: NIGHTC }
        : SKIN[skin],
    N = (w: Name) => (names ? n(w) : t('Player {0}', SQUAD.indexOf(w) + 1)),
    F = ({ w, s }: { w: Name; s: number }) =>
      faces ? (
        <Coin who={w} size={s * k} ring={false} />
      ) : (
        <span
          style={{
            width: s * k,
            height: s * k,
            borderRadius: '50%',
            flex: 'none',
            background: PEOPLE[w].colour,
            boxShadow: `inset 0 0 0 ${3 * k}px ${NIGHTC}`,
            display: 'grid',
            placeItems: 'center',
            font: `400 ${Math.max(12, s * k * 0.42)}px/1 Anton`,
            color: NIGHTC,
          }}
        >
          {names ? n(w)[0] : SQUAD.indexOf(w) + 1}
        </span>
      ),
    H = ({ children, s = 42 }: { children: ReactNode; s?: number }) => (
      <span
        className="num"
        style={{
          fontSize:
            Math.min(
              s,
              270 /
                (0.53 *
                  Math.max(
                    1,
                    ...(typeof children === 'string' ? children : '').split(/\s+/).map((x) => x.length),
                  )),
            ) * k,
          color: q.tone,
          lineHeight: 1.08,
          display: 'block',
          whiteSpace: 'normal',
          textTransform: 'uppercase',
          textWrap: 'balance',
        }}
      >
        {children}
      </span>
    ),
    P = ({ children }: { children: ReactNode }) => (
      <span
        style={{
          font: `600 ${Math.max(12, 15 * k)}px/1.35 'DM Sans'`,
          display: 'block',
          marginTop: 6 * k,
        }}
      >
        {children}
      </span>
    )
  const best = carry(ALL, 'finn', 'jay'),
    hide = (x: string) => (names ? x : SQUAD.reduce((a, w) => a.replaceAll(n(w), N(w)), x)),
    body = one ? (
      <>
        <H s={Math.min(118, 420 / Math.max(2.4, frame.big!.length))}>{frame.big}</H>
        <H s={40}>{hide(frame.h)}</H>
        <P>{hide(frame.sub)}</P>
        {names && faces && (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 8 * k,
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'end center',
            }}
          >
            <div style={{ zoom: 0.33 * k, width: 420, display: 'grid', justifyItems: 'center' } as any}>
              {frame.art}
            </div>
          </div>
        )}
      </>
    ) : kind === 'table' ? (
      <>
        <H s={names ? 42 : 34}>{t('{0}’s top. Just.', N('jay'))}</H>
        <div style={{ marginTop: 10 * k, display: 'grid', gap: 5 * k }}>
          {WHOLE.at(-1)!.map((l, i) => (
            <span key={l.who} style={{ display: 'flex', alignItems: 'center', gap: 8 * k }}>
              <b className="num" style={{ fontSize: 15 * k, width: 12 * k, color: q.ink }}>
                {i + 1}
              </b>
              <span style={{ flex: 1 }}>
                <span
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: `${(100 * l.rate) / 66}%`,
                    minWidth: '44%',
                    height: 28 * k,
                    borderRadius: 20 * k,
                    background: PEOPLE[l.who].colour,
                    color: NIGHTC,
                    font: `800 ${Math.max(12, 13 * k)}px/1 'DM Sans'`,
                    paddingLeft: 10 * k,
                  }}
                >
                  {N(l.who)}
                  <F w={l.who} s={28} />
                </span>
              </span>
              <b className="num" style={{ fontSize: 17 * k, color: q.ink }}>
                {pc(l.rate)}%
              </b>
            </span>
          ))}
        </div>
      </>
    ) : kind === 'rivals' ? (
      <>
        <H>{t('{0}’s one up.', N('finn'))}</H>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
          {(['maya', 'finn'] as Name[]).map((w, i) => (
            <span key={w} style={{ display: 'grid', justifyItems: 'center', gap: 6 * k }}>
              <F w={w} s={92} />
              <H s={92}>{i ? 9 : 8}</H>
              <b style={{ fontSize: Math.max(12, 15 * k) }}>{N(w)}</b>
            </span>
          ))}
        </div>
        <P>{t('17 meetings since March.')}</P>
      </>
    ) : kind === 'pair' ? (
      <>
        <H>{t('{0} and {1}. It works.', N('maya'), N('finn'))}</H>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
          <Court
            view="side"
            people={
              faces ? seats(['maya', 'finn', null, null], 'side', { name: names }, true).slice(0, 2) : []
            }
            coin={2.2}
            paint={{ near: 5, far: 4 }}
            style={{ width: '108%' }}
          />
        </div>
        <P>{t('Five wins from nine together.')}</P>
      </>
    ) : kind === 'carry' ? (
      <>
        <H>{t('{0}’s carrying {1}.', N('jay'), N('finn'))}</H>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'flex-end',
            gap: 22 * k,
            justifyContent: 'center',
            paddingTop: 8 * k,
          }}
        >
          {[best.apart[0].pct, best.pair.pct].map((v, i) => (
            <span key={i} style={{ display: 'grid', justifyItems: 'center' }}>
              <F w="finn" s={52} />
              <span
                style={{
                  width: 84 * k,
                  height: v * 1.5 * k,
                  background: i ? PEOPLE.jay.colour : 'color-mix(in srgb,currentcolor 24%,transparent)',
                  borderRadius: `${12 * k}px ${12 * k}px 0 0`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 6 * k,
                  color: i ? NIGHTC : q.ink,
                }}
              >
                <b className="num" style={{ fontSize: 28 * k, color: 'inherit' }}>
                  {v}%
                </b>
                {i > 0 && <F w="jay" s={44} />}
              </span>
            </span>
          ))}
        </div>
        <P>{t('Without, and with. Up {0} points.', best.most)}</P>
      </>
    ) : kind === 'player' ? (
      <>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            ...(letters(N(ME)).length > 4 && names
              ? { flexDirection: 'column', alignItems: 'stretch', paddingBottom: 12 * k }
              : { alignItems: 'flex-start' }),
            flex: 1,
          }}
        >
          <span>
            <H s={names ? 70 : 44}>{N(ME)}</H>
            {names && <P>{PEOPLE[ME].phrase}</P>}
          </span>
          <F w={ME} s={110} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {[
            ['2nd', t('in the league')],
            ['63.6%', t('won')],
            ['7', t('in a row')],
          ].map(([a, b]) => (
            <span key={b}>
              <H s={36}>{a}</H>
              <b style={{ fontSize: Math.max(12, 13 * k) }}>{b}</b>
            </span>
          ))}
        </div>
      </>
    ) : kind === 'badge' ? (
      <div
        style={{
          flex: 1,
          display: 'grid',
          justifyItems: 'center',
          alignContent: 'center',
          gap: 10 * k,
          textAlign: 'center',
        }}
      >
        <Med id="deciders-10" size={160 * k} />
        <H s={44}>{t('Pressure player')}</H>
        <P>{t('{0} won ten deciding sets.', N(ME))}</P>
      </div>
    ) : kind === 'record' ? (
      <>
        <H>{t('{0} won nine in a row.', N('finn'))}</H>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 3 * k,
          }}
        >
          <F w="finn" s={66} />
          {Array.from({ length: 9 }, (_, i) => (
            <i
              key={i}
              style={{ width: 110 * k, height: 15 * k, borderRadius: 5 * k, background: '#ff7a45' }}
            />
          ))}
        </div>
      </>
    ) : kind === 'guess' ? (
      <>
        <H>{t('{0} saw it coming.', N('max'))}</H>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
          <H s={160}>206</H>
        </div>
        <P>{t('Points from 74 calls. 34 of them exact.')}</P>
      </>
    ) : (
      <>
        <H>{kind === 'excuses' ? t('Best excuses of 2026') : (frame?.h ?? t('That was 2026.'))}</H>
        <div style={{ marginTop: 14 * k, display: 'grid', gap: 13 * k }}>
          {kind === 'excuses'
            ? EXCUSES.map(([w, , points]) => (
                <span
                  key={w}
                  style={{
                    display: 'flex',
                    gap: 10 * k,
                    alignItems: 'center',
                    font: `700 ${18 * k}px/1.25 'DM Sans'`,
                  }}
                >
                  <F w={w} s={44} />
                  {points} {t('reactions')}
                </span>
              ))
            : recap('club', '2026', t)
                .slice(0, 7)
                .map((f) => (
                  <span
                    key={f.id}
                    style={{
                      display: 'flex',
                      gap: 10 * k,
                      alignItems: 'center',
                      font: `700 ${Math.max(12.5, 16 * k)}px/1.2 'DM Sans'`,
                    }}
                  >
                    <i
                      style={{
                        width: 20 * k,
                        height: 20 * k,
                        borderRadius: 6 * k,
                        background: f.bg,
                        flex: 'none',
                      }}
                    />
                    {hide(f.say)}
                  </span>
                ))}
        </div>
      </>
    )
  return (
    <div
      ref={box}
      role="img"
      aria-label={t('The picture you’ll share')}
      style={{
        width: '100%',
        aspectRatio: '4/5',
        borderRadius: 20 * k,
        background: q.bg,
        color: q.ink,
        padding: 20 * k,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        outline: q.bg === NIGHTC ? '1.5px solid var(--line)' : undefined,
      }}
    >
      {body}
      {((one && !(names && faces)) || (!one && ['table', 'wrapped', 'excuses'].includes(kind))) && (
        <div style={{ flex: 1 }} />
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 7 * k,
          marginTop: 10 * k,
          font: `700 ${Math.max(12, 12.5 * k)}px/1.2 'DM Sans'`,
        }}
      >
        <img
          src={A + `brand/racket-on-${q.ink === CHALKC ? 'dark' : 'light'}.svg`}
          alt=""
          style={{ height: 22 * k }}
        />
        {names ? t('The Thursday Club') : t('A padel club')}
        <span style={{ marginLeft: 'auto' }}>
          {kind === 'wrapped' || kind === 'excuses' ? '2026' : t('Jan 2027')}
        </span>
      </div>
    </div>
  )
}
const SAYS: Record<Kind, string> = {
  table: 'Jay’s top by 0.3 points. Win rate, 96 matches.',
  rivals: 'Finn 9, Maya 8. Seventeen meetings.',
  pair: 'Maya and Finn, five wins from nine.',
  carry: 'Finn wins 46% without Jay and 89% with.',
  player: 'Maya. Second in the league, seven in a row.',
  badge: 'Pressure player: ten deciding sets won.',
  record: 'Finn won nine in a row.',
  guess: 'Max, 206 prediction points.',
  wrapped: 'The Thursday Club’s 2026.',
  excuses: 'The best excuses of 2026.',
}
function Share({
  kind = 'table',
  is,
  scope = 'club',
  at = '2026',
  i,
}: {
  kind?: Kind
  is?: 'private' | 'done' | 'failed'
  scope?: Scope
  at?: string
  i?: string
}) {
  const t = useT(),
    { p: os, s } = useApp(),
    phone = s === 'phone',
    [skin, set] = useState<keyof typeof SKIN>(
      ['record', 'guess', 'badge'].includes(kind) ? 'night' : 'club',
    ),
    [names, N] = useState(is !== 'private'),
    [faces, F] = useState(is !== 'private'),
    [st, go] = useState(is),
    frames = kind === 'wrapped' ? recap(scope, at, t) : [],
    [fi, setF] = useState(i ?? 'end'),
    frame = frames.find((f) => f.id === fi)
  const sheet = (
    <Sheet
      side={!phone}
      title={t('Share')}
      foot={
        <>
          {st === 'failed' && (
            <Note tone="err" icon={WifiOff}>
              {t('The picture didn’t save. Try again, or copy the words.')}
            </Note>
          )}
          {st === 'done' && (
            <Note tone="lime" icon={Check}>
              {os === 'web' && !phone
                ? t('Saved to your downloads.')
                : t('Over to your device’s share sheet.')}
            </Note>
          )}
          <div className="row g8">
            <Btn
              icon={os === 'web' && !phone ? Download : Share2}
              style={{ flex: 2 }}
              onClick={() => go('done')}
            >
              {os === 'web' && !phone ? t('Download it') : t('Share it')}
            </Btn>
            <Btn soft icon={Copy} style={{ flex: 1 }} onClick={() => go('done')}>
              {t('Words')}
            </Btn>
          </div>
        </>
      }
    >
      <div style={{ width: phone ? '76%' : '100%', maxWidth: 360, alignSelf: 'center' }}>
        <Poster kind={kind} skin={skin} names={names} faces={faces} frame={frame} />
      </div>
      {kind === 'wrapped' && (
        <div className="chips" role="group" aria-label={t('Which fact?')}>
          <Chip on={fi === 'end'} onClick={() => setF('end')}>
            {t('All of it')}
          </Chip>
          {frames.slice(0, -1).map((f) => (
            <Chip key={f.id} on={fi === f.id} onClick={() => setF(f.id)}>
              {f.big} {f.h.replace(/\.$/, '')}
            </Chip>
          ))}
        </div>
      )}
      {(!frame || frame.id === 'end') && (
        <Seg
          value={skin}
          set={(v) => set(v as any)}
          label={t('Colour')}
          items={SKINS.map(([k, l]) => [k, t(k === 'club' && kind === 'player' ? 'Yours' : l)])}
        />
      )}
      <Rows bare>
        <Row
          title={t('Names')}
          note={names ? t('Court names, as in the app') : t('Everybody’s a number')}
          end={<Switch key={'n' + names} on={names} set={N} label={t('Show names')} />}
        />
        <Row
          title={t('Faces')}
          note={faces ? t('The photos they chose') : t('Just their colours')}
          end={<Switch key={'f' + faces} on={faces} set={F} label={t('Show faces')} />}
        />
      </Rows>
      <p className="small q">
        {names ? t('“{0}”', t(SAYS[kind])) : t('“A padel club, in numbers.”')}{' '}
        {t('Only the picture or these words go. No link, no chat, no other results.')}
      </p>
    </Sheet>
  )
  return kind === 'wrapped' || kind === 'excuses' ? (
    <Wrapped scope={scope} over={sheet} />
  ) : (
    <Top over={sheet} />
  )
}

export default {
  screens: [
    {
      id: 'stats',
      title: 'Who’s top?',
      status: 'changed',
      section: 'Stats',
      kind: 'page',
      states: [
        { id: 'now', name: 'All season', params: { is: 'now' } },
        { id: 'back', name: 'Run back to June', params: { is: 'back' } },
        { id: 'after', name: 'After Thursday', params: { is: 'after' } },
        { id: 'review', name: 'Counting a score in review', params: { is: 'review' } },
        { id: 'table', name: 'As a table', params: { is: 'table' } },
        { id: 'form', name: 'Somebody’s last five', params: { is: 'form' } },
        { id: 'period', name: 'Pick a period', params: { is: 'period' } },
        { id: 'early', name: 'Fewer than five played', params: { is: 'early' } },
        { id: 'none', name: 'Nothing this year', params: { p: '2027' } },
      ],
      render: (p) => <Top {...p} />,
      why: 'One leaderboard, not three. Everybody has a lane, the coin sits at their win rate, and the strip underneath runs the whole season back so you can see who overtook whom. Under it, the other five questions are already answered.',
      build: {
        all: 'Lanes are plain rows sorted by the season engine (rate, wins, set difference, game difference). The replay is one index into the table after each match. Keep that index in one mutable place and advance it from the current value, never from a captured one: that’s what makes a replay stick. 110 ms a match, 400 ms with reduced motion. Hatched trail and ‘n played’ under five matches. Saved per squad: period and Race or Table.',
        web: 'Stats.tsx, StatsCharts.tsx, Replay.tsx and RankPlot.tsx become one component. Lanes move by transform only. Native range input over the strip. From 1024 px the second column follows the selected person; on phones a lane opens the player.',
      },
      motion: ['Overtake', 'Push'],
    },
    {
      id: 'stats/rivals',
      title: 'Who owns who?',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'you', name: 'You and Finn', params: {} },
        { id: 'owned', name: 'Jay and Nico', params: { a: 'jay', b: 'nico' } },
        { id: 'back', name: 'Going back through meetings', params: { at: 7 } },
        { id: 'grid', name: 'Everybody at once', params: { view: 'grid' } },
        { id: 'never', name: 'Never met', params: { b: 'max', p: '30' } },
      ],
      render: (p) => <Rivals {...p} />,
      why: 'A rivalry you can count: one ball for every match, stacked on the winner’s side of the net, in the order they were played. Pick anybody on the left or in the list and the court follows.',
      build: {
        all: 'Balls come from the head-to-head list, oldest first, in triangular rows. Same slider and play button as the leaderboard. Under five meetings say ‘Early days’ and make no claim. At 70% and five meetings the headline says ‘owns’. Never met is its own state, not 0–0.',
        web: 'Rivalries.tsx, website/stats/Grid.tsx. Absolutely placed images, CSS keyframes for the drop. Arrow keys move around the grid. From 1024 px: everybody on the left, the court and the grid on the right.',
      },
      motion: ['Ball bounce'],
    },
    {
      id: 'stats/teams',
      title: 'Pair against pair',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'most', name: 'Most played', params: {} },
        { id: 'close', name: 'Closest', params: { sort: 'close', who: 'maya' } },
      ],
      render: (p) => <Teams {...p} />,
      why: 'The same court for two real pairs. It leads with the line-up that has met most, always with your pair on the left.',
      build: {
        all: 'Group confirmed matches by the two unordered pairs. Orders: most played, closest, latest. ‘Swap sides’ flips every figure and the court. Draws, where a squad allows them, sit on the net line.',
        web: 'Rivalries.tsx. List left, court right from 768 px; replaces the long index.',
      },
      motion: ['Ball bounce'],
    },
    {
      id: 'stats/pairs',
      title: 'Who’s better together?',
      status: 'changed',
      section: 'Stats',
      states: [{ id: 'all', name: 'All season', params: {} }],
      render: (p) => <Pairs {...p} />,
      why: 'The win-rate grid stays, because it works. Every cell now carries its match count, one legend explains it, and on a big screen pressing a cell changes the report beside it instead of below the fold.',
      build: {
        all: 'Symmetric grid, 8 by 8. Five colour steps shared with the rivals grid and with the empty state. The number is always printed, so colour is never the only clue. Above ten people, page the columns and keep the row coins fixed.',
        web: 'website/stats/Grid.tsx and Pair.tsx. A table for screen readers with the same data; arrow keys move between cells.',
      },
      motion: [],
    },
    {
      id: 'stats/pair',
      title: 'The two of you',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'finn', name: 'You and Finn', params: {} },
        { id: 'foe', name: 'Against one pair', params: { foe: 'jay-nico' } },
        { id: 'few', name: 'Too soon', params: { a: 'finn', b: 'ruby' } },
      ],
      render: (p) => <Duo {...p} />,
      why: 'The answer to ‘how are we together?’ on one court: your two coins, and the score painted on the floor. Pick an opposing pair and they walk on and the score changes.',
      build: {
        all: 'Chips are the opposing pairs, most played first. The lift chart shows each person’s rate apart (ring) and together (coin) on one 0 to 100 scale. Meetings can show all, same side or opposite.',
        web: 'website/stats/Pair.tsx, website/features/Pairs.tsx. From 768 px the partner picker and the top pairs sit beside the court.',
      },
      motion: ['Drop in'],
    },
    {
      id: 'stats/carry',
      title: 'Who’s carrying who?',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'top', name: 'The biggest lift', params: {} },
        { id: 'you', name: 'Just you', params: { who: 'maya' } },
        { id: 'close', name: 'Too close to call', params: { who: 'nico', open: true } },
      ],
      render: (p) => <Carrying {...p} />,
      why: 'The funniest number in the app now opens with the verdict and a picture of it. The method moves to a short note at the bottom. The rules haven’t changed.',
      build: {
        all: 'Same thresholds: three together, three each apart, a lift of ten points or more, and ten or more between the two lifts. The bigger gainer’s partner gets the credit. Percentages are rounded before they’re compared, as today. ‘Too close’ and ‘not enough’ are folded away, never hidden.',
        web: 'StatsCharts.tsx or wherever CarryLeague ends up. Bars are divs with a role of img and the sentence as their label. Two columns from 768 px.',
      },
      motion: ['Coins stack'],
    },
    {
      id: 'stats/records',
      title: 'What’s happened?',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'all', name: 'All season', params: {} },
        { id: 'open', name: 'The longest matches', params: { open: 'long' } },
      ],
      render: (p) => <Records {...p} />,
      why: 'Runs come first because they’re the only record still moving. The record book credits everybody who shares a record, and the odd matches open to the scorecards that prove them.',
      build: {
        all: 'Runs hang either side of a net line, one block a match, with the number written. Ties list every holder. Set scores exclude match tie-breaks.',
        web: 'Records.tsx. Two columns from 768 px; details and summary for the opened rows.',
      },
      motion: ['Coins stack'],
    },
    {
      id: 'stats/guess',
      title: 'Who’s the best guesser?',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'all', name: 'Everybody', params: {} },
        { id: 'bench', name: 'Only when sitting out', params: { bench: true } },
        { id: 'none', name: 'No calls yet', params: { p: '2027' } },
      ],
      render: (p) => <Guess {...p} />,
      why: 'Points are drawn the way they were earned: solid for exact scores, striped for the right winner. Press anybody to see their calls and their run.',
      build: {
        all: 'Three points for the winner, two more for the exact sets. Skipped matches keep a run alive. ‘Sitting out’ counts only calls made while rested. Nobody’s call on an open match appears here, only the closing time. Nobody’s top until somebody has a point.',
        web: 'Picks.tsx. Table semantics with the bar as decoration; second column from 768 px.',
      },
      motion: [],
    },
    {
      id: 'stats/months',
      title: 'Month by month',
      status: 'changed',
      section: 'Stats',
      states: [
        { id: 'you', name: 'Following you', params: {} },
        { id: 'jay', name: 'Following Jay in June', params: { who: 'jay', at: '2026-06' } },
      ],
      render: (p) => <Months {...p} />,
      why: 'Ten small tables side by side. Follow somebody and their line climbs and falls through the year.',
      build: {
        all: 'One column a month, newest on the right, scrolled to the end when there are more than ten. Ranked by that month’s win rate; the month’s matches played are always beside it. Years are separated by a gap and a label.',
        web: 'Season.tsx. SVG line over buttons; detail in the second column from 768 px.',
      },
      motion: [],
    },
    {
      id: 'stats/more',
      title: 'More in Stats',
      status: 'changed',
      section: 'Stats',
      kind: 'sheet',
      states: [{ id: 'open', name: 'Open', params: {} }],
      render: () => <More />,
      why: 'The things you use twice a year leave the top of the page: months, pair against pair, the spreadsheet, and how it all works.',
      build: {
        all: 'Four destinations, nothing hidden that isn’t also reachable from a question.',
        web: 'Menu button with arrow keys and Escape.',
      },
      motion: ['Sheet'],
    },
    {
      id: 'stats/export',
      title: 'Export results',
      status: 'changed',
      section: 'Stats',
      kind: 'sheet',
      states: [
        { id: 'ready', name: 'Ready', params: {} },
        { id: 'saved', name: 'Saved', params: { is: 'saved' } },
        { id: 'failed', name: 'Didn’t save', params: { is: 'failed' } },
        { id: 'none', name: 'Nothing to export', params: { is: 'none' } },
      ],
      render: (p) => <Export {...p} />,
      why: 'Says exactly what’s in the file before you make it, and what it isn’t: a backup.',
      build: {
        all: 'Shows two real rows and the count for each period. UTF-8 with a byte-order mark so accents survive Excel. A period with no results can’t be exported. Failure keeps the choice you made.',
        web: 'Stats.tsx. Blob download; the saved state names the file.',
      },
      motion: ['Sheet'],
    },
    {
      id: 'player',
      title: 'A player',
      status: 'changed',
      section: 'Players',
      states: [
        { id: 'jay', name: 'Jay', params: { who: 'jay' } },
        { id: 'you', name: 'You', params: { who: 'maya' } },
        { id: 'people', name: 'Partners', params: { who: 'maya', tab: 'people' } },
        { id: 'foes', name: 'Rivals', params: { who: 'nico', tab: 'people', how: 'against' } },
        {
          id: 'scores',
          name: 'Scorelines, one opened',
          params: { who: 'finn', tab: 'scores', open: 'back' },
        },
        { id: 'none', name: 'Nothing this year', params: { who: 'liv', p: '2027' } },
        { id: 'new', name: 'Hasn’t played yet', params: { who: 'alba' } },
        { id: 'menu', name: 'More', params: { who: 'jay', menu: true } },
      ],
      render: (p) => <Player {...p} />,
      why: 'Everybody gets a card in their own colour, with their phrase on it. A mate’s page opens with the one number you came for: how you do against them. The data sheet is split into Form, People, Scores and Badges.',
      build: {
        all: 'Colour, photo, phrase, league place (after five matches), rate and record on the card. Photo is a 180 px thumbnail, so never larger than 160 pt. Turnout: tall square won, half square lost, ring sat out, dot unavailable, with the totals written. ‘Hours booked’, never ‘played’. Newcomers get their own page with one useful action.',
        web: 'PlayerPage.tsx. Three columns from 1024 px, and the address keeps the person and the period.',
      },
      motion: ['Push'],
    },
    {
      id: 'badges',
      title: 'The badge wall',
      status: 'changed',
      section: 'Badges',
      states: [
        { id: 'all', name: 'All 70', params: {} },
        { id: 'got', name: 'Earned', params: { show: 'got' } },
        { id: 'want', name: 'Still to get', params: { show: 'want' } },
        { id: 'fam', name: 'One family', params: { fam: 'u' } },
        {
          id: 'empty',
          name: 'Nothing left in a family',
          params: { who: 'jay', show: 'want', fam: 'm' },
        },
        { id: 'max', name: 'Somebody else’s', params: { who: 'max' } },
        { id: 'pin', name: 'New target pinned', params: { pinned: 'nights-10', toast: true } },
      ],
      render: (p) => <Badges {...p} />,
      why: 'A wall of medals. Shape is the family, colour and dots are how many of you have it, and the ones you haven’t got are outlines filling up, never gold.',
      build: {
        all: '70 badges, 7 families. Rarity is counted from this squad’s holders. In each family: rarest earned first, then closest to earned. All-time, confirmed results only. One pinned target, shown on Home. The medals keep today’s names and meanings and are redrawn flat, as vectors.',
        web: 'Achievements.tsx. Inline SVG with pathLength 100. Detail stays beside the wall from 768 px.',
      },
      motion: [],
    },
    {
      id: 'badge',
      title: 'One badge',
      status: 'changed',
      section: 'Badges',
      kind: 'sheet',
      states: [
        { id: 'chase', name: 'The one you’re chasing', params: {} },
        { id: 'got', name: 'Earned', params: { id: 'deciders-10' } },
        { id: 'want', name: 'Not pinned yet', params: { id: 'nights-10' } },
        { id: 'nobody', name: 'Nobody’s got it', params: { id: 'games-1000' } },
        { id: 'theirs', name: 'Somebody else’s', params: { who: 'max', id: 'cups-1' } },
      ],
      render: (p) => <Badges {...p} sheet />,
      why: 'What it is, how far off you are in plain words, who got there first, and the match that did it.',
      build: {
        all: 'Unearned medals never appear in full colour here or on Home. ‘Chase this one’ replaces the current pin and can be undone. On someone else’s badge there’s no pin, only a way to see your own progress. A badge’s moment plays once, on the screen where it was earned. It’s never shown over support, safety, money, signing out or anything half-typed. It waits for Home.',
        web: 'Achievements.tsx. Sheet on phones, side column with room. Focus returns to the medal you pressed.',
      },
      motion: ['Sheet'],
    },
    {
      id: 'badges/earned',
      title: 'A new badge',
      status: 'changed',
      section: 'Badges',
      kind: 'full',
      states: [
        { id: 'one', name: 'One new badge', params: {} },
        { id: 'more', name: 'Several at once', params: { more: 2 } },
      ],
      render: (p) => <Earned {...p} />,
      why: 'A moment of its own after the score has had one. The medal spins in like a coin, lands, and tells you why.',
      build: {
        all: 'Only once the result is final. Shown after the result screen, never over it. Several badges share one moment and lead with the rarest. Closes with a button, Escape or swipe down, and isn’t shown twice. Reduced motion: no spin, no turning rays. Sound follows the squad setting.',
        web: 'Achievements.tsx. CSS animation on the medal; a dialog with a focus trap.',
      },
      motion: ['Badge earned'],
    },
    {
      id: 'stats/share',
      title: 'Share a picture',
      status: 'changed',
      section: 'Stats',
      kind: 'sheet',
      states: [
        { id: 'table', name: 'The league', params: { kind: 'table' } },
        { id: 'rivals', name: 'A rivalry', params: { kind: 'rivals' } },
        { id: 'pair', name: 'A pair', params: { kind: 'pair' } },
        { id: 'carry', name: 'Who’s carrying who', params: { kind: 'carry' } },
        { id: 'player', name: 'Your card', params: { kind: 'player' } },
        { id: 'badge', name: 'A badge', params: { kind: 'badge' } },
        { id: 'record', name: 'A record', params: { kind: 'record' } },
        { id: 'guess', name: 'Best guesser', params: { kind: 'guess' } },
        { id: 'excuses', name: 'Best excuses', params: { kind: 'excuses' } },
        { id: 'private', name: 'Names and faces off', params: { is: 'private' } },
        { id: 'failed', name: 'Didn’t save', params: { is: 'failed' } },
      ],
      render: (p) => <Share {...p} />,
      why: 'Every screen shares its own answer, as a poster in the squad’s colours. What you see is the picture that goes.',
      build: {
        all: '4:5, exported at 1080 by 1350. Names off gives numbers, faces off gives colours. The words are shown before they’re copied. No link is attached. Provisional results print ‘in review’ on the poster. No photo: the letter on their colour. No matches yet: their name, colour and phrase, and no zeros.',
        web: 'StatCard.tsx. Canvas or SVG to PNG; Web Share with files where it exists, otherwise download.',
      },
      motion: ['Sheet'],
    },
    {
      id: 'wrapped',
      title: 'Wrapped',
      status: 'changed',
      section: 'Wrapped',
      states: [
        { id: 'you', name: 'Yours', params: {} },
        { id: 'club', name: 'Everybody’s', params: { scope: 'club' } },
        { id: 'empty', name: 'Nothing in January', params: { at: '2027-01' } },
      ],
      render: (p) => <Wrapped {...p} />,
      why: 'The year is the poster and it has one job: play. Months are underneath, each in its own colour. The best excuses get the credit they deserve.',
      build: {
        all: 'Yours or everybody’s. A month with no confirmed match can’t be played and says when it could be. Excuses: top three by reactions, for the same year, kept apart from the story.',
        web: 'Wrapped.tsx. Play is a real button with the year in its name.',
      },
      motion: ['Push'],
    },
    {
      id: 'wrapped/play',
      title: 'Wrapped, playing',
      status: 'changed',
      section: 'Wrapped',
      kind: 'full',
      states: [
        { id: 'matches', name: '1. Matches', params: { i: 'matches' } },
        { id: 'wins', name: '2. Most wins', params: { i: 'wins' } },
        { id: 'streak', name: '3. Longest run', params: { i: 'streak' } },
        { id: 'pair', name: '4. Top pair', params: { i: 'pair' } },
        { id: 'back', name: '5. Comebacks', params: { i: 'back' } },
        { id: 'rivals', name: '6. Rivals', params: { i: 'rivals' } },
        { id: 'long', name: '7. Longest match', params: { i: 'long' } },
        { id: 'guess', name: '8. Best guesser', params: { i: 'guess' } },
        { id: 'hours', name: '9. Hours booked', params: { i: 'hours' } },
        { id: 'cup', name: '10. Cups', params: { i: 'cup' } },
        { id: 'end', name: '11. The end', params: { i: 'end' } },
        { id: 'you-rate', name: 'Yours: win rate', params: { scope: 'you', i: 'rate' } },
        { id: 'you-badges', name: 'Yours: new badges', params: { scope: 'you', i: 'badges' } },
        { id: 'you-cup', name: 'Yours: your Cup', params: { scope: 'you', i: 'cup' } },
        { id: 'dec', name: 'Your December', params: { scope: 'you', at: '2026-12', i: 'streak' } },
        { id: 'held', name: 'Paused', params: { i: 'pair', held: true } },
        { id: 'calm', name: 'Reduced motion', params: { i: 'streak', plain: true } },
      ],
      render: (p) => <Story {...p} />,
      why: 'Same facts, same order, same conditions. Each now has its own sky and a picture built from the real matches: 96 balls for 96 matches, a tower for the run, every hour as a square. It behaves like the stories people already know, and you can share from any frame.',
      build: {
        all: '4.5 seconds a frame. Tap right to go on, left third to go back, hold to stay, swipe sideways, pull down to leave. A visible pause button too, and arrow keys, space and Escape on keyboards. Never auto-advances with reduced motion or a screen reader on: Next and Back appear instead. Frames that don’t qualify are not made. The end is a list of every frame, with Share and Again.',
        web: 'Wrapped.tsx. Pointer events, clip-path circle. On desktop the figure is on the left and the picture on the right.',
      },
      motion: ['Wrapped'],
    },
    {
      id: 'wrapped/share',
      title: 'Share Wrapped',
      status: 'changed',
      section: 'Wrapped',
      kind: 'sheet',
      states: [
        { id: 'all', name: 'All of it', params: {} },
        { id: 'one', name: 'One fact', params: { i: 'streak' } },
        { id: 'private', name: 'Names and faces off', params: { is: 'private' } },
      ],
      render: (p) => <Share {...p} kind="wrapped" />,
      why: 'Share the whole year or one frame of it, starting from the frame you were looking at.',
      build: {
        all: 'Poster of the frame in its own colour, or a list of the year. Same names and faces switches as every other poster. Excuses have a separate poster showing reaction totals only. The quotes stay in the squad.',
        web: 'Wrapped.tsx with StatCard.tsx.',
      },
      motion: ['Sheet'],
    },
  ],
  journeys: [
    {
      id: 'settle',
      title: 'Settle who’s top',
      who: 'Maya',
      goal: 'See who’s ahead, and since when',
      steps: [
        { screen: 'stats', state: 'now', does: 'Opens Stats. Jay’s top, by 0.3 points' },
        {
          screen: 'stats',
          state: 'back',
          does: 'Drags the ball back to June and finds the day it was theirs',
        },
        { screen: 'stats', state: 'table', does: 'Checks the sums as a table' },
        { screen: 'stats', state: 'form', does: 'Presses Jay’s form to see the last five' },
        { screen: 'stats/share', state: 'table', does: 'Shares the table anyway' },
      ],
      edges: [
        {
          when: 'It’s a new year and nothing’s been played',
          screen: 'stats',
          state: 'none',
          then: 'One press goes back to all time',
        },
        {
          when: 'Somebody has played under five',
          screen: 'stats',
          state: 'early',
          then: 'The trail is striped and there’s no claim',
        },
        {
          when: 'A score is still in review',
          screen: 'stats',
          state: 'review',
          then: 'It’s counted only if you ask, and marked',
        },
      ],
    },
    {
      id: 'overtake',
      title: 'Go top on Thursday',
      who: 'Maya',
      goal: 'Watch it happen',
      steps: [
        { screen: 'stats', state: 'after', does: 'The result is agreed and the coins swap over' },
        { screen: 'badges/earned', state: 'one', does: 'Last word, for four deciding sets in a row' },
        { screen: 'badges', state: 'all', does: 'Finds it on the wall' },
        { screen: 'stats/share', state: 'badge', does: 'Shows it off' },
      ],
      edges: [
        {
          when: 'Two of four have agreed',
          screen: 'stats',
          state: 'review',
          then: 'You can look, but it says ‘if it stands’',
        },
        {
          when: 'Several badges arrive together',
          screen: 'badges/earned',
          state: 'more',
          then: 'One moment, then the rest',
        },
      ],
    },
    {
      id: 'owns',
      title: 'Prove who owns who',
      who: 'Jay',
      goal: 'Win the argument in the car park',
      steps: [
        { screen: 'player', state: 'you', does: 'Opens Maya’s card' },
        { screen: 'stats/rivals', state: 'you', does: 'Counts the balls' },
        { screen: 'stats/rivals', state: 'back', does: 'Goes back to the match that started it' },
        { screen: 'stats/share', state: 'rivals', does: 'Sends the poster' },
      ],
      edges: [
        {
          when: 'The two have never met',
          screen: 'stats/rivals',
          state: 'never',
          then: 'It says so, and offers all time',
        },
        {
          when: 'It’s about pairs, not people',
          screen: 'stats/teams',
          state: 'most',
          then: 'Opens pair against pair',
        },
      ],
    },
    {
      id: 'partners',
      title: 'Find out if you’re any good together',
      who: 'Finn',
      goal: 'Decide who to ask for',
      steps: [
        { screen: 'stats/pairs', state: 'all', does: 'Looks along their row' },
        { screen: 'stats/pair', state: 'finn', does: 'Opens Finn and Maya' },
        { screen: 'stats/pair', state: 'foe', does: 'Picks the pair they always lose to' },
        { screen: 'stats/carry', state: 'top', does: 'Discovers they’re being carried' },
      ],
      edges: [
        {
          when: 'Only two matches together',
          screen: 'stats/pair',
          state: 'few',
          then: 'Too soon, and what it needs',
        },
        {
          when: 'Nobody’s lifting anybody',
          screen: 'stats/carry',
          state: 'close',
          then: 'Too close to call, with both figures',
        },
      ],
    },
    {
      id: 'mate',
      title: 'Look somebody up',
      who: 'Zoe',
      goal: 'Know what to expect on Thursday',
      steps: [
        { screen: 'player', state: 'jay', does: 'Sees their record against Jay first' },
        { screen: 'player', state: 'foes', does: 'Checks who Nico hates seeing' },
        { screen: 'player', state: 'scores', does: 'Opens Finn’s comebacks' },
        { screen: 'player', state: 'menu', does: 'Finds share and safety in one place' },
      ],
      edges: [
        {
          when: 'They joined this week',
          screen: 'player',
          state: 'new',
          then: 'No history, and a way to find them a night',
        },
        {
          when: 'They haven’t played in this period',
          screen: 'player',
          state: 'none',
          then: 'Not a zero, just nothing to count',
        },
      ],
    },
    {
      id: 'guess',
      title: 'Win from the bench',
      who: 'Liv',
      goal: 'Beat people without playing',
      steps: [
        { screen: 'stats/guess', state: 'bench', does: 'Checks who’s best when sitting out' },
        { screen: 'stats/guess', state: 'all', does: 'Compares with everybody' },
        { screen: 'stats/share', state: 'guess', does: 'Sends it to the four who were playing' },
      ],
      edges: [
        {
          when: 'No calls in this period',
          screen: 'stats/guess',
          state: 'none',
          then: 'Goes to Thursday’s match before it closes',
        },
      ],
    },
    {
      id: 'chase',
      title: 'Chase a badge',
      who: 'Nico',
      goal: 'Have something to play for',
      steps: [
        { screen: 'badges', state: 'want', does: 'Shows only what’s left' },
        { screen: 'badge', state: 'want', does: 'Reads what Night shift needs' },
        { screen: 'badges', state: 'pin', does: 'Pins it to Home' },
        { screen: 'badge', state: 'chase', does: 'Watches it fill up' },
      ],
      edges: [
        {
          when: 'Everything in a family is earned',
          screen: 'badges',
          state: 'empty',
          then: 'Says so and shows all 70',
        },
        {
          when: 'It’s somebody else’s badge',
          screen: 'badge',
          state: 'theirs',
          then: 'No pin, only your own progress',
        },
      ],
    },
    {
      id: 'wrapped',
      title: 'Play the year',
      who: 'Ruby',
      goal: 'A minute of glory, with sound on',
      steps: [
        { screen: 'wrapped', state: 'club', does: 'Picks everybody’s 2026' },
        { screen: 'wrapped/play', state: 'matches', does: '96 balls fall in' },
        { screen: 'wrapped/play', state: 'held', does: 'Holds to argue about the pair' },
        { screen: 'wrapped/play', state: 'end', does: 'Goes back to a favourite' },
        { screen: 'wrapped/share', state: 'one', does: 'Shares one frame' },
      ],
      edges: [
        {
          when: 'It’s January and nobody’s played',
          screen: 'wrapped',
          state: 'empty',
          then: 'Says when it’ll work, and offers 2026',
        },
        {
          when: 'Reduced motion is on',
          screen: 'wrapped/play',
          state: 'calm',
          then: 'No timer. Next and Back instead',
        },
        {
          when: 'They don’t want names on it',
          screen: 'wrapped/share',
          state: 'private',
          then: 'Names and faces go',
        },
      ],
    },
    {
      id: 'sheet',
      title: 'Take the results away',
      who: 'Maya',
      goal: 'Settle it in a spreadsheet',
      steps: [
        { screen: 'stats/more', state: 'open', does: 'Opens More' },
        { screen: 'stats/export', state: 'ready', does: 'Checks what’s in the file' },
        { screen: 'stats/export', state: 'saved', does: 'Saves it' },
      ],
      edges: [
        {
          when: 'There’s no space',
          screen: 'stats/export',
          state: 'failed',
          then: 'Nothing’s lost. Try again',
        },
        {
          when: 'Nothing to export',
          screen: 'stats/export',
          state: 'none',
          then: 'The button waits for a period with results',
        },
      ],
    },
  ],
} satisfies Section
