/**
 * React entry point for @carcolacha/signature-style.
 *
 * ```ts
 * import { ThemeProvider } from "@carcolacha/signature-style/react";
 * ```
 */

export {
  default,
  ThemeProvider,
  type KnownToken,
  type ThemeProviderProps,
  type ThemeOverrides,
} from "./ThemeProvider.js";
export {
  Icon,
  type IconProps,
  type IconName,
  EmptyState,
  type EmptyStateProps,
  SigBadge,
  type SigBadgeProps,
  type SigTokenName,
  Button,
  type ButtonProps,
} from "./primitives.js";
export {
  EventTimeline,
  type EventTimelineProps,
  type TimelineEvent,
} from "./timeline.js";
export {
  TimelineManager,
  type TimelineManagerProps,
  type TimelineItem,
} from "./timeline-manager.js";
export {
  EventModal,
  useModal,
  type EventModalProps,
  type UseModalReturn,
} from "./modal.js";
export {
  GlobalNav,
  type NavItem,
  type GlobalNavProps,
  Breadcrumbs,
  type BreadcrumbItem,
  type BreadcrumbsProps,
} from "./nav.js";
export {
  ProgressBar,
  type ProgressBarProps,
  StatRing,
  type StatRingProps,
  Sparkline,
  type SparklineProps,
  StatCard,
  type StatCardProps,
  BarChart,
  type BarChartProps,
  type BarDatum,
  AreaChart,
  type AreaChartProps,
  type AreaPoint,
  smoothPath,
} from "./viz.js";
export {
  Input,
  type InputProps,
  TextArea,
  type TextAreaProps,
  ToggleSwitch,
  type ToggleSwitchProps,
  Select,
  type SelectProps,
  Checkbox,
  type CheckboxProps,
  Avatar,
  type AvatarProps,
  FormField,
  type FormFieldProps,
  RadioCardGroup,
  type RadioCardGroupProps,
  type RadioCardOption,
  PasswordInput,
  type PasswordInputProps,
} from "./forms.js";
export {
  ToastProvider,
  useToast,
  type ToastFn,
  type ToastItem,
  type ToastStatus,
} from "./toast.js";
export {
  SurfaceCard,
  type SurfaceCardProps,
  PageHero,
  type PageHeroProps,
  type SigColorToken,
  type StructuralAccentToken,
  type AccentToken,
  type SurfaceElevation,
} from "./surface.js";
export {
  DataTable,
  type DataTableProps,
  type DataTableColumn,
  Tabs,
  type TabsProps,
  type TabsTab,
  Callout,
  type CalloutProps,
  type CalloutStatus,
} from "./data.js";
export {
  Carousel,
  type CarouselProps,
  CarouselItem,
  type CarouselItemProps,
  ProseBlock,
  type ProseBlockProps,
  AnnouncementBanner,
  type AnnouncementBannerProps,
  type AnnouncementVariant,
  type AnnouncementBannerAction,
} from "./editorial.js";
export {
  ActionTile,
  type ActionTileProps,
  FlipCard,
  type FlipCardProps,
  AccordionCard,
  type AccordionCardProps,
  MatchupCard,
  type MatchupCardProps,
  type MatchupSide,
  ContentCard,
  type ContentCardProps,
  type ContentCardAction,
  ReferenceCard,
  type ReferenceCardProps,
  TierCard,
  type TierCardProps,
  ProfileCard,
  type ProfileCardProps,
  type ProfileStat,
  type ProfileSkill,
  ChronicleTimeline,
  type ChronicleTimelineProps,
  type ChronicleRelease,
} from "./cards.js";
export {
  KnowledgeGraph,
  type KnowledgeGraphProps,
  type KnowledgeGraphHandle,
  type GraphNode,
  type GraphEdge,
  type GraphEdgeSelection,
  type GraphPosition,
  type GraphView,
  type GraphNodeKind,
  type GraphLayoutMode,
  layoutGraph,
  layoutTree,
  layoutRadial,
  treeEdge,
  cubicBezierEdge,
  isTypingTarget,
} from "./graph.js";
export {
  CommandPalette,
  type CommandEntry,
  type CommandPaletteProps,
} from "./command.js";
export {
  SkeletonLine,
  type SkeletonLineProps,
  SkeletonCard,
  SkeletonTableRow,
  type SkeletonTableRowProps,
} from "./skeleton.js";
export {
  AnimatedNumber,
  springProgress,
  type AnimatedNumberProps,
  MotionReveal,
  type MotionRevealProps,
  type MotionRevealVariant,
  KineticSurface,
  type KineticSurfaceProps,
  AuroraBorderCard,
  type AuroraBorderCardProps,
  TiltSurface,
  type TiltSurfaceProps,
  StatusBeacon,
  type StatusBeaconProps,
  WaveformBars,
  type WaveformBarsProps,
  // the GPU escape hatch (4.2.0 Chunk 2; springDrive + the force-aware
  // probe join in 4.2.1) — re-exported from src/motion/gpuMotion.ts via
  // react/motion.js
  prefersReducedMotion,
  animateGPU,
  flip,
  spring,
  springDrive,
  type GPUKeyframe,
  type GPUMotionOptions,
  type SpringDriveValues,
  type SpringDriveOptions,
} from "./motion.js";
export {
  ConfirmDialog,
  type ConfirmDialogProps,
  useFocusReturn,
} from "./overlays.js";
