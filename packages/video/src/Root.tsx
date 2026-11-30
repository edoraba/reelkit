import { carouselFormats, formats } from '@reelkit/brand';
import { Composition, Still } from 'remotion';
import './brand/fonts';
import { Demo, DEMO_DURATION, demoDefaultProps } from './compositions/Demo';
import { FontLab, FONTLAB_HEIGHT } from './compositions/FontLab';
import { TestReel, TEST_REEL_DURATION } from './compositions/TestReel';
import { MotifLab, MOTIF_LAB_DURATION } from './lab/cutouts/MotifLab';
import {
  FontSpecimen,
  FontTest,
  FONT_CANDIDATES,
  FONT_TEST,
  SPECIMEN_ROW,
} from './lab/cutouts/FontTest';
import { HighlightCheck, HIGHLIGHT_CHECK } from './lab/cutouts/HighlightCheck';
import { OfficeLab, OFFICE_LAB_DURATION } from './lab/cutouts/OfficeLab';
import { PaletteBoard, PALETTE_BOARD } from './lab/cutouts/PaletteBoard';
import { CutoutBackgrounds, CUTOUT_SHEET } from './lab/cutouts/scenes';
import {
  ObjectsOnPalettes,
  OBJECTS_ON_PALETTES,
  VISIBILITY,
  VisibilityMatrix,
} from './lab/cutouts/Visibility';
import { TransitionReel, TRANSITION_REEL_DURATION } from './lab/cutouts/transitions';
import { HighlightLab, HIGHLIGHT_LAB_HEIGHT } from './lab/HighlightLab';
import { InvoiceRollLab, INVOICE_ROLL_LAB_DURATION } from './lab/InvoiceRollLab';
import { MascotLab, MASCOT_SHEETS, sheetHeight, type MascotSheet } from './lab/mascots/MascotLab';
import { BOARDS } from './lab/moodboards/boards';
import {
  MoodBoard,
  MoodBoardOverview,
  MOODBOARD_OVERVIEW,
  MOODBOARD_SIZE,
} from './lab/moodboards/MoodBoard';
import { Reel, reelDefaults, reelDuration } from './compositions/Reel';
import { AlignCheck, alignCheckDefaults } from './lab/AlignCheck';
import { choreoLabProps, MascotPoseSheet, MASCOT_POSE_SHEET } from './lab/ChoreoLab';
import { scenesLabProps } from './lab/ScenesLab';
import { Proposal, PROPOSALS } from './lab/Proposals';
import { StyleLab, STYLE_SHEETS, styleSheetHeight } from './lab/StyleLab';
import { StyleMotionLab, STYLE_MOTION_DURATION } from './lab/StyleMotionLab';
import { CarouselLab, CAROUSEL_DIRECTIONS, CAROUSEL_LAB } from './lab/carousels/CarouselLab';
import { carouselDefaults, CarouselComposition } from './compositions/carousel/Carousel';
import { CoverLab, COVER_DIRECTIONS, COVER_LAB } from './lab/covers/CoverLab';
import { CoverComposition } from './compositions/cover/Cover';
import { coverSample } from './compositions/cover/sample';
import { LinkedInBanner, LINKEDIN_BANNER } from './lab/linkedin/Banner';
import { LinkedInLab, LINKEDIN_FRAMES, LINKEDIN_LAB } from './lab/linkedin/LinkedInLab';
import {
  LINKEDIN_POST,
  linkedinDefaults,
  LinkedInPostComposition,
} from './compositions/linkedin/LinkedInPost';
import { PROFILE_PICTURE, ProfilePicture } from './lab/profile/ProfilePicture';

