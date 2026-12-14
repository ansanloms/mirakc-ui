import ArrowDown from "./arrow-down.svg?react";
import ArrowRight from "./arrow-right.svg?react";
import Bell from "./bell.svg?react";
import Calendar from "./calendar.svg?react";
import CalendarCheck from "./calendar-check.svg?react";
import CalendarX from "./calendar-x.svg?react";
import Captions from "./captions.svg?react";
import Check from "./check.svg?react";
import ChevronDown from "./chevron-down.svg?react";
import ChevronLeft from "./chevron-left.svg?react";
import ChevronRight from "./chevron-right.svg?react";
import CircleAlert from "./circle-alert.svg?react";
import CircleCheck from "./circle-check.svg?react";
import CircleDot from "./circle-dot.svg?react";
import Clock from "./clock.svg?react";
import Contrast from "./contrast.svg?react";
import Download from "./download.svg?react";
import LoaderCircle from "./loader-circle.svg?react";
import Maximize from "./maximize.svg?react";
import MessageSquare from "./message-square.svg?react";
import Minimize from "./minimize.svg?react";
import Minus from "./minus.svg?react";
import Moon from "./moon.svg?react";
import Pencil from "./pencil.svg?react";
import Play from "./play.svg?react";
import Plus from "./plus.svg?react";
import RefreshCw from "./refresh-cw.svg?react";
import Save from "./save.svg?react";
import Search from "./search.svg?react";
import SearchX from "./search-x.svg?react";
import Send from "./send.svg?react";
import Settings from "./settings.svg?react";
import Sun from "./sun.svg?react";
import Table2 from "./table-2.svg?react";
import Tag from "./tag.svg?react";
import Trash2 from "./trash-2.svg?react";
import TriangleAlert from "./triangle-alert.svg?react";
import Tv from "./tv.svg?react";
import Volume2 from "./volume-2.svg?react";
import VolumeX from "./volume-x.svg?react";
import X from "./x.svg?react";

export const icons = {
  "arrow-down": ArrowDown,
  "arrow-right": ArrowRight,
  bell: Bell,
  calendar: Calendar,
  "calendar-check": CalendarCheck,
  "calendar-x": CalendarX,
  captions: Captions,
  check: Check,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "circle-alert": CircleAlert,
  "circle-check": CircleCheck,
  "circle-dot": CircleDot,
  clock: Clock,
  contrast: Contrast,
  download: Download,
  "loader-circle": LoaderCircle,
  maximize: Maximize,
  "message-square": MessageSquare,
  minimize: Minimize,
  minus: Minus,
  moon: Moon,
  pencil: Pencil,
  play: Play,
  plus: Plus,
  "refresh-cw": RefreshCw,
  save: Save,
  search: Search,
  "search-x": SearchX,
  send: Send,
  settings: Settings,
  sun: Sun,
  "table-2": Table2,
  tag: Tag,
  "trash-2": Trash2,
  "triangle-alert": TriangleAlert,
  tv: Tv,
  "volume-2": Volume2,
  "volume-x": VolumeX,
  x: X,
} as const;

export type IconName = keyof typeof icons;
