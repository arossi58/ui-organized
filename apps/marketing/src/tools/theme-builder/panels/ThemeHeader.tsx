import { Fragment, useRef, type RefObject } from "react";
import { ChevronDown, ChevronLeft, Palette, Pencil, ScanEye } from "lucide-react";
import {
  Button,
  Divider,
  Icon,
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  SegmentedControl,
  Toggle,
} from "@ui-organized/react";
import {
  COLOR_GROUP_ID,
  canonicalGroups,
  findMode,
  type ModeGroup,
  type Selection,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore, type ActivePanel } from "../state/themeState";
import { brandGroup, contrastPartner, isHighContrast } from "../state/colorModes";
import { colorMenu, colorMenuLabel, colorMenuValue } from "../state/themes";
import { groupIcon } from "./groupIcon";
import styles from "./ThemeHeader.module.css";

const SECTIONS: { value: ActivePanel; label: string }[] = [
  { value: "color", label: "Color" },
  { value: "typography", label: "Type" },
  { value: "sizing", label: "Size" },
  { value: "icons", label: "Icons" },
  { value: "export", label: "Export" },
];

type Portal = RefObject<HTMLElement | null>;

/**
 * The brand and colour mode the preview shows and the panels edit, each
 * brand's Light and Dark under its name. Picking one keeps high contrast on
 * where the brand has it.
 */
function ColorMenu({ container }: { container: Portal }) {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const previewSelection = useBuilderStore((s) => s.previewSelection);
  const switchTheme = useBuilderStore((s) => s.switchTheme);
  const label = colorMenuLabel(modeGroups, previewSelection);
  const value = colorMenuValue(modeGroups, previewSelection);
  const highContrast = isHighContrast(modeGroups, previewSelection);

  const choose = (selection: Selection) => {
    const partner = highContrast ? contrastPartner(modeGroups, selection) : undefined;
    switchTheme(partner ? { ...selection, [COLOR_GROUP_ID]: partner.id } : selection);
  };

  return (
    <Menu>
      <MenuTrigger
        className={`${styles.picker} text-emphasis-body-large`}
        aria-label={`Color: ${label}`}
      >
        <Icon name={Palette} size={20} />
        <span className={styles.pickerName}>{label}</span>
        <Icon name={ChevronDown} size={16} />
      </MenuTrigger>
      <MenuContent container={container}>
        {colorMenu(modeGroups).map((group) => (
          <MenuRadioGroup
            key={group.id}
            value={group.options.some((o) => o.value === value) ? value : ""}
            onValueChange={(v) => {
              const option = group.options.find((o) => o.value === v);
              if (option) choose(option.selection);
            }}
          >
            <MenuGroupLabel>{group.label}</MenuGroupLabel>
            {group.options.map((o) => (
              <MenuRadioItem key={o.value} value={o.value}>
                {o.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        ))}
      </MenuContent>
    </Menu>
  );
}

/** A group other than brand and colour, Density say: which of its modes shows. */
function GroupMenu({ group, container }: { group: ModeGroup; container: Portal }) {
  const previewSelection = useBuilderStore((s) => s.previewSelection);
  const switchTheme = useBuilderStore((s) => s.switchTheme);
  const current = findMode(group, previewSelection[group.id] ?? group.default);
  const label = current?.name.trim() || group.default;

  return (
    <Menu>
      <MenuTrigger
        className={`${styles.picker} text-emphasis-body-large`}
        aria-label={`${group.name}: ${label}`}
      >
        <Icon name={groupIcon(group)} size={20} />
        <span className={styles.pickerName}>{label}</span>
        <Icon name={ChevronDown} size={16} />
      </MenuTrigger>
      <MenuContent container={container}>
        <MenuRadioGroup
          value={current?.id ?? group.default}
          onValueChange={(v) => switchTheme({ [group.id]: v })}
        >
          <MenuGroupLabel>{group.name}</MenuGroupLabel>
          {group.modes.map((m) => (
            <MenuRadioItem key={m.id} value={m.id}>
              {m.name}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

/** High contrast on and off, where the brand shown has it. */
function ContrastToggle() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const previewSelection = useBuilderStore((s) => s.previewSelection);
  const switchTheme = useBuilderStore((s) => s.switchTheme);
  const partner = contrastPartner(modeGroups, previewSelection);
  const pressed = isHighContrast(modeGroups, previewSelection);

  return (
    <Toggle
      size="sm"
      icon={ScanEye}
      aria-label="High contrast"
      title={partner || pressed ? "High contrast" : "This brand has no high contrast mode"}
      pressed={pressed}
      disabled={!partner}
      onPressedChange={() => partner && switchTheme({ [COLOR_GROUP_ID]: partner.id })}
    />
  );
}

/**
 * The sidebar's header (Figma 608:83340): what the preview shows and the
 * panels edit, a brand in a colour mode over any other group's mode (a
 * density, say), with high contrast and the way to the Themes page beside
 * them, then the section switch.
 */
export function ThemeHeader() {
  const activePanel = useBuilderStore((s) => s.activePanel);
  const setActivePanel = useBuilderStore((s) => s.setActivePanel);
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const brands = brandGroup(modeGroups);
  const others = canonicalGroups(modeGroups).filter((g) => g.id !== COLOR_GROUP_ID && g !== brands);
  // Menus open inside the builder, whose styles are scoped to its root.
  const portal = useRef<HTMLDivElement>(null);

  return (
    <div className={styles.header} ref={portal}>
      <div className={styles.row}>
        <div className={styles.pickers}>
          <ColorMenu container={portal} />
          {others.map((group) => (
            <Fragment key={group.id}>
              <Divider />
              <GroupMenu group={group} container={portal} />
            </Fragment>
          ))}
        </div>
        <div className={styles.actions}>
          <ContrastToggle />
          <Button
            size="sm"
            intent="ghost"
            icon={Pencil}
            aria-label="Edit themes"
            onClick={() => setActivePanel("modes")}
          />
        </div>
      </div>
      <SegmentedControl
        className={styles.sections}
        size="sm"
        aria-label="Theme section"
        items={SECTIONS}
        value={activePanel}
        onValueChange={(v) => setActivePanel(v as ActivePanel)}
      />
    </div>
  );
}

/** The Themes page's header (Figma 558:41565): back to the section it came from. */
export function ThemesPageHeader({ onBack }: { onBack: () => void }) {
  return (
    <div className={styles.pageHeader}>
      <Button intent="ghost" icon={ChevronLeft} aria-label="Back" onClick={onBack} />
      <h2 className={`${styles.pageTitle} text-strong-heading-small`}>Themes</h2>
    </div>
  );
}