export const RemotionRoot: React.FC = () => (
  <>
    {(['ig', 'tiktok'] as const).map((format) => (
      <Composition
        key={format}
        id={`Carousel-${format}`}
        component={CarouselComposition}
        durationInFrames={1}
        fps={30}
        width={carouselFormats[format].width}
        height={carouselFormats[format].height}
        defaultProps={carouselDefaults(format)}
        calculateMetadata={({ props }) => ({ durationInFrames: props.carousel.slides.length })}
      />
    ))}
    <Composition
      id="LinkedInPost"
      component={LinkedInPostComposition}
      durationInFrames={1}
      fps={30}
      width={LINKEDIN_POST.width}
      height={LINKEDIN_POST.height}
      defaultProps={linkedinDefaults}
      calculateMetadata={({ props }) => ({ durationInFrames: props.slides.length })}
    />
    <Still
      id="LinkedInBanner"
      component={LinkedInBanner}
      width={LINKEDIN_BANNER.width}
      height={LINKEDIN_BANNER.height}
    />
    <Still
      id="ProfilePicture"
      component={ProfilePicture}
      width={PROFILE_PICTURE.width}
      height={PROFILE_PICTURE.height}
      defaultProps={{ variant: 'icona' as const }}
    />
    <Still
      id="Cover"
      component={CoverComposition}
      width={formats.cover.width}
      height={formats.cover.height}
      defaultProps={coverSample}
    />
    <Composition
      id="Reel"
      component={Reel}
      durationInFrames={30}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
      defaultProps={reelDefaults}
      calculateMetadata={({ props }) => ({ durationInFrames: reelDuration(props) })}
    />
    <Composition
      id="ScenesLab"
      component={Reel}
      durationInFrames={reelDuration(scenesLabProps)}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
      defaultProps={scenesLabProps}
    />
    <Composition
      id="ChoreoLab"
      component={Reel}
      durationInFrames={reelDuration(choreoLabProps)}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
      defaultProps={choreoLabProps}
    />
    <Still
      id="MascotPoseSheet"
      component={MascotPoseSheet}
      width={MASCOT_POSE_SHEET.width}
      height={MASCOT_POSE_SHEET.height}
    />
    <Composition
      id="AlignCheck"
      component={AlignCheck}
      durationInFrames={30}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
      defaultProps={alignCheckDefaults}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(30, Math.ceil((props.durationMs / 1000) * formats.reel.fps)),
      })}
    />
    <Composition
      id="Demo"
      component={Demo}
      durationInFrames={DEMO_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
      defaultProps={demoDefaultProps}
    />
    {(['flat', 'sticker'] as const).map((mascotStyle) => (
      <Composition
        key={mascotStyle}
        id={`TestReel-${mascotStyle}`}
        component={TestReel}
        durationInFrames={TEST_REEL_DURATION}
        fps={formats.reel.fps}
        width={formats.reel.width}
        height={formats.reel.height}
        defaultProps={{ mascotStyle }}
      />
    ))}
    <Composition
      id="InvoiceRollLab"
      component={InvoiceRollLab}
      durationInFrames={INVOICE_ROLL_LAB_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
    />
    <Composition
      id="StyleMotionLab"
      component={StyleMotionLab}
      durationInFrames={STYLE_MOTION_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
    />
    <Composition
      id="CutoutMotifs"
      component={MotifLab}
      durationInFrames={MOTIF_LAB_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
    />
    <Composition
      id="CutoutTransitions"
      component={TransitionReel}
      durationInFrames={TRANSITION_REEL_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
    />
    <Composition
      id="CutoutBackgrounds"
      component={CutoutBackgrounds}
      durationInFrames={CUTOUT_SHEET.frame + 1}
      fps={formats.reel.fps}
      width={CUTOUT_SHEET.width}
      height={CUTOUT_SHEET.height}
    />
    {(['ultramarine', 'cream'] as const).map((scene) => (
      <Composition
        key={scene}
        id={`CutoutFonts-${scene}`}
        component={FontTest}
        durationInFrames={FONT_TEST.frame + 1}
        fps={formats.reel.fps}
        width={FONT_TEST.width}
        height={FONT_TEST.height}
        defaultProps={{ scene }}
      />
    ))}
    <Still
      id="CutoutFontSpecimen"
      component={FontSpecimen}
      width={1080}
      height={FONT_CANDIDATES.length * SPECIMEN_ROW}
    />
    <Composition
      id="CutoutOffice"
      component={OfficeLab}
      durationInFrames={OFFICE_LAB_DURATION}
      fps={formats.reel.fps}
      width={formats.reel.width}
      height={formats.reel.height}
    />
    <Composition
      id="CutoutPalettes"
      component={PaletteBoard}
      durationInFrames={PALETTE_BOARD.frame + 1}
      fps={formats.reel.fps}
      width={PALETTE_BOARD.width}
      height={PALETTE_BOARD.height}
    />
    <Still
      id="CutoutHighlights"
      component={HighlightCheck}
      width={HIGHLIGHT_CHECK.width}
      height={HIGHLIGHT_CHECK.height}
    />
    <Still
      id="CutoutVisibility"
      component={VisibilityMatrix}
      width={VISIBILITY.width}
      height={VISIBILITY.height}
    />
    <Composition
      id="CutoutObjectsPalettes"
      component={ObjectsOnPalettes}
      durationInFrames={OBJECTS_ON_PALETTES.frame + 1}
      fps={formats.reel.fps}
      width={OBJECTS_ON_PALETTES.width}
      height={OBJECTS_ON_PALETTES.height}
    />
    <Still id="FontLab" component={FontLab} width={1080} height={FONTLAB_HEIGHT} />
    <Still id="HighlightLab" component={HighlightLab} width={1080} height={HIGHLIGHT_LAB_HEIGHT} />
    {PROPOSALS.map((variant) => (
      <Still
        key={variant}
        id={`Proposal-${variant}`}
        component={Proposal}
        width={formats.reel.width}
        height={formats.reel.height}
        defaultProps={{ variant }}
      />
    ))}
    {(Object.keys(MASCOT_SHEETS) as MascotSheet[]).map((sheet) => (
      <Still
        key={sheet}
        id={`MascotLab-${sheet}`}
        component={MascotLab}
        width={1080}
        height={sheetHeight(sheet)}
        defaultProps={{ sheet }}
      />
    ))}
    {Array.from({ length: STYLE_SHEETS }, (_, sheet) => (
      <Still
        key={sheet}
        id={`StyleLab-${sheet + 1}`}
        component={StyleLab}
        width={1080}
        height={styleSheetHeight(sheet)}
        defaultProps={{ sheet }}
      />
    ))}
    {BOARDS.map((b, index) => (
      <Still
        key={b.key}
        id={`MoodBoard-${index + 1}-${b.key}`}
        component={MoodBoard}
        width={MOODBOARD_SIZE.width}
        height={MOODBOARD_SIZE.height}
        defaultProps={{ index }}
      />
    ))}
    <Still
      id="MoodBoard-overview"
      component={MoodBoardOverview}
      width={MOODBOARD_OVERVIEW.width}
      height={MOODBOARD_OVERVIEW.height}
    />
    {CAROUSEL_DIRECTIONS.map((direction) => (
      <Composition
        key={direction}
        id={`Carousel-${direction}`}
        component={CarouselLab}
        durationInFrames={CAROUSEL_LAB.slides}
        fps={30}
        width={CAROUSEL_LAB.width}
        height={CAROUSEL_LAB.height}
        defaultProps={{ direction }}
      />
    ))}
    {COVER_DIRECTIONS.map((direction) => (
      <Composition
        key={direction}
        id={`CoverLab-${direction}`}
        component={CoverLab}
        durationInFrames={COVER_LAB.covers}
        fps={30}
        width={COVER_LAB.width}
        height={COVER_LAB.height}
        defaultProps={{ direction }}
      />
    ))}
    <Composition
      id="LinkedInLab"
      component={LinkedInLab}
      durationInFrames={LINKEDIN_FRAMES.length}
      fps={30}
      width={LINKEDIN_LAB.width}
      height={LINKEDIN_LAB.height}
    />
  </>
);
